import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { LinkButton } from '../components/ui/Button'
import { ErrorState, LoadingState } from '../components/ui/States'
import { useResource } from '../library/data'
import { loadSession } from '../study/session'
import { SessionView } from '../study/SessionView'

function SavedSession({id}:{id:string}){
  const read=useCallback(()=>loadSession(id),[id])
  const {data,error,refresh}=useResource(read)
  return error?<ErrorState description={error} onRetry={refresh}/>:data?<SessionView initial={data}/>:<LoadingState/>
}
export default function StudySessionPage(){
  const [params]=useSearchParams()
  const id=params.get('id')
  return id?<SavedSession key={id} id={id}/>:<><PageHeading title="Room to focus" description="Choose a reviewer or resume a saved session."/><LinkButton to="/app/study">Return to study</LinkButton></>
}
