import { useId, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { AccuracyRing } from '../study/AccuracyRing'
import { AmbientStars } from './AmbientStars'
import { Icon } from './Icon'
import { Mascot } from './Mascot'
import { PaperLandscape } from './PaperLandscape'
import { SamplePractice } from './SamplePractice'
import { usePointerDepth } from './use-pointer-depth'
import { Button, LinkButton } from './ui/Button'
import {
  activities, folders, freshRound, needsPractice, sameItem, samples,
  type Activity, type Item, type Response, type Round, type Sample,
} from './journal-samples'

const stages = [
  { name: 'Collect', icon: 'folder', title: 'Give every subject a home.',
    copy: 'Build a reviewer with your own notes, questions and answers. Keep related notebooks in a folder.',
    hint: 'Open a folder, then pick a notebook.' },
  { name: 'Practice', icon: 'layers', title: 'What can you remember?',
    copy: 'Try active recall with a flashcard, take a quiz or match pairs. Check the explanation as you go.',
    hint: 'Switch modes without losing your place.' },
  { name: 'Revisit', icon: 'bookmarks', title: 'Pick up where you left off.',
    copy: 'Look back at your attempts, retry tricky questions or return to the ones you saved.',
    hint: 'Your demo resets when you leave this page.' },
] as const

type Stage = typeof stages[number]['name']
export type DemoHandle = { showFlashcards: () => void }

export function JournalDemo({ ref, signedIn }: { ref: Ref<DemoHandle>; signedIn: boolean }) {
  const id = useId()
  const depth = usePointerDepth<HTMLElement>()
  const panel = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState<Stage>('Collect')
  const [book, setBook] = useState<Sample>(samples[0])
  const [reading, setReading] = useState(false)
  const [activity, setActivity] = useState<Activity>('flashcards')
  const [rounds, setRounds] = useState<Record<string, Round>>({})
  const [history, setHistory] = useState<Response[]>([])
  const [saved, setSaved] = useState<Item[]>([])
  // A one-question retry leaves the original practice sessions intact.
  const [retry, setRetry] = useState<Item | null>(null)
  const current = retry?.book ?? book
  const mode = retry ? 'quiz' : activity
  const key = retry ? 'retry' : current.title + mode
  const round = rounds[key] ?? freshRound
  const selected = stages.findIndex(s => s.name === stage)
  const intro = stages[selected]

  function select(next: Stage) {
    if (next !== 'Practice') setRetry(null)
    setStage(next)
  }
  function show(next: Stage) {
    select(next)
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }))
  }
  function practice() {
    setRetry(null)
    show('Practice')
  }
  useImperativeHandle(ref, () => ({
    showFlashcards() {
      setActivity('flashcards')
      practice()
    },
  }))
  function reset() {
    setBook(samples[0])
    setReading(false)
    setActivity('flashcards')
    setRounds({})
    setHistory([])
    setSaved([])
    show('Collect')
  }
  function bookmark(item: Item) {
    const active = saved.some(other => sameItem(item, other))
    return <button className="demo-save" aria-label={'Bookmark ' + item.book.cards[item.index].prompt}
      aria-pressed={active} title={active ? 'Remove bookmark' : 'Bookmark question'}
      onClick={() => setSaved(active ? saved.filter(other => !sameItem(item, other)) : [{ book: item.book, index: item.index }, ...saved])}>
      <Icon name="bookmarks" />
    </button>
  }
  const reaction = stage === 'Practice' && round.response
  const cat = stage === 'Collect' ? (reading ? 'tabby-reading' : 'tuxedo-laptop')
    : stage === 'Revisit' ? 'tuxedo-winking'
    : reaction ? (needsPractice(reaction) ? 'tuxedo-thinking' : 'tabby-celebrating') : 'tabby-sitting'

  return <section className="journal-demo" id="approach" ref={depth} aria-labelledby={id}>
    <AmbientStars />
    <div className="demo-layout container-width">
      <div className="demo-intro">
        <h2 id={id}>Inside the <em>study journal</em></h2>
        <div role="tablist" className="guide-tabs" aria-label="Study approach" style={{ '--step': selected } as React.CSSProperties}>
          {stages.map(({ name, icon }, i) => <button key={name} role="tab" id={id+i} aria-controls={id+'panel'}
            aria-selected={stage === name} tabIndex={stage === name ? 0 : -1}
            onClick={() => select(name)} onKeyDown={event => {
              const n = stages.length
              const next = { ArrowRight: (i+1)%n, ArrowLeft: (i+n-1)%n, Home: 0, End: n-1 }[event.key]
              if (next === undefined) return
              event.preventDefault()
              select(stages[next].name)
              document.getElementById(id+next)?.focus()
            }}><Icon name={icon} />{name}</button>)}
        </div>
        <div className="guide-panel" key={stage}>
          <h3>{intro.title}</h3><p>{intro.copy}</p>
          <p className="demo-hint"><Icon name="pencil" />{stage === 'Collect' && reading ? 'Open a question or save it for later.' : intro.hint}</p>
        </div>
      </div>
      <div className="recall-perch" data-mascot-host>
        <Mascot key={cat} variant={cat} placement="perch" mobileSize="small" reaction="pointer"
          motion={cat === 'tabby-celebrating' ? 'hop' : 'sway'} />
        <div role="tabpanel" ref={panel} id={id+'panel'} aria-labelledby={id+selected} tabIndex={0} className="preview-sheet">
          <div className="demo-row demo-legend">
            <strong><Icon name="book" />Sample journal</strong>
            <button aria-label="Reset demo" onClick={reset}><Icon name="flip" size={16}/>Reset<span> demo</span></button>
          </div>
          <div key={stage} className="demo-page">
            {stage === 'Collect' && (reading ? <div className="sample-open" data-tone={book.tone}>
              <div className="demo-row"><h3>{book.title}</h3>
                <button onClick={() => { setReading(false); show('Collect') }}><Icon name="folder" />Folders</button>
              </div>
              <p className="sample-note"><strong>Notes</strong> {book.note}</p>
              {book.cards.map((card, index) => <div className="demo-row sample-question" key={index}>
                <details><summary>{card.prompt}</summary><p><strong>{card.answer}.</strong> {card.detail}</p></details>
                {bookmark({ book, index })}
              </div>)}
              <Button onClick={practice}>Practice this reviewer</Button>
            </div> : <>
              <div className="sample-folders">
                {folders.map(({ name, tone }, folder) => <button className="desk-folder" key={name} data-tone={tone}
                  aria-pressed={book.folder === folder} onClick={() => { if (book.folder !== folder) setBook(samples.find(s => s.folder === folder)!) }}>
                  <span className="folder-sheets" />
                  <span className="folder-face"><strong>{name}</strong><small>{samples.filter(s => s.folder === folder).length} reviewers</small>
                    {folder === book.folder && <Icon name="check" />}</span>
                </button>)}
              </div>
              <div className="demo-row sample-caption" aria-live="polite"><strong>{folders[book.folder].name}</strong>Open a reviewer</div>
              <div key={book.folder} className="sample-books">
                {samples.filter(s => s.folder === book.folder).map(sample =>
                  <button key={sample.title} className="book-cover" data-tone={sample.tone}
                    onClick={() => { setBook(sample); setReading(true); show('Collect') }}>
                    <span className="cloth"><small>{sample.cards.length} questions</small><strong>{sample.title}</strong>
                      <PaperLandscape print={sample.tone} /></span>
                  </button>)}
              </div>
            </>)}
            {stage === 'Practice' && <SamplePractice key={key} book={current} activity={mode} round={round}
              retry={!!retry} save={bookmark} changeMode={setActivity} record={answer => setHistory([answer, ...history])}
              update={next => setRounds({ ...rounds, [key]: next })}
              finish={() => {
                if (!retry) setRounds({ ...rounds, [key]: freshRound })
                show('Revisit')
              }} />}
            {stage === 'Revisit' && <SampleResults saved={saved} history={history} save={bookmark} practice={practice}
              review={item => {
                setRetry({ book: item.book, index: item.index })
                setRounds({ ...rounds, retry: { ...freshRound, index: item.index } })
                show('Practice')
              }} />}
          </div>
        </div>
      </div>
      <div className="demo-next">
        {stage === 'Revisit'
          ? <LinkButton to={signedIn ? '/app/reviewers/new' : '/register'}>{signedIn ? 'Create your own reviewer' : 'Sign up to build your own'}</LinkButton>
          : <><Button variant="secondary" onClick={stage === 'Collect' ? practice : () => show('Revisit')}>
            <Icon name={stage === 'Collect' ? 'layers' : 'progress'} />{stage === 'Collect' ? 'Try practice' : 'View results'}
          </Button><small>No account needed.<br/>Resets on refresh.</small></>}
      </div>
    </div>
  </section>
}

function SampleResults({ history, saved, save, practice, review }: {
  history: Response[]; saved: Item[]; save: (item: Item) => React.ReactNode
  practice: () => void; review: (item: Item) => void
}) {
  const [filter, setFilter] = useState<'History' | 'Try again' | 'Saved'>(!history.length && saved.length ? 'Saved' : 'History')
  const graded = history.filter(item => item.correct !== null)
  const correct = graded.filter(item => item.correct).length
  const ratings = history.length - graded.length
  const groups = { History: history, 'Try again': history.filter(needsPractice), Saved: saved }
  const rows = groups[filter]
  return <>
    <div className="demo-score">
      {graded.length > 0 && <AccuracyRing value={Math.round(correct * 100 / graded.length)} />}
      <div><h3>{graded.length ? correct+' of '+graded.length+' correct' : 'Your demo results'}</h3>
        <p>{ratings ? ratings+' self-rated · ' : ''}Only quiz answers and matches count toward accuracy.</p>
      </div>
    </div>
    <div className="demo-filters">
      {(['History', 'Try again', 'Saved'] as const).map(name => <button key={name} aria-pressed={filter === name}
        onClick={() => setFilter(name)}>{name} <strong>{groups[name].length}</strong></button>)}
    </div>
    <div key={filter} className="demo-results">
      {rows.length === 0 && <p>{filter === 'History' ? 'Try a question to start your history.' :
        filter === 'Saved' ? 'Bookmark a question to keep it here during the demo.' : 'Missed answers and cards marked “Again” appear here.'}</p>}
      {rows.map((item: Item | Response, i) => {
        const card = item.book.cards[item.index]
        const result = 'activity' in item ? item : null
        return <div className="demo-row sample-question" key={item.book.title+item.index+i}>
          <div><small>{item.book.title}{result && ' · '+activities.find(a => a.key === result.activity)?.name}</small>
            <p>{card.prompt}</p>
            {result && <strong data-correct={result.correct}>{result.correct === null ? result.choice :
              result.correct ? 'Correct · '+card.answer : 'Missed · You chose '+result.choice}</strong>}
          </div>
          <button onClick={() => review(item)}>{result ? 'Retry' : 'Review'}</button>
          {save(item)}
        </div>
      })}
    </div>
    <Button variant="secondary" onClick={practice}>Back to practice</Button>
  </>
}
