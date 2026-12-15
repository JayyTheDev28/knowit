import { useCallback } from 'react'
import { db, useResource } from '../library/data'
import type { Report } from './metrics'
import type { Award } from './catalog'

export function useReport(range:number,reviewer='',compact=false){
  const load=useCallback(async()=>{
    const {data,error}=await db().rpc('learning_report',{p_days:range,p_reviewer:reviewer||null,p_compact:compact})
    if(error || !data)throw error??Error('Study history unavailable.')
    return data as unknown as Report
  },[range,reviewer,compact])
  return useResource(load)
}

export async function milestones(){
  const {data,error}=await db().rpc('my_milestones',{})
  if(error || !Array.isArray(data))throw error??Error('Collection unavailable.')
  return data as unknown as Award[]
}
