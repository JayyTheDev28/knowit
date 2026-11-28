import { useState } from 'react'
import { BrandLogo } from '../components/BrandLogo'
import { Button, LinkButton } from '../components/ui/Button'

export default function LandingPage() {
  const [revealed, setRevealed] = useState(false)
  return <>
    <section className="landing-hero container-width section-space grid items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
      <div>
        <h1 className="hero-heading max-w-xl">A personal space to study <span>what matters.</span></h1>
        <p className="mt-5 max-w-lg text-lg text-muted">Knowit is a personal reviewer being built around your notes, your questions, and the way you like to learn.</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <LinkButton to="/register" size="large">Create your account</LinkButton>
          <a className="btn btn-ghost btn-large" href="#approach">See the approach</a>
        </div>
        <p className="mt-4 text-sm text-muted">No account needed to explore. Study tools are still in development.</p>
      </div>
      <div className="study-preview">
        <BrandLogo size="hero" artworkOnly />
        <figure className="preview-sheet">
          <figcaption className="preview-caption flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-6 py-3 text-sm">
            <span className="font-semibold">Recall practice</span><span>Illustrative example</span>
          </figcaption>
          <div className="px-6 sm:px-8">
            <div className="py-5 sm:py-6">
              <h2 className="text-xl">What causes day and night on Earth?</h2>
              <div id="example-answer" className="answer-space mt-3" aria-live="polite">
                <p aria-hidden={revealed} className={revealed ? 'invisible' : 'text-muted'}>Take a moment to recall the answer before revealing it.</p>
                <p aria-hidden={!revealed} className={revealed ? 'answer-reveal' : 'invisible'}>Earth rotates on its axis. The side facing the Sun experiences day; the side facing away experiences night.</p>
              </div>
              <Button className="mt-3 min-w-36" variant="secondary" aria-expanded={revealed} aria-controls="example-answer" onClick={() => setRevealed(value => !value)}>
                {revealed ? 'Hide answer' : 'Reveal answer'}
              </Button>
            </div>
          </div>
          <p className="border-t border-line px-6 py-3 text-xs text-muted">No study activity is recorded.</p>
        </figure>
      </div>
    </section>

    <section id="approach" className="border-y border-line bg-panel">
      <div className="container-width section-space grid gap-8 md:grid-cols-[1fr_1.6fr] md:gap-14">
        <div><h2 className="text-2xl">From your notes<br className="hidden md:block" /> to your next review.</h2><p className="mt-4 text-muted">The direction for Knowit: one personal library, with more than one way to practice.</p></div>
        <dl className="divide-y divide-line">
          <div className="pb-5"><dt className="font-semibold">Bring your learning together</dt><dd className="mt-2 text-muted">Organize your own questions and explanations by subject. A reviewer will be the starting point for each study session.</dd></div>
          <div className="py-5"><dt className="font-semibold">Practice in a way that fits</dt><dd className="mt-2 text-muted">Flashcards, quizzes, and recall practice are planned, so the same material can support different kinds of review.</dd></div>
          <div className="pt-5"><dt className="font-semibold">Return when you’re ready</dt><dd className="mt-2 text-muted">Review reminders and personal progress are planned to help you decide what comes next, without streak penalties or locked learning.</dd></div>
        </dl>
      </div>
    </section>

    <section className="container-width section-space">
      <div className="landing-next flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div className="max-w-xl"><h2 className="text-2xl">Get a feel for your study space.</h2><p className="mt-3 text-muted">Look around the library, study area, and planner. Saving your own materials comes in a later update.</p></div>
        <LinkButton to="/app/library" size="large" variant="secondary" className="shrink-0">Open your library</LinkButton>
      </div>
    </section>
  </>
}
