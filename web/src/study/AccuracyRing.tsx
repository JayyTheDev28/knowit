import { AnimatedCount } from '../components/AnimatedCount'

export function AccuracyRing({value}:{value:number}){
  return <span className="accuracy-ring">
    <meter className="sr-only" aria-label="Accuracy across graded answers" min={0} max={100} value={value}/>
    <svg viewBox="0 0 100 100" aria-hidden="true" fill="none" strokeWidth="9">
      <circle cx="50" cy="50" r="43" stroke="var(--line)"/>
      {value>0 && <circle className="score-arc" cx="50" cy="50" r="43" pathLength="100" stroke="currentColor"
        strokeDasharray="100" strokeDashoffset={100-value} strokeLinecap="round" transform="rotate(-90 50 50)"/>}
    </svg>
    <strong aria-hidden="true"><AnimatedCount value={value}/>%</strong>
  </span>
}
