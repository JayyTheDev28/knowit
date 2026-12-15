import { Link, NavLink } from 'react-router'
import { useState, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { PaperLandscape } from '../components/PaperLandscape'
import { useToast } from '../context/toast-context'
import { db, message, quantity, type Folder, type Summary } from './data'

import { ReviewLink } from '../study/Mastery'
import { dueCount, type Card, type Schedule } from '../study/learning'
import { tone } from './material'

export function Cover({title,folder,subject}:{title:string;folder:string;subject:string}){
  return <span className="book-cover" data-tone={tone(subject)}>
    <span className="cloth"><PaperLandscape print={tone(subject)}/><small>{folder}</small><strong>{title}</strong></span>
  </span>
}

export function FolderShelf({groups,items,selected,schedule}:{schedule?:Schedule;groups:Folder[];items:Summary[];selected?:string}){
  const due=new Map<string,number>()
  for(const item of items)if(item.folder_id && !item.archived_at){
    due.set(item.folder_id,(due.get(item.folder_id)??0)+dueCount(schedule?.byBook.get(item.id)??[]))
  }
  const counts=new Map<string,number>()
  for(const item of items)if(item.folder_id)counts.set(item.folder_id,(counts.get(item.folder_id)??0)+1)
  return <div className="folder-shelf">{groups.map(folder=><Link className="desk-folder" key={folder.id}
    data-tone={tone(folder.id)} data-folder={folder.id} aria-current={selected===folder.id?'page':undefined} to={'/app/library?folder='+folder.id}>
    <span className="folder-sheets" aria-hidden="true"/>
    <span className="folder-face"><strong>{folder.name}</strong><small>{quantity(counts.get(folder.id)??0,'reviewer')}{!!due.get(folder.id) && ' · '+due.get(folder.id)+' due'}</small></span>
  </Link>)}</div>
}

export function Notebook({item,folder,menu,onUpdate,cards}:{cards?:Card[];
  item:Summary; folder?:string; menu?:ReactNode; onUpdate:(item:Summary)=>void
}){
  const color=tone(item.folder_id??item.id)
  const path='/app/reviewers/'+item.id
  const [saving,setSaving]=useState(false)
  const notify=useToast()
  async function favorite(){
    if(saving)return
    setSaving(true)
    try {
      const {data,error}=await db().from('reviewers').update({is_favorite:!item.is_favorite})
        .eq('id',item.id).eq('updated_at',item.updated_at).select('updated_at,is_favorite').single()
      if(error)throw error
      onUpdate({...item,...data})
    } catch(e){notify(message(e),{tone:'error'})}
    finally{setSaving(false)}
  }
  return <article className="reviewer-entry notebook" data-tone={color}>
    <NavLink className={({isTransitioning})=>'book-cover'+(isTransitioning?' turning':'')} viewTransition to={path}>
      <div className="cloth">
        <PaperLandscape print={color}/>
        <small>{folder??'Unfiled'}</small>
        <h2>{item.title}</h2>
        <span>{quantity(item.questions[0]?.count??0,'question')} · {quantity(item.reviewer_sections[0]?.count??0,'section')}</span>
      </div>
    </NavLink>
    <button type="button" className="book-ribbon" aria-label={'Favorite '+item.title} title={item.is_favorite?'Remove favorite':'Add favorite'}
      aria-pressed={item.is_favorite} aria-busy={saving} onClick={favorite}><Icon name="star" size={17}/></button>
    <div className="book-details">{item.description && <p>{item.description}</p>}
      <small>Edited {new Date(item.updated_at).toLocaleDateString()}{item.tags.length>0 && ' · '+item.tags.join(', ')}</small>
      {!item.archived_at && <ReviewLink cards={cards}/>}
      <div className="book-actions">
        <Link to={'/app/study?reviewer='+item.id}><Icon name="play" size={16}/>Study</Link>
        <Link to={path} aria-label={'Edit '+item.title} title="Edit reviewer"><Icon name="pencil" size={17}/>{!menu && 'Edit'}</Link>
        {menu}
      </div>
    </div>
  </article>
}
