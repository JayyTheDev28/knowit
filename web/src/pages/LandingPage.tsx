import { useRef } from 'react'
import { ReadingPerch, Storybook } from '../components/Storybook'
import { Icon } from '../components/Icon'
import { StudySky } from '../components/StudySky'
import { usePointerDepth } from '../components/use-pointer-depth'
import { MotionToggle } from '../components/MotionToggle'
import { JournalDemo, type DemoHandle } from '../components/JournalDemo'
import { LinkButton } from '../components/ui/Button'
import { useAuth } from '../auth/auth-context'

export default function LandingPage() {
  const { session } = useAuth()
  const demo = useRef<DemoHandle>(null)
  const ref = usePointerDepth<HTMLElement>()
  return <div className="landing">
    <section className="cover" aria-labelledby="cover-title" ref={ref} data-mascot-host>
      <StudySky /><MotionToggle />
      <div className="cover-content container-width">
        <div className="cover-copy">
          <h1 id="cover-title">Give your notes <span>another life.</span></h1>
          <p>Make flashcards and quizzes from your notes, then practice at your own pace.</p>
          <div className="cover-actions"><LinkButton size="large" to={session ? '/app' : '/register'}>{session ? 'Open study space' : 'Get started'}</LinkButton><a className="btn btn-secondary btn-large" href="#approach" onClick={() => demo.current?.showFlashcards()}><Icon name="layers" />Try a flashcard</a></div>
        </div>
        <Storybook/>
        <ReadingPerch/>
      </div>
      <svg className="valley-edge" aria-hidden="true" viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d="M0 25Q164 8 331 44T752 50Q1112-8 1440 35V80H0Z"/>
      </svg>
    </section>
    <JournalDemo ref={demo} signedIn={!!session} />
  </div>
}
