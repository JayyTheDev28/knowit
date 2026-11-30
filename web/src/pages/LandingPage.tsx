import { useId, useState } from 'react'
import { BrandLogo } from '../components/BrandLogo'
import { Icon, type IconName } from '../components/Icon'
import { StudySky } from '../components/StudySky'
import { usePointerDepth } from '../components/use-pointer-depth'
import { MotionToggle } from '../components/MotionToggle'
import { Mascot } from '../components/Mascot'
import { Button, LinkButton } from '../components/ui/Button'
import { useAuth } from '../auth/auth-context'

const subjects: { title: string; icon: IconName; heading: string; description: string }[] = [
  { title: 'Collect', icon: 'library', heading: 'Keep a subject together.', description: 'Keep your notes, questions and explanations together in a reviewer. Use folders to organize the subjects you study.' },
  { title: 'Practice', icon: 'layers', heading: 'See what comes back to you.', description: 'Try the sample recall card here. Flashcards, quizzes and practice sessions using your own material are planned.' },
  { title: 'Revisit', icon: 'planner', heading: 'Return when you’re ready.', description: 'The planned study planner will help you choose what to revisit. You can already explore the layout in your workspace.' },
]

function RecallCard() {
  const [revealed, setRevealed] = useState(false)
  const ref = usePointerDepth<HTMLElement>()
  return <div className="recall-perch" data-mascot-host>
    <Mascot variant="tuxedo-thinking" size="medium" mobileSize="small" placement="perch" reaction="hover" tilt={-4} />
    <figure ref={ref} className="preview-sheet" data-revealed={revealed}>
      <figcaption><span><Icon name="layers" /> Recall practice</span><small>Sample card</small></figcaption>
      <div className="recall-body">
        <div className="earth-diagram" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.6"><g transform="rotate(19 50 50)">
          <circle cx="50" cy="50" r="32" fill="var(--earth-fill)"/><path d="M50 18a32 32 0 0 1 0 64q24-31 0-64Z" fill="currentColor" opacity=".36" stroke="none"/>
          <ellipse cx="50" cy="50" rx="16" ry="32"/><path d="M18 50h64M23 33q27 14 54 0M23 67q27-14 54 0M50 10v80" /></g></svg></div>
        <div><p className="subject-label">Earth science</p><h3>What causes day and night on Earth?</h3></div>
      </div>
      <div id="example-answer" className="answer-space" aria-live="polite">
        <p aria-hidden={revealed} className={revealed ? 'invisible' : ''}>Try answering from memory, then turn the card to check.</p>
        <p aria-hidden={!revealed} className={revealed ? 'answer-reveal' : 'invisible'}>Earth rotates on its axis. The side facing the Sun experiences day, and the side facing away experiences night.</p>
      </div>
      <div className="recall-actions"><Button variant="secondary" aria-expanded={revealed} aria-controls="example-answer" onClick={() => setRevealed(!revealed)}><Icon name="flip" />{revealed ? 'Hide answer' : 'Reveal answer'}</Button><small>No activity saved</small></div>
    </figure>
  </div>
}

export default function LandingPage() {
  const { session } = useAuth()
  const [selected, setSelected] = useState(0)
  const id = useId()
  const subject = subjects[selected]
  const ref = usePointerDepth<HTMLElement>()
  return <div className="landing">
    <section className="cover" aria-labelledby="cover-title" ref={ref} data-mascot-host>
      <StudySky /><MotionToggle />
      <div className="cover-content container-width">
        <div className="cover-copy">
          <h1 id="cover-title">Give your notes <span>another life.</span></h1>
          <p>Knowit is a personal study journal for turning the things you’re learning into questions worth coming back to.</p>
          <div className="cover-actions"><LinkButton size="large" to={session ? '/app' : '/register'}>{session ? 'Open study space' : 'Create your account'}</LinkButton><a className="btn btn-secondary btn-large" href="#approach"><Icon name="layers" />Try a recall card</a></div>
        </div>
        <div className="cover-mascot">
          <BrandLogo size="hero" artworkOnly />
        </div>
      </div>
    </section>
    <section id="approach" className="guide container-width">
      <div className="guide-copy"><h2>Inside the study journal</h2>
        <div className="guide-tabs" role="tablist" aria-label="Study approach">
          {subjects.map(({ title, icon }, index) => <button type="button" key={title} role="tab" id={id + index} aria-controls={id + 'panel'} aria-selected={index === selected} tabIndex={index === selected ? 0 : -1} onClick={() => setSelected(index)}
            onKeyDown={event => {
              const next = { ArrowRight: (index + 1) % subjects.length, ArrowLeft: (index + subjects.length - 1) % subjects.length, Home: 0, End: subjects.length - 1 }[event.key]
              if (next === undefined) return
              event.preventDefault()
              setSelected(next)
              document.getElementById(id + next)?.focus()
            }}><Icon name={icon} />{title}</button>)}
        </div>
        <div role="tabpanel" tabIndex={0} id={id + 'panel'} aria-labelledby={id + selected} className="guide-panel"><h3>{subject.heading}</h3><p>{subject.description}</p></div>
        <LinkButton to="/app/library" variant="secondary"><Icon name="book" />Explore the library</LinkButton>
      </div>
      <RecallCard />
    </section>
  </div>
}
