import { useCallback, useEffect, useMemo, useState } from 'react'
import { db, pages, useResource } from '../library/data'
import { midnight, schedule, type Row } from './learning'

export function useSchedule(book?:string){
  const [day,setDay]=useState(()=>midnight(new Date()))
  const load=useCallback((owner:string)=>pages<Row>((from,to)=>{
    const query=db().from('learning_queue').select('*').eq('owner_id',owner)
    if(book)query.eq('reviewer_id',book)
    return query.order('id').range(from,to)
  }),[book])
  const {data,error,refresh}=useResource(load)
  useEffect(()=>{
    function update(){
      if(document.hidden || +midnight(new Date())===+day)return
      setDay(midnight(new Date()))
      refresh()
    }
    const timer=setTimeout(update,Math.max(100,+midnight(day,1)-Date.now()))
    document.addEventListener('visibilitychange',update)
    return ()=>{
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',update)
    }
  },[day,refresh])
  return {data:useMemo(()=>data?schedule(data,day):undefined,[data,day]),error,refresh}
}
