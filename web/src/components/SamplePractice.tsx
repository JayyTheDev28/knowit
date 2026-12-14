import { useRef, useState } from 'react'
import { ModeArt } from '../study/ModeArt'
import { shuffled } from '../study/session'
import { Icon } from './Icon'
import { Button } from './ui/Button'
import { activities, freshRound, type Activity, type Item, type Response, type Round, type Sample } from './journal-samples'

export function SamplePractice({ book, activity, retry, round, save, changeMode, update, record, finish }: {
  book: Sample; activity: Activity; retry: boolean; round: Round
  save: (item: Item) => React.ReactNode; changeMode: (activity: Activity) => void
  update: (round: Round) => void; record: (response: Response) => void; finish: () => void
}) {
  const [order] = useState(() => {
    const choices = shuffled(book.cards.map((_, i) => i))
    return activity === 'matching' && choices.every((n, i) => n === i) ? choices.reverse() : choices
  })
  const question = useRef<HTMLDivElement>(null)
  const onward = useRef<HTMLButtonElement>(null)
  const { flipped = false, index, term, solved, response } = round
  const matching = activity === 'matching'
  const card = book.cards[index]
  const total = retry ? 1 : book.cards.length
  const done = matching ? solved.length : (retry ? 0 : index) + Number(!!response)
  const complete = done === total
  function answer(choice: string, correct: boolean | null) {
    const result = { book, index, activity, choice, correct }
    record(result)
    update({ ...round, response: result, term: undefined,
      solved: matching && correct ? [...solved, index] : solved })
    requestAnimationFrame(() => {
      const target = onward.current ?? question.current
      target?.focus({ preventScroll: true })
      if (target?.matches(':focus-visible')) target.scrollIntoView({ block: 'nearest' })
    })
  }
  function next() {
    if (complete) return finish()
    update({ ...freshRound, index: index + 1 })
    question.current?.focus({ preventScroll: true })
  }
  return <>
    {!retry && <div className="demo-modes" aria-label="Practice mode" role="group">
      {activities.map(({ key, name }) => <button key={key} aria-pressed={activity === key}
        onClick={() => changeMode(key)}><ModeArt mode={key} />{name}</button>)}
    </div>}
    <div className="demo-row sample-progress" ref={question} tabIndex={-1}>
      <strong>{book.title}</strong><span>{retry ? 'Retry' : done+' / '+total+' done'}</span>
      {save({ book, index })}
    </div>
    <progress value={done} max={total} aria-label="Practice progress"/>
    <div key={matching ? 'pairs' : index} className="sample-task">
      {activity === 'flashcards' && <>
        <div className="study-card" data-flipped={flipped}>
          <div className="study-card-inner" aria-live="polite">
            <div className="study-card-face" aria-hidden={flipped}>
              <small>Question {index+1}</small><h3>{card.prompt}</h3>
            </div>
            <div className="study-card-face" data-side="answer" aria-hidden={!flipped} id="example-answer">
              <h3>{card.answer}</h3><p aria-hidden={!flipped}>{card.detail}</p>
            </div>
          </div>
        </div>
        <div className="demo-actions">
          <Button variant="secondary" aria-expanded={flipped} aria-controls="example-answer"
            onClick={() => update({ ...round, flipped: !flipped })}><Icon name="flip" />{flipped ? 'Question' : 'Flip card'}</Button>
          {flipped && !response && <>
            <Button variant="secondary" onClick={() => answer('Again', null)}>Again</Button>
            <Button onClick={() => answer('Got it', null)}>Got it</Button>
          </>}
          {!flipped && !response && <small>Recall the answer, then flip.</small>}
        </div>
      </>}
      {activity === 'quiz' && <>
        <h3>{card.prompt}</h3>
        <div className="sample-choices">
          {order.map(i => {
            const option = book.cards[i].answer
            const selected = response?.choice === option
            return <button key={i} aria-disabled={!!response} aria-pressed={selected}
              data-correct={response && (i === index || selected) ? i === index : undefined}
              onClick={() => { if (!response) answer(option, index === i) }}>
              {response && (selected || i === index) && <Icon name={i === index ? 'check' : 'cross'} size={16} />}{option}
            </button>
          })}
        </div>
      </>}
      {matching && <>
        <p>Pick a term, then its meaning.</p>
        <div className="sample-pairs">
          <div>{book.cards.map((item, i) => <button key={i} aria-pressed={term === i}
            aria-disabled={solved.includes(i)} data-correct={solved.includes(i) || undefined}
            onClick={() => { if (!solved.includes(i)) update({ ...round, term: i, index: i, response: undefined }) }}>
            {solved.includes(i) && <Icon name="check" size={15}/>}{item.answer}
          </button>)}</div>
          <div>{order.map(i => <button key={i} disabled={term === undefined || solved.includes(i)}
            data-correct={solved.includes(i) ? true : response?.choice === book.cards[i].clue ? false : undefined}
            onClick={() => answer(book.cards[i].clue, index === i)}>{book.cards[i].clue}</button>)}</div>
        </div>
      </>}
      <div role="status" className="demo-feedback">
        {response && <p data-correct={response.correct} className={response.correct === false ? 'study-answer-incorrect' : 'study-answer-correct'}>
          {response.correct === null ? (response.choice === 'Again' ? 'Marked for another try.' : 'Marked as remembered.') :
            <><strong>{response.correct ? 'Correct!' : 'Not quite.'} {card.answer}{matching ? ' · '+card.clue : ''}.</strong> {card.detail}</>}
        </p>}
      </div>
      {response && (!matching || complete) && <Button ref={onward} onClick={next}>{complete ? 'View results' : 'Next question'}</Button>}
      {retry && !response && <Button variant="ghost" onClick={finish}>Back to results</Button>}
    </div>
  </>
}
