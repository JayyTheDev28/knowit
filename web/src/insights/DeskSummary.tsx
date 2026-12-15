import { Link } from 'react-router'
import { useResource } from '../library/data'
import { Collectible } from './Collectible'
import { designs,earnedFirst } from './catalog'
import { milestones,useReport } from './data'
import { consistency,shift } from './metrics'

export function DeskSummary(){
  const {data}=useReport(7,'',true)
  const awards=useResource(milestones)
  const recent=earnedFirst(awards.data??[]).slice(0,2)
  if(!data)return null
  const week=consistency(data.days,data.today).week
  const peak=Math.max(1,...data.days.map(d=>d.attempts))
  return <div className="desk-learning">
    <Link to="/app/progress">
      <span>Last 7 days<small>{week} study {week===1?'day':'days'} · {data.stages.mastered??0} mastered</small></span>
      <span aria-hidden="true">{Array.from({length:7},(_,i)=>{
        const count=data.days.find(d=>d.day===shift(data.today,i-6))?.attempts??0
        return <i key={i} style={{height:3+count/peak*26}}/>
      })}</span>
    </Link>
    {recent.length>0 && <Link to="/app/achievements">
      <span>Recently earned<small>{designs[recent[0].code][1]}</small></span>
      <span>{recent.map(a=><Collectible key={a.code} award={a}/>)}</span>
    </Link>}
  </div>
}
