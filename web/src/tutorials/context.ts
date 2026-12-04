import { createContext, useContext } from 'react'
import type { Change, Progress } from './progress'
import type { Guide } from './guides'
export const TutorialContext=createContext<{
  state:Progress; change:(update:Change)=>void; available:Guide[]; error:boolean; retry:()=>void
}|null>(null)
export function useTutorials() {
  const ctx=useContext(TutorialContext)
  if(!ctx)throw Error('TutorialProvider required')
  return ctx
}

