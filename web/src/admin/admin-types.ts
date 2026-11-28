import type { Database } from '../lib/database.types'

type Tables = Database['public']['Tables']
export type Activity = Tables['admin_activity_logs']['Row']
export type Announcement = Tables['platform_announcements']['Row']
export type Settings = Tables['system_settings']['Row']
export type AccountStatus = 'active' | 'suspended'
export type DirectoryAccount = {
  id: string
  display_name: string | null
  email: string | null
  provider: string | null
  role: 'user' | 'admin'
  status: AccountStatus
  created_at: string | null
  last_sign_in_at: string | null
}
export type AccountDetail = DirectoryAccount & {
  reviewers: number
  study_sessions: number
  completed_sessions: number
  activity: Activity[]
}
export type UserPage = { total: number; rows: DirectoryAccount[] }
export type Trend = { date: string; registrations: number; reviewers: number; questions: number; completed_sessions: number }
export type Overview = {
  registered: number; active: number; suspended: number; signed_in: number; new_registrations: number
  reviewers: number; questions: number; completed_sessions: number; trend: Trend[]
}
export type ResourceCounts = {
  database_bytes: number | null
  auth_accounts: number
  profiles: number
  folders: number
  reviewers: number
  reviewer_sections: number
  questions: number
  question_progress: number
  study_sessions: number
  study_answers: number
  announcements: number
  admin_activity: number
}
