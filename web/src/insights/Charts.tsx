import { useState } from 'react'
import { AnimatedCount } from '../components/AnimatedCount'
import { stages,stageName } from '../study/learning'
import { accuracy,buckets,consistency,dateLabel,score,shift,type Day } from './metrics'
import { tutorialAction } from '../tutorials/guides'

type Range={days:Day[];start:string;today:string}
function Pager({prev,next,move}:{prev:boolean;next:boolean;move:(step:number)=>void}){
  return <div className="plot-nav">
    <button disabled={!prev} aria-label="Earlier dates" onClick={()=>move(-1)}>‹</button>
    <button disabled={!next} aria-label="Later dates" onClick={()=>move(1)}>›</button>
  </div>
}

export function Activity({days,start,today}:Range){
  const [weekly,setWeekly]=useState(shift(today,-28)>=start)
  const [offset,setOffset]=useState(0)
  const [active,setActive]=useState<number>()
  const all=buckets(days,start,today,weekly)
  const width=weekly?13:14
  const end=all.length-offset*width
  const points=all.slice(Math.max(0,end-width),end)
  const max=Math.max(1,...points.map(p=>p.attempts))
  const selected=points[active??-1]??points.at(-1)!
  const label=(p:typeof selected)=>dateLabel(p.day)+(p.end===p.day?'':' – '+dateLabel(p.end))
  const x=(i:number)=>1000*(i+.5)/points.length
  const y=(n:number)=>200-2*n
  const path=points.map((p,i)=>{
    const n=accuracy(p)
    if(n===null)return ''
    return (i && accuracy(points[i-1])!==null?'L':'M')+x(i)+' '+y(n)
  }).join(' ')
  const graded=points.filter(p=>accuracy(p)!==null)
  const delta=graded.length>1?accuracy(graded.at(-1)!)!-accuracy(graded[0])!:null
  return <section className="activity-plot" id="activity-plot">
    <header><h2>Study activity</h2><div className="plot-toggle">
      {['Daily','Weekly'].map((name,i)=><button key={name} aria-pressed={weekly===!!i}
        onClick={()=>{setWeekly(!!i);setOffset(0);setActive(undefined)}}>{name}</button>)}</div></header>
    <div className="plot-key"><span>Questions practiced</span><span>Graded accuracy</span></div>
    <div className="plot-scale"><span>{max}</span><span>100%</span></div>
    <div className="plot" key={weekly+'-'+offset}>
      <svg aria-hidden="true" viewBox="0 0 1000 200" preserveAspectRatio="none">
        <path d={path} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2.5" strokeLinejoin="round"/>
      </svg>
      {points.map((p,i)=>{
        const n=accuracy(p)
        const show=()=>setActive(i)
        return <button key={p.day} aria-label={label(p)+', '+p.attempts+' practiced, '+score(p)}
          aria-pressed={p===selected} onFocus={show} onPointerEnter={show} onClick={show} onKeyDown={e=>{if(e.key==='Escape')setActive(undefined)}}>
          <span style={{height:100*p.attempts/max+'%'}}/>
          {active===i && <span role="tooltip" className="point-tip" data-side={i<points.length/2?'left':'right'}>
            {label(p)} · {p.attempts} practiced<br/>{p.correct} correct · {p.wrong} incorrect
          </span>}
          {n!==null && <i style={{top:y(n)/2+'%'}}/>}
        </button>
      })}
    </div>
    <div className="plot-scale"><span>0</span><span>0%</span></div>
    <div className="plot-caption"><span>{dateLabel(points[0].day)} – {dateLabel(points.at(-1)!.end)}, {points.at(-1)!.end.slice(0,4)}</span>
      <Pager prev={end>width} next={offset>0} move={s=>{setOffset(offset-s);setActive(undefined)}}/></div>
    <output>{label(selected)} · {selected.attempts} practiced · {score(selected)}{accuracy(selected)!==null?' accuracy':''}</output>
    {delta!==null && <small>First to last graded {weekly?'week':'day'} shown · {delta>0?'+':''}{delta} percentage points</small>}
  </section>
}

export function Mastery({counts}:{counts:Record<string,number>}){
  const total=Object.values(counts).reduce((a,b)=>a+b,0)
  const [choice,setChoice]=useState<string>('mastered')
  const count=counts[choice]??0
  return <section className="stage-plot" id="stage-plot">
    <h2>Current mastery</h2>
    <div className="stage-wheel">
      <svg viewBox="0 0 120 120" fill="none" strokeWidth="12" aria-hidden="true">
        <circle cx="60" cy="60" r="52" stroke="var(--line)"/>
        {stages.map((stage,i)=>{
          const part=100*(counts[stage]??0)/total
          const before=stages.slice(0,i).reduce((n,k)=>n+(counts[k]??0),0)*100/total
          return part>0 && <circle key={stage} data-stage={stage} cx="60" cy="60" r="52" pathLength="100"
            strokeDasharray={Math.max(.05,part-.55)+' 100'} strokeDashoffset={-before}
            strokeWidth={choice===stage?15:11} transform="rotate(-90 60 60)"/>
        })}
      </svg>
      <div><strong><AnimatedCount value={count}/></strong>{stageName(choice)}</div>
    </div>
    <div className="stage-list">{stages.map(stage=><button key={stage} aria-pressed={choice===stage}
      onClick={()=>{setChoice(stage);tutorialAction('inspect-stage')}}>
      <span className="learning-stage" data-stage={stage}>{stageName(stage)}</span><b>{counts[stage]??0}</b>
    </button>)}</div>
    <small>All dates · {total} questions in active reviewers</small>
  </section>
}

export function Calendar({days,start,today}:Range){
  const [month,setMonth]=useState(today.slice(0,7)+'-01')
  const [active,setActive]=useState(today)
  const activity=new Map(days.map(d=>[d.day,d]))
  const stats=consistency(days,today)
  const back=shift(month,-1),next=shift(month,32).slice(0,7)+'-01'
  const first=(new Date(month).getUTCDay()+6)%7
  const entries=Array.from({length:new Date(shift(next,-1)).getUTCDate()},(_,i)=>shift(month,i))
  function intensity(n:number){return n>=20?4:n>=10?3:n>=5?2:n?1:0}
  return <section className="study-calendar" id="study-calendar">
    <header><h2>{new Date(month).toLocaleDateString(undefined,{month:'long',year:'numeric',timeZone:'UTC'})}</h2>
      <Pager prev={back>=start} next={next<=today} move={step=>{
        const date=step<0?back:next
        setMonth(date.slice(0,7)+'-01')
        setActive(date)
      }}/></header>
    <div className="calendar-days">{['Mo','Tu','We','Th','Fr','Sa','Su'].map(day=><small key={day}>{day}</small>)}
      {entries.map((day,i)=>{
        const n=activity.get(day)?.attempts??0
        return <button key={day} aria-label={day+', '+n+' practiced'} disabled={day>today || day<start}
          data-level={intensity(n)} style={i===0?{gridColumnStart:first+1}:undefined}
          aria-pressed={day===active} onPointerEnter={e=>{if(!e.currentTarget.disabled)setActive(day)}}
          onFocus={()=>setActive(day)} onClick={()=>{setActive(day);tutorialAction('inspect-day')}}>{i+1}</button>
      })}
    </div>
    <output>{dateLabel(active)} · {activity.get(active)?.attempts??0} practiced{activity.has(active)?' · '+score(activity.get(active)!):''}</output>
    <small>Questions per day</small><div className="calendar-key">{['0','1–4','5–9','10–19','20+'].map((s,i)=><span key={s} data-level={i}>{s}</span>)}</div>
    <dl className="study-stats">{[['Study days',stats.days],['Current streak',stats.current],['Longest streak',stats.longest],['Last 7 days',stats.week]].map(([label,n])=>
      <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
    <small>Days within the selected range · UTC</small>
  </section>
}

export function Recall({totals}:{totals:Day}){
  const count=totals.attempts-totals.correct-totals.wrong
  return <section className="recall-summary"><h2>Self-assessed recall</h2>
    {count?<>{(['again','hard','good','easy'] as const).map(key=>
      <div key={key}><span>{stageName(key)}</span><meter min="0" max={count} value={totals[key]} aria-label={key}/><b>{totals[key]}</b></div>)}
      <small>{count} ratings · Excluded from graded accuracy</small></>:<p>Rate a flashcard to see your recall here.</p>}
  </section>
}
