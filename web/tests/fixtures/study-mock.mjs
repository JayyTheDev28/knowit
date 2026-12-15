import { randomUUID } from 'node:crypto'

// Transport fixture for the UI. PostgreSQL runs the real grading and isolation tests.
export function studyRequest({sessions,docs,resource,data,method,url,send,res,issue,controls}){
  if(resource==='learning_queue'){
    const id=url.searchParams.get('reviewer_id')?.slice(3)
    const rows=[...docs.values()].filter(d=>!d.archived_at && (!id||d.id===id)).flatMap(d=>
      d.questions.filter(q=>q.properties.kind!=='study_note').map((q,position)=>({
        id:q.id,reviewer_id:d.id,position,section_id:q.section_id,
        section_title:d.sections.find(s=>s.id===q.section_id)?.title??null,
        mastery:'new',difficulty:0,next_review_at:null,...q.progress,
      })))
    const offset=Number(url.searchParams.get('offset')??0)
    send(res,rows.slice(offset,offset+Number(url.searchParams.get('limit')??200)))
  }else if(resource==='study_sessions'){
    const id=url.searchParams.get('id')?.slice(3)
    const mode=url.searchParams.get('mode')?.slice(3)
    send(res,id?sessions.get(id):[...sessions.values()].reverse().filter(s=>!mode||s.mode===mode).map(s=>({...s,title:s.summary.title,responses:s.summary.responses})))
  }else if(resource==='rpc/start_study'){
    const prev=[...sessions.values()].find(s=>s.start_key===data.request_key)
    if(prev){send(res,prev.id);return true}
    const doc=docs.get(data.reviewer)
    if(!doc){issue(res,'Unavailable',404);return true}
    const id=randomUUID()
    sessions.set(id,{id,start_key:data.request_key,mode:data.kind,started_at:new Date().toISOString(),completed_at:null,
      summary:{edition:6,title:doc.title,reviewer:doc.id,options:data.options,cards:data.queue.map(k=>structuredClone(doc.questions.find(q=>q.id===k))),responses:{}}})
    send(res,id)
  }else if(resource==='rpc/record_study_response'){
    const s=sessions.get(data.target), card=s?.summary.cards.find(q=>q.id===data.question)
    if(!card){issue(res,'Unavailable',404);return true}
    const responses=s.summary.responses
    if(!responses[card.id]){
      const kind=data.disposition.split('_')[0]
      const correct=kind==='answer'?JSON.stringify(data.response)===JSON.stringify(card.answer):null
      const entry={kind,value:data.response,rating:kind==='rate'?data.response:null,correct}
      const q=docs.get(s.summary.reviewer)?.questions.find(q=>q.id===card.id)
      if(q && kind!=='skip'){
        const due=new Date(Date.now()+86400000).toISOString()
        entry.review={before:q.progress?.mastery??'new',after:'learning',hint:data.disposition.endsWith('_hint'),due}
        q.progress={mastery:'learning',next_review_at:due,difficulty:correct===false?2:0}
      }
      responses[card.id]=entry
    }
    if(!s.completed_at && Object.keys(responses).length===s.summary.cards.length)s.completed_at=new Date().toISOString()
    if(controls.loseStudyResponse){controls.loseStudyResponse=false;issue(res,'Connection interrupted',503);return true}
    send(res,responses[card.id])
  }else if(resource==='questions' && url.searchParams.has('id')){
    const id=url.searchParams.get('id')?.slice(3),q=[...docs.values()].flatMap(d=>d.questions).find(q=>q.id===id)
    if(method==='GET')send(res,q?[{is_bookmarked:q.is_bookmarked}]:[])
    else if(q){q.is_bookmarked=data.is_bookmarked;send(res,{id})}else issue(res,'Unavailable',404)
  }else return false
  return true
}
