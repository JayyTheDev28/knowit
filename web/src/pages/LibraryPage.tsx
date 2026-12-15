import { Icon } from '../components/Icon'
import { useSchedule } from '../study/useSchedule'
import { FolderShelf, Notebook } from '../library/StudyMaterials'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { db, documentById, message, persist, useLibrary, type Summary } from '../library/data'
import { copyMaterial } from '../library/material'
import { PageHeading } from '../components/PageHeading'
import { Button, LinkButton } from '../components/ui/Button'
import { Input, Select } from '../components/ui/Fields'
import { Dropdown } from '../components/ui/Dropdown'
import { Dialog } from '../components/ui/Dialog'
import { LoadingState, EmptyState, ErrorState } from '../components/ui/States'
import { useToast } from '../context/toast-context'

type Action = 'New folder'|'Rename folder'|'Delete folder'|'Rename reviewer'|'Move reviewer'|'Delete reviewer'|'Duplicate reviewer'
export default function LibraryPage() {
  const {data,error,refresh,updateBook}=useLibrary()
  const {data:schedule,refresh:reloadSchedule}=useSchedule()
  const [params,setParams]=useSearchParams()
  const folder=params.get('folder') ?? 'all'
  const [search,setSearch]=useState(''),[filter,setFilter]=useState('active'),[sort,setSort]=useState('updated_at'),[view,setView]=useState('grid')
  const [dialog,setDialog]=useState<{action:Action;item?:Summary;key:string}|null>(null)
  const [value,setValue]=useState(''),[busy,setBusy]=useState(false),[failure,setFailure]=useState('')
  const notify=useToast(),navigate=useNavigate()
  const group=data?.groups.find(f=>f.id===folder)
  function open(action:Action,item?:Summary){
    setDialog({action,item,key:crypto.randomUUID()});setFailure('')
    setValue(action==='Rename folder'?group?.name ?? '':action==='Rename reviewer'?item!.title:action==='Move reviewer'?item!.folder_id ?? '':'')
  }
  async function commit(){
    if(!dialog || busy)return
    setBusy(true);setFailure('')
    const {action,item,key}=dialog
    try{
      if(action==='Duplicate reviewer'){
        const saved=await persist(copyMaterial(await documentById(item!.id)),key)
        navigate('/app/reviewers/'+saved.id)
      }else{
        const client=db()
        const query=action==='New folder'?client.from('folders').insert({name:value.trim()}):
          action==='Delete folder'?client.from('folders').delete().eq('id',folder).eq('updated_at',group!.updated_at):
          action==='Rename folder'?client.from('folders').update({name:value.trim()}).eq('id',folder).eq('updated_at',group!.updated_at):
          action==='Delete reviewer'?client.from('reviewers').delete().eq('id',item!.id).eq('updated_at',item!.updated_at):
          client.from('reviewers').update(action==='Move reviewer'?{folder_id:value || null}:{title:value.trim()}).eq('id',item!.id).eq('updated_at',item!.updated_at)
        const result=await query.select('id').single()
        if(result.error)throw result.error
        if(action==='Delete folder')setParams({})
        if(action==='New folder'){setParams({folder:result.data.id});tutorialAction('folder-created')}
        refresh();reloadSchedule()
      }
      setDialog(null);notify(action==='Duplicate reviewer'?'Reviewer duplicated.':'Library updated.')
    }catch(e){setFailure(message(e))}finally{setBusy(false)}
  }
  const items=(data?.items ?? []).filter(r=>(folder==='all'||(r.folder_id ?? 'none')===folder) &&
    (filter==='all'||(filter==='archived'?!!r.archived_at:!r.archived_at && (filter!=='favorites'||r.is_favorite))) &&
    [r.title,r.description,...r.tags,data?.groups.find(f=>f.id===r.folder_id)?.name].some(t=>t?.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):b[sort as 'created_at'|'updated_at'].localeCompare(a[sort as 'created_at'|'updated_at']))
  const create='/app/reviewers/new'+(group?'?folder='+group.id:'')
  const needsName=dialog && ['New folder','Rename folder','Rename reviewer'].includes(dialog.action)
  return <div className="library-work"><div className="material-tools"><PageHeading title="My library"/><LinkButton to={create}><Icon name="plus"/>Create reviewer</LinkButton></div>
    {error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:<>
    <section className="folder-strip"><header className="material-tools"><h2>Folders</h2><div className="material-actions"><TutorialHint id="folders"/><Button id="new-folder" variant="secondary" onClick={()=>open('New folder')}><Icon name="folder"/>New folder</Button>{group && <Dropdown label="Folder actions" items={(['Rename folder','Delete folder'] as const).map(action=>({label:action,onSelect:()=>open(action)}))}/>}</div></header>
      {data.groups.length>0 && <FolderShelf schedule={schedule} groups={data.groups} items={data.items} selected={folder}/>}
    </section>
    <section className="shelf-heading"><h2>{group?.name??(folder==='none'?'Unfiled reviewers':'Reviewers')}</h2><nav aria-label="Library scope"><Link aria-current={folder==='all'?'page':undefined} to="/app/library">All reviewers</Link><Link aria-current={folder==='none'?'page':undefined} to="?folder=none">Unfiled</Link></nav></section>
    <div className="library-filter"><Input type="search" label="Search library" placeholder="Title, description or tag" value={search} onChange={e=>{setSearch(e.target.value);if(e.target.value.trim())tutorialAction('library-search')}}/>
      <details className="shelf-filters"><summary><Icon name="settings"/>Filters{filter!=='active' || sort!=='updated_at'?' applied':''}</summary><div>
        <Select label="Show" value={filter} onChange={e=>setFilter(e.target.value)}><option value="active">Active</option><option value="favorites">Favorites</option><option value="archived">Archived</option><option value="all">Everything</option></Select>
        <Select label="Sort by" value={sort} onChange={e=>setSort(e.target.value)}><option value="updated_at">Last modified</option><option value="created_at">Newest created</option><option value="title">Title A-Z</option></Select></div></details>
      <div className="view-switch" role="group" aria-label="Collection view">{(['grid','list'] as const).map(v=><button key={v} aria-pressed={view===v} onClick={()=>setView(v)}><Icon name={v==='grid'?'grid':'menu'} size={16}/>{v==='grid'?'Grid':'List'}</button>)}</div></div>
    {items.length?<div key={[folder,view,filter,sort].join(':')} className={'reviewer-collection '+view}>{items.map(item=><Notebook cards={schedule?.byBook.get(item.id)} onUpdate={updateBook} key={item.id} item={item} folder={data.groups.find(f=>f.id===item.folder_id)?.name} menu={<Dropdown label="Actions" items={[{label:'Edit reviewer',onSelect:()=>navigate('/app/reviewers/'+item.id)},...(['Rename reviewer','Move reviewer','Duplicate reviewer','Delete reviewer'] as const).map(action=>({label:action,onSelect:()=>open(action,item)}))]}/>}/>)}</div>:
      <EmptyState mascot={group?'tabby-reading':'tabby-loaf'} title={search || filter!=='active'?'No matching reviewers':group?'This folder is empty':'A fresh page for your learning'} description={search || filter!=='active'?'Try another search or change the filters.':'Create a reviewer to collect questions, answers and notes.'} action={<LinkButton variant="secondary" to={create}>Create reviewer</LinkButton>}/>}</>}
    <Dialog open={!!dialog} title={dialog?.action ?? 'Library action'} onClose={()=>{if(!busy)setDialog(null)}}><form className="editor-fields" onSubmit={e=>{e.preventDefault();void commit()}}>
      {needsName && <Input label="Name" disabled={busy} autoFocus required maxLength={dialog.action.includes('folder')?120:200} value={value} onChange={e=>setValue(e.target.value)}/>}
      {dialog?.action==='Move reviewer' && <Select disabled={busy} label="Destination folder" value={value} onChange={e=>setValue(e.target.value)}><option value="">Unfiled</option>{data?.groups.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</Select>}
      {dialog?.action==='Delete folder' && <p>Delete “{group?.name}”? Its reviewers will stay in your library under Unfiled.</p>}
      {dialog?.action==='Delete reviewer' && <p>Permanently delete “{dialog.item?.title}”, its sections, questions and associated study history?</p>}
      {dialog?.action==='Duplicate reviewer' && <p>Copy “{dialog.item?.title}” with all sections and questions into the same folder.</p>}
      {failure && <p role="alert">{failure}</p>}<Button type="submit" loading={busy} disabled={!!needsName && !value.trim()} variant={dialog?.action.startsWith('Delete')?'danger':'primary'}>{dialog?.action}</Button></form></Dialog>
  </div>
}
