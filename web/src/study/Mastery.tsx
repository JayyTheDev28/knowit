import { Link } from 'react-router'
import { dueCount, stages, stageName, type Card } from './learning'
import type { Attempt } from './session'

export function MasteryBar({cards,legend=false}:{cards:Card[];legend?:boolean}){
  const parts=stages.map(stage=>({stage,n:cards.filter(c=>c.mastery===stage).length}))
  if(!cards.length)return null
  const label=parts.map(p=>p.n+' '+p.stage).join(', ')
  return <span className="mastery">
    <span className="mastery-track" role="img" aria-label={label} title={label}>
      {parts.map(({stage,n})=>n>0 && <span key={stage} data-stage={stage} style={{flexGrow:n}}/>)}
    </span>
    {legend && <span className="mastery-key">{parts.map(({stage,n})=>
      <span key={stage} data-stage={stage}>{stageName(stage)} <b>{n}</b></span>)}</span>}
  </span>
}

export function ReviewLink({cards}:{cards?:Card[]}){
  if(!cards?.length)return null
  const due=dueCount(cards)
  return <Link className="review-link" to={'/app/review?reviewer='+cards[0].reviewer_id}>
    <MasteryBar cards={cards}/><span>{due?due+' due':'Smart Learn'}</span>
  </Link>
}

export function Stage({stage}:{stage:string}){
  return <span className="learning-stage" data-stage={stage}>{stageName(stage)}</span>
}

export function ReviewFeedback({review}:{review:NonNullable<Attempt['review']>}){
  return <div className="review-feedback">
    {review.before!==review.after && <><span>{stageName(review.before)}</span><span>to</span></>}
    <Stage stage={review.after}/>
    <span>{review.hint && 'Hint used · '}Next review {new Date(review.due).toLocaleDateString()}</span>
  </div>
}
