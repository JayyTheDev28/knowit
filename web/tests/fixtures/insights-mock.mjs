// Display fixtures only. The migration tests compute eligibility and reports in PostgreSQL.
export function sampleReport({p_days,p_reviewer},populated=false){
  const today='2026-12-15'
  const books=[{id:'book0',title:'Cell biology'},{id:'book1',title:'World literature'}]
  const empty={today,days:[],books:[],stages:{},weak:[],recent:[],topics:[],seconds:0,sessions:0}
  if(!populated)return empty
  const count=p_days||32
  const days=Array.from({length:Math.min(count,32)},(_,i)=>{
    const offset=Math.min(count,32)-i-1
    if([4,9,16,23,24].includes(offset))return null
    const day=new Date(Date.parse(today)-offset*86400000).toISOString().slice(0,10)
    const correct=[12,7,9,7,5,11,6,4][offset%8]
    const wrong=[1,2,3,1,4,3,1][offset%7]
    return {day,correct,wrong,attempts:correct+wrong+4,again:1,hard:0,good:2,easy:1,book:offset%3===0?'book1':'book0'}
  }).filter(d=>d && (!p_reviewer||d.book===p_reviewer))
  const topics=books.flatMap(({title,id},i)=>{
    const subset=days.filter(d=>d.book===id)
    const sum=k=>subset.reduce((s,d)=>s+d[k],0)
    return subset.length?[{book:id,title,subject:i?'Literature':'Biology',section_id:id,section:i?'Poetry':'Cell structure',attempts:sum('attempts'),correct:sum('correct'),wrong:sum('wrong')}]:[]
  })
  return {...empty,books,days,topics,sessions:days.length,seconds:days.length*465,
    stages:p_reviewer?{learning:3,familiar:2,mastered:1}:{new:6,learning:7,familiar:12,proficient:9,mastered:8},
    weak:p_reviewer==='book1'?[]:[{id:'q0',book:'book0',title:'Cell biology',prompt:'Which organelle produces most of the ATP in a cell?',wrong:2,again:1,difficulty:2}],
    recent:days.slice(-4).reverse().map((d,i)=>({id:'try'+i,title:books.find(b=>b.id===d.book).title,completed_at:d.day,elapsed:465,mode:i?'quick_review':'smart_learn'}))}
}

export function sampleAwards(populated=false){
  const counts={notebook:1,session:1,smart:1,practice:50,subjects:3,mastery:5,recovery:3,days:7,perfect:1,spacing:10,modes:3,guide:1,saved:1}
  return Object.entries(counts).map(([code,goal],i)=>{
    const earned=populated && [0,1,2,3,5,7,9,11].includes(i)
    return {code,goal,amount:earned?goal:populated?Math.floor(goal*.7):0,earned:earned?'2026-12-'+String(i+1).padStart(2,'0')+'T12:00:00Z':null}
  })
}
