import type { Json } from '../lib/database.types'
import { db } from '../library/data'
import { validate, type Question } from '../library/material'

export const modes = {
  quick_review: 'Mixed practice / quick review', flashcards: 'Flashcards', quiz: 'Quiz',
  matching: 'Matching', active_recall: 'Active recall', exam_simulation: 'Exam simulation',
  mistake_review: 'Mistake review', smart_learn: 'Smart Learn',
} as const
export type Mode = keyof typeof modes
export type ResponseKind = 'answer' | 'skip' | 'rate'
export type Attempt = { kind:ResponseKind; value:Json; correct:boolean|null; rating:string|null; review?:{before:string;after:string;due:string;hint:boolean} }
export type Options = { sections:string[]; bookmarks:boolean; format:string; order:string; threshold:number;recallTyped?:boolean }
export type Journal = {edition:6;reviewer:string;title:string;cards:Question[];options:Options;responses:Record<string,Attempt>}
export type Session = {id:string;mode:Mode;started_at:string;completed_at:string|null;summary:Journal}
export const sessionURL=(id:string)=>'/app/study/session?id='+encodeURIComponent(id)
export function exclusion(q:Question,mode:Mode) {
  if(q.properties.kind==='study_note')return 'Reading notes'
  if(validate(q))return 'Incomplete questions'
  if(mode==='matching' && q.format!=='matching')return 'Requires matching pairs'
  if(mode==='active_recall' && !['identification','flashcard','fill_in_the_blanks','image_identification'].includes(q.format))return 'Requires a typed answer'
  if((mode==='quiz'||mode==='exam_simulation') && q.format==='flashcard')return 'Self-rated flashcards'
  return ''
}
export const isCard=(q:Question,mode:Mode)=>mode==='flashcards'||(q.format==='flashcard' && mode!=='active_recall')
export function shuffled<T>(items:T[]) {
  const result=[...items]
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
  return result
}
export async function start(reviewer:string,kind:Mode,queue:string[],options:Options,key:string){
  const {data,error}=await db().rpc('start_study',{reviewer,kind,queue,options,request_key:key})
  if(error || !data)throw error ?? Error('Session creation was not confirmed.')
  return data
}
export async function loadSession(id:string){
  const {data,error}=await db().from('study_sessions').select('id,mode,started_at,completed_at,summary').eq('id',id).eq('summary->>edition','6').single()
  if(error)throw error
  return data as unknown as Session
}
export async function record(id:string,q:string,value:Json,kind:ResponseKind,hinted=false){
  const {error}=await db().rpc('record_study_response',{target:id,question:q,response:value,disposition:hinted && kind!=='skip'?kind+'_hint':kind})
  if(error)throw error
  return loadSession(id)
}
export async function history(owner:string,completedOnly=false,unfinished=false,smartOnly=false) {
  const table=db().from('study_sessions')
  const columns='id,mode,started_at,completed_at,title:summary->>title'
  let query=(completedOnly?table.select(`${columns},responses:summary->responses` as const):table.select(columns))
    .eq('owner_id',owner).eq('summary->>edition','6')
  if(completedOnly)query=query.not('completed_at','is',null)
  if(smartOnly)query=query.eq('mode','smart_learn')
  if(unfinished)query=query.is('completed_at',null)
  const {data,error}=await query.order('started_at',{ascending:false}).limit(completedOnly?3:unfinished?2:20)
  if(error)throw error
  return data.map(row=>{
    const responses='responses' in row ? row.responses : null
    const graded=responses && typeof responses==='object' && !Array.isArray(responses)
      ? Object.values(responses).filter(r=>r && typeof r==='object' && 'kind' in r && r.kind==='answer') : []
    const correct=graded.filter(r=>r && typeof r==='object' && 'correct' in r && r.correct===true).length
    return {...row,accuracy:graded.length?Math.round(100*correct/graded.length):null}
  })
}
export function duration(started:string,ended:string){
  const seconds=Math.max(0,Math.round((Date.parse(ended)-Date.parse(started))/1000))
  return Math.floor(seconds/60)+'m '+seconds%60+'s'
}
export function answerText(value:Json):string {
  if(Array.isArray(value))return value.map(answerText).join(' · ')
  if(value && typeof value==='object')return [value.term,value.definition].join(' — ')
  return String(value ?? '')
}
