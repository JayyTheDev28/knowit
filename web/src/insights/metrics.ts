import type { Mode } from '../study/session'

export type Grades={attempts:number;correct:number;wrong:number}
export type Day=Grades & {day:string;again:number;hard:number;good:number;easy:number}
export type Topic=Grades & {book:string;section_id:string|null;section:string;title:string;subject:string}
export type Grouping='Subject'|'Reviewer'|'Section'
export type Report={
  today:string;days:Day[];sessions:number;seconds:number
  books:{id:string;title:string;archived:boolean}[]
  topics:Topic[]
  stages:Record<string,number>
  weak:{id:string;book:string;prompt:string;title:string;wrong:number;again:number;difficulty:number;archived:boolean}[]
  recent:{id:string;mode:Mode;title:string;completed_at:string;elapsed:number}[]
}
const dayMs=86400000
export const shift=(day:string,n:number)=>new Date(Date.parse(day)+n*dayMs).toISOString().slice(0,10)
export const dateLabel=(iso:string)=>new Date(iso).toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'})
export const blankDay=(day:string):Day=>({day,attempts:0,correct:0,wrong:0,again:0,hard:0,good:0,easy:0})
export const accuracy=(d:Grades)=>d.correct+d.wrong?Math.round(100*d.correct/(d.correct+d.wrong)):null
export const score=(d:Grades)=>accuracy(d)===null?'No grades':accuracy(d)+'%'
export function elapsed(seconds:number){
  const mins=Math.floor(seconds/60)
  return mins>=60?Math.floor(mins/60)+'h '+mins%60+'m':mins?mins+'m':Math.round(seconds)+'s'
}

export function sumDays(rows:Day[]){
  const sum=blankDay('')
  for(const row of rows){
    for(const key of ['attempts','correct','wrong','again','hard','good','easy'] as const)sum[key]+=row[key]
  }
  return sum
}

export function consistency(rows:Day[],today:string){
  const dates=[...new Set(rows.filter(d=>d.attempts>0 && d.day<=today).map(d=>d.day))].sort()
  let previous='',run=0,longest=0
  for(const day of dates){
    run=previous && day===shift(previous,1)?run+1:1
    longest=Math.max(longest,run)
    previous=day
  }
  return {current:previous>=shift(today,-1)?run:0,longest,days:dates.length,
    week:dates.filter(day=>day>=shift(today,-6)).length}
}

// Weeks start on Monday. Clip partial weeks to the selected range.
export function buckets(rows:Day[],start:string,today:string,weekly:boolean){
  const index=new Map(rows.map(row=>[row.day,row]))
  const result=[]
  for(let day=start;day<=today;){
    const span=weekly?7-(new Date(day).getUTCDay()+6)%7:1
    const segment:Day[]=[]
    const first=day
    for(let n=0;n<span && day<=today;n++,day=shift(day,1)){
      const values=index.get(day)
      if(values)segment.push(values)
    }
    result.push({...sumDays(segment),day:first,end:shift(day,-1)})
  }
  return result
}

export function compare(topics:Topic[],group:Grouping){
  const items=new Map<string,Grades & {name:string;id:string}>()
  for(const t of topics){
    const id=group==='Subject'?t.subject:group==='Reviewer'?t.book:t.book+':'+t.section_id
    const name=group==='Subject'?t.subject:group==='Reviewer'?t.title:t.title+' · '+t.section
    const row=items.get(id)??{name,id,attempts:0,correct:0,wrong:0}
    row.attempts+=t.attempts
    row.correct+=t.correct
    row.wrong+=t.wrong
    items.set(id,row)
  }
  return [...items.values()].sort((a,b)=>b.attempts-a.attempts)
}
