import { TutorialProvider } from './tutorials/TutorialProvider'
import { HelpPage } from './tutorials/HelpPage'
import { Route, Routes } from 'react-router'
import { RouteEffects } from './components/RouteEffects'
import { ClickFeedback } from './components/ClickFeedback'
import AppLayout from './layouts/AppLayout'
import PublicLayout from './layouts/PublicLayout'
import StudyLayout from './layouts/StudyLayout'
import AuthPage from './pages/AuthPage'
import CreateReviewerPage from './pages/CreateReviewerPage'
import BookmarksPage from './pages/BookmarksPage'
import DashboardPage from './pages/DashboardPage'
import FeatureShellPage from './pages/FeatureShellPage'
import LandingPage from './pages/LandingPage'
import LibraryPage from './pages/LibraryPage'
import NotFoundPage from './pages/NotFoundPage'
import SettingsPage from './pages/SettingsPage'
import ProgressPage from './insights/ProgressPage'
import AchievementsPage from './insights/AchievementsPage'
import ReviewPage from './pages/ReviewPage'
import StudyPage from './pages/StudyPage'
import StudySessionPage from './pages/StudySessionPage'
import { GuestOnly, RequireAccount } from './auth/AuthGuards'
import AuthCallbackPage from './pages/AuthCallbackPage'
import { EmailLinkPage, ResetPasswordPage } from './pages/PasswordPages'
import { MfaPage, SuspendedPage } from './pages/AdminAuthPage'
import { AdminLayout } from './admin/AdminLayout'
import { AdminOverviewPage } from './admin/AdminOverviewPage'
import { AdminUsersPage, AdminUserDetailPage } from './admin/AdminUsersPage'
import { AdminAnnouncementsPage } from './admin/AdminAnnouncementsPage'
import { AdminResourcesPage } from './admin/AdminResourcesPage'
import { AdminActivityPage } from './admin/AdminActivityPage'
import { AdminSettingsPage } from './admin/AdminSettingsPage'

export default function App() {
  return (
    <>
      <TutorialProvider><Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route element={<GuestOnly />}>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/forgot-password" element={<EmailLinkPage />} />
            <Route path="/auth/confirm" element={<EmailLinkPage confirmation />} />
          </Route>
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/suspended" element={<SuspendedPage />} />
          <Route element={<RequireAccount mfa />}>
            <Route path="/auth/mfa" element={<MfaPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<RequireAccount admin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage key="overview" />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="users/:userId" element={<AdminUserDetailPage />} />
            <Route path="analytics" element={<AdminOverviewPage key="analytics" analytics />} />
            <Route path="announcements" element={<AdminAnnouncementsPage />} />
            <Route path="resources" element={<AdminResourcesPage />} />
            <Route path="activity" element={<AdminActivityPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
        <Route element={<RequireAccount />}>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="reviewers/new" element={<CreateReviewerPage />} />
          <Route path="reviewers/:id" element={<CreateReviewerPage />} />
          <Route path="review" element={<ReviewPage />} />
          <Route path="study" element={<StudyPage />} />
          <Route path="planner" element={<FeatureShellPage feature="planner" />} />
          <Route path="bookmarks" element={<BookmarksPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="achievements" element={<AchievementsPage />} />
          <Route path="help" element={<HelpPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<StudyLayout />}>
          <Route path="/app/study/session" element={<StudySessionPage />} />
        </Route>
        </Route>
      </Routes></TutorialProvider>
      <RouteEffects />
      <ClickFeedback />
    </>
  )
}
