import { useCallback, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/auth-context'
import { guides } from './guides'
import { TutorialContext } from './context'
import { readProgress,saveProgress,type Change } from './progress'
import type { Json } from '../lib/database.types'

export function TutorialProvider({children}:{children:ReactNode}) {
  const {session,account}=useAuth()
  if(!session || !account?.profile || account.access.status!=='active')return children
  return <AccountTutorials key={session.user.id} owner={session.user.id} preferences={account.profile.preferences}
    admin={account.access.role==='admin' && account.access.admin_ready}>{children}</AccountTutorials>
}
function AccountTutorials({owner,preferences,admin,children}:{owner:string;preferences:Json;admin:boolean;children:ReactNode}) {
  const [state,setState]=useState(()=>readProgress(preferences))
  const [error,setError]=useState(false)
  const queue=useRef<Change[]>([]), writing=useRef(false)
  const flush=useCallback(async()=>{
    if(writing.current)return
    writing.current=true
    try {
      while(queue.current.length) {
        await saveProgress(owner,queue.current[0])
        queue.current.shift()
      }
      setError(false)
    } catch {setError(true)} finally {writing.current=false}
  },[owner])
  const change=useCallback((update:Change)=>{
    setState(update)
    queue.current.push(update)
    void flush()
  },[flush])
  return <TutorialContext.Provider value={{state,change,available:guides.filter(g=>g.id!=='admin'||admin),error,retry:flush}}>{children}</TutorialContext.Provider>
}

