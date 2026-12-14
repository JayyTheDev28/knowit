import { TutorialSurface } from '../tutorials/TutorialSurface'
import { Link, Outlet } from 'react-router'

export default function StudyLayout() {
  return <div className="focus-layout min-h-dvh">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="border-b border-line bg-panel"><div className="container-width flex min-h-18 items-center py-3">
      <Link to="/app/study" className="text-link inline-flex min-h-11 items-center">Back to study</Link>
    </div></header>
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-5 py-10 sm:px-10"><TutorialSurface /><Outlet /></main>
  </div>
}
