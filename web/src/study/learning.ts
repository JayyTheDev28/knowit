import type { Tables } from '../lib/database.types'

export const stages = ['new','learning','familiar','proficient','mastered'] as const
export const focuses = {
  recommended:'Recommended', overdue:'Overdue', today:'Due today', difficult:'Needs practice', fresh:'New',
}
export type Focus = keyof typeof focuses
export type Row = Tables<'learning_queue'>
export type Card = Row & {bucket:'overdue'|'today'|'fresh'|'later'; due:number}
export type Schedule = ReturnType<typeof schedule>

export function midnight(date:Date,offset=0){
  return new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset)
}

export function schedule(rows:Row[],date:Date){
  const today=+midnight(date), tomorrow=+midnight(date,1)
  const cards:Card[]=[]
  const seen=new Set<string>()
  for(const row of rows){
    if(seen.has(row.id))continue
    seen.add(row.id)
    const due=row.next_review_at?Date.parse(row.next_review_at):Infinity
    const bucket=!row.next_review_at?'fresh':due<today?'overdue':due<tomorrow?'today':'later'
    cards.push({...row,due,bucket})
  }
  const priority={overdue:0,today:1,fresh:2,later:3}
  cards.sort((a,b)=>priority[a.bucket]-priority[b.bucket] || b.difficulty-a.difficulty ||
    a.due-b.due || a.position-b.position || a.id.localeCompare(b.id))
  const byBook=new Map<string,Card[]>()
  for(const card of cards){
    const group=byBook.get(card.reviewer_id)??[]
    group.push(card)
    byBook.set(card.reviewer_id,group)
  }
  const upcoming=Array.from({length:7},(_,i)=>{
    const day=midnight(date,i+1), end=+midnight(date,i+2)
    return {day,count:cards.filter(c=>c.due>=+day && c.due<end).length}
  })
  return {cards,byBook,upcoming}
}

export function selectCards(cards:Card[],focus:Focus,section='all',limit=Infinity){
  return cards.filter(card=>{
    if(section!=='all' && (card.section_id??'none')!==section)return false
    if(focus==='recommended')return card.bucket!=='later'
    if(focus==='difficult')return card.difficulty>0
    return card.bucket===focus
  }).slice(0,limit)
}
export function dueCount(cards:Card[]){
  return cards.filter(c=>c.bucket==='overdue'||c.bucket==='today').length
}
export function stageName(stage:string){return stage[0].toUpperCase()+stage.slice(1)}
