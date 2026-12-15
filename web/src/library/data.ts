import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/auth-context'
import { getSupabaseClient } from '../lib/supabase'
import type { Tables } from '../lib/database.types'
import type { Material } from './material'

export function db() {
  const client = getSupabaseClient()
  if (!client) throw new Error('Your library connection is unavailable.')
  return client
}
export function message(error: unknown) {
  return error && typeof error === 'object' && 'message' in error ? String(error.message) : 'Could not reach your library. Try again.'
}
export type Folder = Pick<Tables<'folders'>,'id'|'name'|'updated_at'>
export type Summary = Pick<Tables<'reviewers'>,'id'|'title'|'description'|'folder_id'|'created_at'|'updated_at'|'tags'|'archived_at'|'is_favorite'> & { reviewer_sections: {count:number}[]; questions:{count:number}[] }
export async function pages<T>(query:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown}>) {
  const rows:T[] = []
  for (;;) {
    const {data,error} = await query(rows.length,rows.length+199)
    if (error) throw error
    rows.push(...data ?? [])
    if (!data || data.length < 200) return rows
  }
}
export const folders = (owner:string) => pages<Folder>((a,b)=>db().from('folders').select('id,name,updated_at').eq('owner_id',owner).order('id').range(a,b))
export const summaries = (owner:string) => pages<Summary>((a,b)=>db().from('reviewers')
  .select('id,title,description,folder_id,created_at,updated_at,tags,archived_at,is_favorite,reviewer_sections(count),questions(count)')
  .eq('owner_id',owner).order('id').range(a,b))
export const bookmarks = (owner:string) => pages((a,b)=>db().from('questions').select('id,reviewer_id,prompt,format,reviewers(title)').eq('owner_id',owner).eq('is_bookmarked',true).order('id').range(a,b))
export async function documentById(id:string) {
  const {data,error} = await db().rpc('reviewer_document',{target:id})
  if(error) throw error
  if(!data) throw new Error('Reviewer unavailable. It may have been deleted.')
  return data as unknown as Material
}
export async function persist(material:Material,key:string) {
  const {data,error} = await db().rpc('save_reviewer_document',{target:material.id, expected:material.version,request_key:key,material})
  if(error) throw error
  if(!data) throw new Error('The save could not be confirmed.')
  return data as unknown as Material
}
export function useResource<T>(load:(owner:string)=>Promise<T>) {
  const owner=useAuth().session!.user.id
  const [attempt,setAttempt]=useState(0)
  const [result,setResult]=useState<{owner:string;load:typeof load;attempt:number;data?:T;error?:string}>()
  useEffect(()=>{
    let active=true
    load(owner).then(data=>{if(active)setResult({owner,load,attempt,data})},err=>{if(active)setResult({owner,load,attempt,error:message(err)})})
    return ()=>{active=false}
  },[owner,load,attempt])
  const refresh=useCallback(()=>setAttempt(v=>v+1),[])
  const current=result?.owner===owner && result.load===load && result.attempt===attempt ? result : undefined
  function updateCurrent(change:(data:T)=>T){
    setResult(old=>old?.data && old.owner===owner && old.attempt===attempt && old.load===load
      ? {...old,data:change(old.data)} : old)
  }
  return {data:current?.data,error:current?.error,refresh,updateCurrent}
}
export async function library(owner:string) {
  const [items,groups]=await Promise.all([summaries(owner),folders(owner)])
  return {items,groups}
}

export function useLibrary(){
  const resource=useResource(library)
  function updateBook(book:Summary){
    resource.updateCurrent(data=>({...data,items:data.items.map(item=>item.id===book.id?book:item)}))
  }
  return {...resource,updateBook}
}

export function quantity(value:number,label:string){
  return value+' '+label+(value===1?'':'s')
}
