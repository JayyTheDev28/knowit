import { getSupabaseClient } from '../lib/supabase'
import type { Json } from '../lib/database.types'
import { guides, type Guide } from './guides'

export type Entry = { version:number; step:number; status:'in-progress'|'skipped'|'completed' }
export type Progress = { active:string; suggestions:boolean; entries:Record<string,Entry>; seen:Record<string,number> }
export type Change = (state:Progress)=>Progress
const object = (v:Json|undefined) => typeof v==='object' && v && !Array.isArray(v) ? v : {}
export function readProgress(preferences:Json):Progress {
  const data=object(object(preferences).tutorials)
  const result:Progress={active:typeof data.active==='string'?data.active:'', suggestions:data.suggestions!==false, entries:{}, seen:{}}
  for(const guide of guides) {
    const entry=object(object(data.entries)[guide.id])
    if(entry.version===guide.version && typeof entry.step==='number' && Number.isInteger(entry.step) && entry.step>=0 && entry.step<guide.steps.length &&
      (entry.status==='in-progress'||entry.status==='skipped'||entry.status==='completed')) {
      result.entries[guide.id]={version:guide.version,step:entry.step,status:entry.status}
    }
    if(object(data.seen)[guide.id]===guide.version)result.seen[guide.id]=guide.version
  }
  return result
}
export function mark(guide:Guide, step:number, status:Entry['status'], active:string):Change {
  return state=>({...state, active, entries:{...state.entries,[guide.id]:{version:guide.version,step,status}}})
}
export async function saveProgress(owner:string,change:Change) {
  const db=getSupabaseClient()
  if(!db)throw Error('Unavailable')
  for(let attempt=0;attempt<4;attempt++) {
    const profile=await db.from('profiles').select('preferences,updated_at').eq('id',owner).maybeSingle()
    if(profile.error || !profile.data)throw Error('Profile unavailable')
    const preferences=object(profile.data.preferences)
    const previous=readProgress(preferences)
    const next=change(previous)
    const stored=object(preferences.tutorials)
    const entries={...object(stored.entries)},seen={...object(stored.seen)}
    for(const guide of guides){
      const id=guide.id
      if(next.entries[id]!==previous.entries[id]){
        if(next.entries[id])entries[id]=next.entries[id]
        else delete entries[id]
      }
      if(next.seen[id]!==previous.seen[id])seen[id]=next.seen[id]
    }
    const tutorials={...stored,suggestions:next.suggestions,entries,seen,
      active:next.entries[next.active]?.status==='in-progress'?next.active:''}
    const update=await db.from('profiles').update({preferences:{...preferences,tutorials}})
      .eq('id',owner).eq('updated_at',profile.data.updated_at).select('id').maybeSingle()
    if(update.error)throw update.error
    if(update.data)return
  }
  throw Error('Concurrent changes')
}

