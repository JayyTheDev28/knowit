import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeading } from '../components/PageHeading'
import { Mascot } from '../components/Mascot'
import { Select } from '../components/ui/Fields'
import { LinkButton } from '../components/ui/Button'
import { EmptyState,ErrorState,LoadingState } from '../components/ui/States'
import { AnimatedCount } from '../components/AnimatedCount'
import { TutorialHint } from '../tutorials/TutorialSurface'
import { tutorialAction } from '../tutorials/guides'
import { modes,sessionURL } from '../study/session'
import { useReport } from './data'
import { accuracy,compare,dateLabel,elapsed,score,shift,sumDays,type Grouping,type Report } from './metrics'
import { Activity,Calendar,Mastery,Recall } from './Charts'

export default function ProgressPage(){
  const [range,setRange]=useState(28)
  const [reviewer,setReviewer]=useState('')
  const {data,error,refresh}=useReport(range,reviewer)
  return <div className="insights">
    <div className="material-tools">
      <div className="study-title" data-mascot-host><PageHeading title="Progress"/>
        <Mascot variant="tuxedo-thinking" size="small" motion="peek" reaction="hover"/>
        <TutorialHint id="insights"/></div>
      <div id="report-filters">
        <Select id="report-range" label="Date range" value={range} onChange={e=>{
          setRange(Number(e.target.value));tutorialAction('filter-report')
        }}>
          {[7,28,90,365].map(n=><option key={n} value={n}>Last {n} days</option>)}<option value={0}>All time</option>
        </Select>
        <Select id="report-book" label="Reviewer" value={reviewer} onChange={e=>{
          setReviewer(e.target.value);tutorialAction('filter-report')
        }}>
          <option value="">All reviewers</option>
          {!data && reviewer && <option value={reviewer}>Selected reviewer</option>}
          {data?.books.map(b=><option key={b.id} value={b.id}>{b.title}{b.archived?' (archived)':''}</option>)}
        </Select>
      </div>
    </div>
    {error?<ErrorState description={error} onRetry={refresh}/>:!data?<LoadingState/>:
      !data.days.length && !data.sessions && !Object.keys(data.stages).length?
        <EmptyState title="No practice in this selection" description="Try a different date range or record your first answer."
          action={<LinkButton to="/app/study">Study</LinkButton>}/>:
        <ReportBody key={range+reviewer} data={data} range={range}/>}
  </div>
}

function ReportBody({data,range}:{data:Report;range:number}){
  const {days,today}=data
  const total=sumDays(days)
  const start=range?shift(today,1-range):days[0]?.day??today
  const period={days,start,today}
  return <div className="report-body">
    <dl className="study-stats report-stats">
      <div><dt>Completed sessions</dt><dd><AnimatedCount value={data.sessions}/></dd></div>
      <div><dt>Questions practiced</dt><dd><AnimatedCount value={total.attempts}/></dd></div>
      <div><dt>Graded accuracy</dt><dd>{accuracy(total)===null?'—':<><AnimatedCount value={accuracy(total)!}/>%</>}</dd>
        <small>{total.correct} correct · {total.wrong} incorrect</small></div>
      <div><dt>Elapsed time</dt><dd>{elapsed(data.seconds)}</dd><small>Includes time away</small></div>
    </dl>
    <div className="report-spread">
      <div>
        {days.length?<Activity {...period}/>:<section><h2>No answers in this range</h2><Link className="text-link" to="/app/review">Open Daily review</Link></section>}
        <Comparison data={data}/>
        <section className="weak-list"><header><h2>Needs practice</h2><Link className="text-link" to="/app/review">Daily review</Link></header>
          <small>Misses and Again ratings in this range, plus current difficulty</small>
          {data.weak.length?data.weak.map(q=><Link key={q.id} to={'/app/reviewers/'+q.book+'?question='+q.id}>
            <span>{q.prompt}<small>{q.title}{q.archived?' · Archived':''}</small></span>
            <span>{q.wrong>0 && <small>{q.wrong} incorrect</small>}{q.again>0 && <small>{q.again} Again</small>}
              {q.difficulty>0 && <small>Extra practice</small>}</span>
          </Link>):<p>No questions flagged here</p>}
        </section>
        <section className="learning-timeline"><h2>Recently completed</h2>
          {data.recent.length?data.recent.map(s=><Link key={s.id} to={sessionURL(s.id)}>
            <time>{dateLabel(s.completed_at)}</time><span>{s.title}<small>{modes[s.mode]}</small></span><small>{elapsed(s.elapsed)}</small>
          </Link>):<p>Completed sessions will appear here.</p>}
        </section>
      </div>
      <div>
        <Mastery counts={data.stages}/>
        <Calendar {...period}/>
        <Recall totals={total}/>
      </div>
    </div>
  </div>
}

function Comparison({data}:{data:Report}){
  const [group,setGroup]=useState<Grouping>('Subject')
  const rows=compare(data.topics,group)
  return <section className="comparison"><header><h2>Practice by topic</h2>
    <div className="plot-toggle">{(['Subject','Reviewer','Section'] as const).map(key=>
      <button key={key} aria-pressed={group===key} onClick={()=>setGroup(key)}>{key}</button>)}</div></header>
    <small>Graded accuracy · Subjects follow your folders</small>
    <div className="compare-rows" key={group}>
      {rows.map(row=><div key={row.id}><strong>{row.name}</strong><span>{score(row)}</span>
        <div className="bar-track"><span style={{width:(accuracy(row)??0)+'%'}}/></div>
        <small>{row.correct} correct of {row.correct+row.wrong} graded · {row.attempts} practiced</small>
      </div>)}
      {!rows.length && <p>No answers recorded</p>}
    </div>
  </section>
}
