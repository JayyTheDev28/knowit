import { randomUUID } from 'node:crypto'

// Transport fixture for the UI. PostgreSQL runs the real grading and isolation tests.
export function studyRequest({sessions,docs,resource,data,method,url,send,res,issue,controls}){
  if(resource==='study_sessions'){
    const id=url.searchParams.get('id')?.slice(3)
    send(res,id?sessions.get(id):[...sessions.values()].reverse().map(s=>({...s,title:s.summary.title,responses:s.summary.responses})))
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
    responses[card.id] ??= {kind:data.disposition,value:data.response,rating:data.disposition==='rate'?data.response:null,
      correct:data.disposition==='answer'?JSON.stringify(data.response)===JSON.stringify(card.answer):null}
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
