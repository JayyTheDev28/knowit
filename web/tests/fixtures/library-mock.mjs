// Browser-only PostgREST fixture. The SQL suite independently runs the real RPCs and RLS.
import { sampleReport,sampleAwards } from './insights-mock.mjs'
import { studyRequest } from './study-mock.mjs'
import { randomUUID } from 'node:crypto'

export function libraryFixture() {
  const owners=new Map()
  return ({account,available,path,method,data,url,res,send,issue,controls})=>{
    const resource=path.replace('/rest/v1/','')
    if(!['rpc/learning_report','rpc/my_milestones','learning_queue','study_sessions','rpc/start_study','rpc/record_study_response','reviewers','folders','questions','rpc/reviewer_document','rpc/save_reviewer_document'].includes(resource))return false
    if(!available || account.status!=='active'){issue(res,'unavailable',403);return true}
    if(resource==='rpc/learning_report'){send(res,sampleReport(data,controls.practiceFixture));return true}
    if(resource==='rpc/my_milestones'){send(res,sampleAwards(controls.practiceFixture));return true}
    if(!owners.has(account.id))owners.set(account.id,{sessions:new Map(),folders:new Map(),docs:new Map(),keys:new Map()})
    const {folders,docs,keys,sessions}=owners.get(account.id)
    if(studyRequest({sessions,docs,resource,data,method,url,send,res,issue,controls}))return true
    const stamp=new Date().toISOString()
    const id=url.searchParams.get('id')?.slice(3)
    const table=resource==='folders'?folders:docs
    if(resource==='rpc/reviewer_document')send(res,docs.get(data.target) ?? null)
    else if(resource==='rpc/save_reviewer_document'){
      if(controls.failSave){controls.failSave=false;issue(res,'Connection interrupted',503);return true}
      const old=docs.get(data.target)
      if(data.target && (!old || old.version!==data.expected)){issue(res,'Changed since last save',409);return true}
      if(!data.target && keys.has(data.request_key)){send(res,docs.get(keys.get(data.request_key)));return true}
      const doc={...data.material,id:data.target ?? randomUUID(),version:stamp,created_at:old?.created_at ?? stamp}
      const ids=new Map()
      for(const s of doc.sections){const key=s.id;if(key.startsWith('new-'))s.id=randomUUID();ids.set(key,s.id)}
      for(const q of doc.questions){if(q.id.startsWith('new-'))q.id=randomUUID();q.section_id=ids.get(q.section_id) ?? null}
      docs.set(doc.id,doc);keys.set(data.request_key,doc.id);send(res,doc)
    }else if(method==='GET'){
      const rows=resource==='questions'?[...docs.values()].flatMap(d=>d.questions.filter(q=>q.is_bookmarked).map(q=>({...q,reviewer_id:d.id,reviewers:{title:d.title}}))):
        resource==='folders'?[...folders.values()]:[...docs.values()].map(d=>({...d,updated_at:d.version,reviewer_sections:[{count:d.sections.length}],questions:[{count:d.questions.length}]}))
      const offset=Number(url.searchParams.get('offset') ?? 0)
      send(res,rows.slice(offset,offset+Number(url.searchParams.get('limit') ?? 200)))
    }else if(method==='POST'){
      const row={...data,id:randomUUID(),updated_at:stamp};folders.set(row.id,row);send(res,{id:row.id})
    }else if(!table.has(id))issue(res,'Unavailable',404)
    else {
      if(method==='PATCH')Object.assign(table.get(id),data,{updated_at:stamp,version:stamp})
      if(method==='DELETE'){
        table.delete(id)
        if(resource==='folders')for(const doc of docs.values())if(doc.folder_id===id)doc.folder_id=null
      }
      send(res,method==='PATCH'?table.get(id):{id})
    }
    return true
  }
}
