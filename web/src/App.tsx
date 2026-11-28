import { Route, Routes } from 'react-router'
import { RouteEffects } from './components/RouteEffects'
import AppLayout from './layouts/AppLayout'
import PublicLayout from './layouts/PublicLayout'
import StudyLayout from './layouts/StudyLayout'
import AuthPage from './pages/AuthPage'
import CreateReviewerPage from './pages/CreateReviewerPage'
import DashboardPage from './pages/DashboardPage'
import FeatureShellPage from './pages/FeatureShellPage'
import LandingPage from './pages/LandingPage'
import LibraryPage from './pages/LibraryPage'
import NotFoundPage from './pages/NotFoundPage'
import SettingsPage from './pages/SettingsPage'
import StudyPage from './pages/StudyPage'
import StudySessionPage from './pages/StudySessionPage'

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="reviewers/new" element={<CreateReviewerPage />} />
          <Route path="study" element={<StudyPage />} />
          <Route path="planner" element={<FeatureShellPage feature="planner" />} />
          <Route path="bookmarks" element={<FeatureShellPage feature="bookmarks" />} />
          <Route path="progress" element={<FeatureShellPage feature="progress" />} />
          <Route path="achievements" element={<FeatureShellPage feature="achievements" />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<StudyLayout />}>
          <Route path="/app/study/session" element={<StudySessionPage />} />
        </Route>
      </Routes>
      <RouteEffects />
    </>
  )
}
