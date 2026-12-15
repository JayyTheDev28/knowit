# Knowit product and development plan

Source: [Knowit_Development_Plan.pdf](Knowit_Development_Plan.pdf), all 12 pages. Planning baseline: November 2026. The original PDFs are preserved as historical references. Phase 2.2 updates the active hosting decisions in this Markdown plan to Cloudflare Pages. See [progress](progress.md) for actual status and [design guidelines](design-guidelines.md) for the visual and interaction restrictions.

## Phase 8 learning analytics and achievements

Progress uses saved responses, completed sessions and current Smart Learning stages. Compare subjects, reviewers and sections, inspect daily or weekly history, and revisit missed questions. A private collection recognizes study, consistency and exploration milestones. The dashboard links to both destinations. [Definitions and authorization](database.md#phase-8-learning-analytics-and-achievements) · [Visual review](phase-8/README.md)

## Phase 7 smart learning

Daily review at `/app/review` recommends one active reviewer at a time. Learners can change the focus, notebook, section and session length. Smart Learn uses the existing mixed question interactions, saved session snapshots and optional cat guides. The desk, folders, covers, editor and results share the same personal schedule. [Scheduling and rollout](database.md#phase-7-smart-learning)

Keep comprehensive analytics, achievements, streaks and historical reporting in Phase 8.

## Phase 6 interactive study modes

Use the ten editor formats in owner-only, resumable sessions. Offer flashcards, quiz, matching, active recall, mixed quick review, exam simulation and retry from session results. Grade answers deterministically, keep self-ratings separate, and show compatibility before starting. Study controls expose stable identifiers for Phase 6.1. Adaptive scheduling and spaced repetition belong to Phase 7.

## Phase 5 personal library and reviewer editor

Authenticated users organize reviewers into folders and edit ordered sections and questions. The existing bookmark flag supports a personal question bookmark index. The dashboard shows saved reviewer totals, folders and recent edits. Study sessions, scheduling, imports and AI remain later work.

## Phase 4.2 visual approval

Redesign the public journal, account forms, student workspace and administrator console. Keep the original mascot, functional account flows, database authorization and deployment configuration. Provide a working sample recall card and honest previews until reviewer persistence and study sessions ship. Compare screenshots in both themes at phone, tablet and desktop widths, measure motion in Chromium, and stop for visual approval before Phase 5. [Design standards](design-guidelines.md)

## Phase 4 authentication boundary

Add email and Google sign-in, signup confirmation and password recovery, persistent sessions, protected workspaces, profile editing, and TOTP MFA for privileged administrators. Phase 4 adds only a minimal administrator entry. Phase 4.1 owns the full admin interface. Hosted rollout and write tests require separate approvals. [Authentication guide](authentication.md)

## Phase 4.1 administration boundary

Build the dedicated admin workspace for aggregate metrics, account search and status changes, announcements, database and provider monitoring, activity logs, and enforced maintenance. Privileged reads and writes require an active administrator with MFA. Private study data remains owner-only, and future feature flags and AI resource controls will be wired as their features ship. [Admin guide](admin.md)

## Phase 3.1 administrative database boundary

Add database authorization for `user` and `admin`, account suspension and restoration, administrative activity logs, system settings, and platform announcements. Preserve the original user-owned schema and its privacy guarantees. Admin promotion is manual through trusted SQL. Remote migrations and authentication require approval. [Admin design and rollout](admin.md)

## Phase 3 implementation boundary

The eight-table database foundation uses versioned migrations, ownership constraints, and row-level security. The database provisions one profile per Auth account and backfills missing profiles with safe defaults. The corrective migration passed local and hosted signup checks. Web and future mobile clients share this database behavior. [Database guide](database.md)

## Phase 2.2 deployment preparation (completed)

Prepare the existing static React SPA for Cloudflare Pages Free and document the GitHub deployment, environment settings, and hosted verification. Preserve the design, routes, interactions, and original mascot assets. Phase 2.2 stops at preparation. Deployment is manual. Supabase remains the future backend and PostgreSQL provider. See the [deployment guide](deployment.md).

## Phase 2.1 implementation boundary (completed)

Phase 2.1 refined the existing UI, integrated the original Knowit two-cat logo, and added accessible, reusable motion. Future study motion is a style foundation only. Authentication, database work, actual study functionality, AI, and mobile remain deferred.

## Phase 2 implementation boundary (completed)

Phase 2 established the **UI/UX Foundation and Application Layout**. It covered semantic design tokens, light/dark/system themes without refresh flashing, accessible focus/contrast and reduced motion, public/application/focused-study layouts, responsive navigation, foundational UI components, a functional landing page, and minimal route shells. Verified results are in [progress.md](progress.md).

Authentication, database tables, reviewer persistence, complete dashboard/study features, AI, and mobile development remain outside this phase. Application routes are explicitly unguarded previews, not authenticated areas yet. No new dependencies, deployment, commits, or pushes are required. The source roadmap's broader "System foundation" phase also includes authentication and database work; those requirements remain deferred, not removed.

## Phase 1 implementation boundary (completed)

The initial task authorized **Phase 1: Project Initialization only**: inspect the existing setup and dependencies; configure Tailwind through Vite; remove starter content; establish source directories; prepare React Router; show a temporary home page; prepare optional Supabase client configuration and `.env.example`; configure ignore rules; document local development and progress; run TypeScript, lint, and production build checks and resolve introduced errors.

Do not implement authentication, database tables, a full dashboard, reviewer features, or mobile. Do not add unnecessary dependencies, frameworks, or automatic commits/pushes. The PDF's broader setup/first-milestone goals also mention external services, deployment, and authentication; these remain deferred under the current task. All roadmap requirements below are retained.

## Product scope and experience (PDF page 1)

**Knowit - Know more. Remember better.** A private, interactive reviewer for web and Android. Create study materials once, practice in different formats, and retain knowledge through personalized review.

| Area | Requirement |
| --- | --- |
| Product | Personal reviewer and study companion |
| Platforms | Responsive website and Android APK |
| Approach | Web first; mobile second; one shared backend |
| Business model | Free to use; PHP 0/month target within provider quotas |
| Scope | Individual study only; no literal game, multiplayer, live quizzes, rankings, social discovery, groups, or virtual currency |

## Technology and architecture (PDF page 2)

Keep the architecture small. Use one language across the application and introduce libraries only when a specific feature requires them.

| Technology | Responsibility |
| --- | --- |
| React + Vite | Web interface and development/build tooling |
| TypeScript | Shared language, types, and business logic |
| Tailwind CSS | Responsive web styling |
| Supabase | PostgreSQL, authentication, storage, database API, server-side Edge Functions |
| React Native + Expo | Android app, introduced later |
| GitHub | One source repository and version control |
| Cloudflare Pages Free | Static frontend hosting and GitHub-based previews |
| Gemini API | Optional AI generation, introduced later |

```text
GitHub repository
  web/       React + Vite -> Cloudflare Pages static site
  mobile/    React Native + Expo -> Android APK (later)
  shared/    TypeScript types, scoring, scheduling
                    |
                    v
          Supabase Auth + database API
          PostgreSQL + Row Level Security
          Edge Functions -> optional Gemini API
```

Both clients connect to the same Supabase project. A reviewer created on the website becomes available to the same authenticated user on mobile. Supabase remains the source of truth. No separate Express or Laravel server, Prisma ORM, microservices, or complex monorepo tooling is required.

Use built-in capabilities first: React Context and hooks for state; Supabase SDK for queries; native forms and runtime validation; CSS transitions and SVG charts; React Native StyleSheet and Animated API. Add React Router for navigation, `ts-fsrs` for spaced repetition, PDF.js and Mammoth.js for document extraction, and Expo SQLite for offline study only when needed.

## Design standards (PDF page 3)

Fun through functionality, not decoration. The interface must be compact, content-focused, responsive, and recognizably designed for studying. Use clean sans-serif type, neutral surfaces, limited color accents, subtle borders, clear hierarchy, and consistent light/dark themes.

Proposed palette: primary purple `#6C5CE7`, success green `#22C55E`, accent amber `#F59E0B`, light surface `#F5F6FA`, dark surface `#171923`.

Mandatory restrictions:

- Buttons and labels: no arrows on every button, little dots between words, overused eyebrow labels, or pills above headlines.
- Typography and copy: no Instrument Serif, isolated italic words in headlines, overused "quiet" or "real," artificial two-word marketing sentences, or generic AI copy.
- Surfaces and effects: no cream backgrounds, blurry hero glows, dithering, colored left borders, pulsing green dots, unnecessary gradients, or glassmorphism.
- Layout: no everything-in-a-card layouts, three icon cards in a row, numbered UI sections, repetitive bento grids, or excessive nested cards.
- Motion and data: no fade-in-on-scroll sections, sparkle icons, or fabricated statistics. Use actual data and purposeful feedback.
- Also avoid excessive rounding, whitespace, oversized type, shadows, decorative icons, emojis, and badges.
- Use accessible contrast, visible focus indicators, keyboard navigation, and reduced-motion options.

These constraints override earlier illustrative dashboard and card-heavy mockups. Maintain them in [design-guidelines.md](design-guidelines.md), which also preserves all 58 rules from the separate design PDF.

## Personal library and accounts (PDF page 4)

Support registration, login, email verification, password recovery, session management, profile and preferences, account deletion, and personal data export. All materials are private by default.

The dashboard prioritizes due reviews, recently studied materials, resume study, upcoming examinations, and useful learning progress. Show real data or a helpful empty state, never invented statistics.

Illustrative library structure:

```text
My Library
  Networking
    Module 1 - Networking Basics
    Module 2 - Network Devices
    Final Examination
  Database Management
    SQL Fundamentals
    Normalization
  Favorites / Bookmarks / Archived Reviewers
```

| Area | Requirements |
| --- | --- |
| Organization | Folders, reviewers, sections, tags, search, sorting |
| Management | Create, edit, delete, duplicate, merge, archive reviewers |
| Access | Favorites, question bookmarks, recent reviewers |
| Portability | Import and export personal study materials |
| Editor | Autosave drafts, bulk editing, reorder questions, preview, hints, explanations, alternative answers, images |

Manual entry is essential. Also support pasted notes, structured CSV/TXT import, text extraction from PDFs and DOCX, and optional AI generation. Users must be able to edit and verify generated content before saving. A single reviewer supports several modes where its question data is suitable; avoid duplicating material for each activity.

## Interactive study modes (PDF page 5)

| Mode | Requirements |
| --- | --- |
| Flashcards | Recall before revealing; flip, swipe, shuffle, bookmark, keyboard shortcuts, Again/Hard/Good/Easy ratings |
| Quiz | Immediate feedback, hints, explanations, randomized choices, configurable question count |
| Matching | Pair terms and definitions with clear visual feedback and retry opportunities |
| Active recall | Type answers without choices; normalize case and allow configured alternate answers or self-assessment |
| Smart Learn | Mix suitable question formats; prioritize due, unfamiliar, and frequently missed concepts |
| Quick Review | Sessions of 5, 10, 20, or a custom number of questions across selected reviewers |
| Exam simulation | Select reviewers, types, count, optional timer, passing score, randomization; feedback after submission, retakes, breakdown |
| Mistake review | Collect missed questions, explain answers, offer focused retry sessions |

| Question priority | Formats |
| --- | --- |
| Essential | Multiple choice, identification, true/false, flashcard, fill in the blanks |
| Secondary | Matching, multiple select, enumeration |
| Advanced | Sequencing, image identification |

Text-to-speech for audio review is an optional accessibility feature. Timers are optional. No study activity may penalize breaks or restrict access to learning.

## Personalized learning (PDF page 6)

Track each question independently. Phase 7 uses a deterministic SM-2 adaptation in PostgreSQL. Reconsider FSRS only if future evaluation justifies a change.

| Proposed mastery label | Meaning |
| --- | --- |
| New | Not yet studied |
| Learning | Currently acquiring the concept |
| Familiar | Recalled with some difficulty |
| Proficient | Consistently recalled |
| Mastered | Evidence of strong retention |

These are proposed display labels, not scientifically precise retention percentages. A mastered question can return to practice when needed.

Track answer attempts, correctness, confidence ratings, last and next review dates, review interval, and optionally response duration. Maintain one progress record per user and question. Select due and weak questions using those records.

| Signal | Recommendation |
| --- | --- |
| Frequent mistakes | Practice weak questions |
| Upcoming exam | Review selected subjects |
| Recently studied | Reinforce concepts |
| Due questions | Start spaced repetition session |
| Limited time | Quick Review |
| Exam preparation | Exam simulation |

The personal study planner lets users set an exam date, select reviewers, choose available days and preferred daily study duration, then generate a flexible schedule balancing new questions, repeated reviews, and rest days. Support adjustable goals, preparation progress, optional reminders, and rescheduling. An initial plan may divide new questions across days, but must not confuse that estimate with total review workload.

## AI, imports, and learning experience (PDF page 7)

Extract text locally where possible, select question count/formats, send relevant text to an authenticated Supabase Edge Function, generate structured content using Gemini, validate output, preview/edit, then save.

| Area | Requirements |
| --- | --- |
| Generation | Questions, flashcards, distractors, explanations, hints |
| Transformations | Summarize notes; convert suitable questions to other formats |
| Safeguards | Validate structured responses, limit requests, keep credentials server-side, require user review |
| Quota handling | Manual creation and study remain functional if AI is unavailable |

Inform users before sending notes to an external AI service; avoid sending sensitive personal information. Scanned PDFs may require later OCR support; initial PDF import handles extractable text.

Use purposeful card flips, matching feedback, optional sounds, subtle completion celebrations, personal bests, achievements, custom themes, and focus mode. No mandatory streaks, lives, locked learning, or virtual currency.

Example personal milestones: first completed session, perfect recall, mastering 100 questions, improving a previous result, creating five reviewers, completing an exam simulation. These are examples, not actual user statistics.

Analytics include actual accuracy, mastery distribution, subject progress, missed questions, session/examination history, personal bests, optional study duration, activity calendar, and weekly recap. Avoid artificial metrics; provide clear definitions and empty states.

## Navigation and conceptual data model (PDF page 8)

Website sidebar: Home, My Library, Study, Planner, Bookmarks, Progress, Achievements, Settings. Include a Create Reviewer action and centered content.

Android bottom navigation: Home, Library, Study, Profile. Planner, bookmarks, progress, achievements, and settings have dedicated screens. Study activities use full screen.

| Initial table | Purpose |
| --- | --- |
| profiles | Account display information and preferences, linked to Supabase Auth |
| folders | User-owned subject organization |
| reviewers | User-owned question collections, optional folder |
| reviewer_sections | Optional topic/chapter grouping |
| questions | Prompt, format, answer, explanations, hints, optional JSONB properties |
| question_progress | User/question pair, mastery, review state, schedule |
| study_sessions | User, mode, timestamps, session summary |
| study_answers | Session, question, submitted answer, correctness, optional rating |

Phase 8 stores the catalog and earned milestones in the private schema. Later tables include `exams`, `study_plans` and `study_plan_tasks`. Favorites/bookmarks may initially be flags on owned records. Question options and alternative answers can use validated JSONB fields.

Relationships: Auth user to profile; profile to folders, reviewers, sessions; reviewer to sections/questions; session to answers; question to answers/progress. Phase 3 implements these relationships with owner-scoped foreign keys, unique user/question progress, and cascading or explicitly managed deletion. [Database guide](database.md)

## Security and repository (PDF page 9)

| Area | Requirements |
| --- | --- |
| Access control | Supabase Auth and RLS for every user-owned table, including child records and storage objects; test cross-account isolation |
| Keys | Use public/publishable Supabase keys in clients; never expose service-role or Gemini secrets |
| Validation | Runtime validation, database constraints, authenticated server-side operations, AI request limits |
| Privacy | Private materials, secure export/deletion, minimal collection, HTTPS, protected backups |
| Synchronization | Persist sessions/progress with duplicate prevention; handle offline conflicts when mobile offline mode is added |

### Platform administration

After authentication, build an admin dashboard, user management with suspension and restoration, and aggregate platform analytics. Provide announcement publishing, maintenance mode, feature controls, administrative activity logs, and system settings. Keep personal reviewers, answers, and progress private under the same ownership rules for users and admins. Add AI usage monitoring and per-user AI limits alongside AI development. [Admin routes and permissions](admin.md)

Planned repository layout (future entries do not imply implementation):

```text
knowit/
  web/
    public/
    src/
      assets/      components/    layouts/
      pages/       context/       hooks/
      services/    utils/         types/
      lib/supabase.ts
      App.tsx      main.tsx
    .env.example   package.json   vite.config.ts
  mobile/          # created during mobile phase
  shared/          # types and reusable utilities
  supabase/
    migrations/    functions/     seed.sql
  docs/
    plan.md        database.md    progress.md
    design-guidelines.md         deployment.md    admin.md
  .gitignore
  README.md
```

Use one GitHub repository. Add shared package configuration only when mobile reuse requires it. Keep credentials and database dumps out of Git. Organize feature code by responsibility without unnecessary abstraction layers.

## Development roadmap (PDF page 10)

The table retains the source roadmap’s numbering and includes the planned Phase 6.1 addition. The implementation phases are tracked above, including the Supabase foundation in Phase 3 and the personal library in Phase 5.

| Phase | Deliverables |
| --- | --- |
| 1. Project setup | Verify tools, initialize React, Vite, TypeScript and Tailwind, and prepare GitHub and Supabase configuration |
| 2. System foundation | Brand/design rules, layouts, navigation, migrations, RLS, authentication, preferences |
| 2.2. Deployment preparation | Prepare the static frontend for Cloudflare Pages and document the manual first deployment |
| 3. Personal library | Folder/reviewer CRUD, editor, essential question types, search, sorting, bookmarks, favorites, archive, duplicate |
| 4. Interactive learning | Flashcards, quizzes, matching, recall, quick review, exam simulation, results, mistakes |
| 5. Smart learning | Answer history, mastery, spaced repetition, adaptive selection, recommendations |
| 6. Learning experience | Purposeful animations, optional sounds, achievements, personal bests, analytics, dark mode, focus mode |
| 6.1. User Onboarding and Interactive Tutorials | Optional first-use guidance, action-based walkthroughs, saved tutorial progress, and Help & Tutorials |
| 7. AI and imports | TXT/CSV, PDF/DOCX extraction, secure AI functions, validation, preview, quota handling |
| 8. Study planner | Exam calendar, associated reviewers, flexible schedules, progress, optional reminders |
| 9. Mobile application | Expo setup, authentication, library/study modes, shared logic, offline storage, synchronization, Android APK |
| 10. Production | Functionality/security/performance tests, backups, quota monitoring, web deployment, APK distribution |

Release milestones: v0.1 infrastructure and authentication; v0.2 library/editor; v0.3 interactive study modes (MVP); v0.4 smart learning; v0.5 analytics/experience; v0.6 AI/imports; v0.7 planner; v0.8 Android; v0.9 offline/sync; v1.0 stable release.

The MVP must be usable without AI, offline mode, or mobile. Release in small increments and verify each feature before adding dependencies. Completing the current initialization task does not complete v0.1.

### Phase 6.1 — User Onboarding and Interactive Tutorials

The local implementation and guide registration procedure are documented in [Help & Tutorials](tutorials.md). The introductory sequence can be followed in separate visits.

On the first visit to the workspace, offer one useful starting point: creating a reviewer. Let the user start the guide, go straight to their library, or return later. Introduce other walkthroughs when the user first opens the corresponding feature.

- **Guided reviewer creation.** Highlight Create reviewer, let the user name their own reviewer and add a question and answer, then show where to preview it. Advance each step when the user performs the action. Wait for save confirmation before marking the guide complete.
- **Study-mode tutorials.** Give each available mode a short first-use walkthrough. For example, in flashcards, invite the user to recall an answer, reveal it, and choose a rating. Offer the guide at the point of use and let the user continue directly into focused study.
- **Progress and controls.** Offer Skip and Resume later throughout. Persist completion and the last unfinished step per account across sessions. A skipped guide stays available on demand. Provide a **Help & Tutorials** section where users can find guides by feature, resume an unfinished guide, or replay a completed one.
- **Future phases.** Each phase that introduces user-facing functionality must include a contextual walkthrough for its first meaningful action and a corresponding Help & Tutorials entry. Verify the guide alongside the feature, including skipping, resuming and replaying it.

Use the approved cat guides, spotlights and contextual tooltips according to the [tutorial design guidelines](design-guidelines.md#tutorial-guides-and-spotlights).

## Initial setup from the source (PDF page 11)

Start on Windows using the existing editor. Mobile dependencies wait until the web app is stable. The following are the PDF's proposed setup instructions, not a record of commands executed here. Do not recreate the existing project; follow the root README for current local setup.

```powershell
node -v
npm -v
git --version

cd "$HOME\Desktop"
mkdir knowit
cd knowit
git init
mkdir docs
mkdir shared
mkdir supabase
npm create vite@latest web -- --template react-ts
cd web
npm install
npm install tailwindcss @tailwindcss/vite
npm install @supabase/supabase-js
```

Add the Tailwind Vite plugin alongside the existing React plugin:

```ts
import tailwindcss from '@tailwindcss/vite'
// plugins: [react(), tailwindcss()]
```

Import Tailwind in `src/index.css`:

```css
@import 'tailwindcss';
```

Run `npm run dev` and open Vite's printed local address, typically <http://localhost:5173>. The PDF's next steps are to configure Supabase URL/public key using Vite environment variables, create RLS-protected migrations, test authentication, push to GitHub, and deploy. Use placeholders in `.env.example`. See the [progress log](progress.md) for the verified database and deployment status.

Add React Router when building navigation. Introduce `ts-fsrs`, document parsers, Gemini, and Expo SQLite only at their corresponding phases.

## Deployment and maintenance (updated from PDF page 12)

| Service | Cost target |
| --- | --- |
| GitHub | PHP 0 for repository and eligible automation |
| Cloudflare Pages Free | PHP 0 target within plan limits, using the assigned `pages.dev` subdomain |
| Supabase free tier | PHP 0 for backend/auth/database within quotas |
| Gemini free tier | Optional; subject to model quotas and availability |
| Android local APK | PHP 0 for local compilation and direct distribution |

Target monthly expense is PHP 0 within provider quotas. Custom domains, app-store registration, and paid cloud builds are excluded from the cost target. `knowit` is the requested Cloudflare Pages project name. Confirm the assigned production origin after project creation. [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/)

Connect the GitHub repository to Cloudflare Pages using `main`, React (Vite), root `web`, build command `npm run build`, and output `dist`. Use the default SPA fallback, set `KNOWIT_SITE_ORIGIN` after confirming the production domain, and run the hosted verification checklist. Configure public Supabase variables and test authentication and protected routes when those features exist. [Deployment guide](deployment.md)

| Frequency | Maintenance |
| --- | --- |
| Weekly | Check availability; make secure database backups |
| Monthly | Review usage, security policies, dependency updates |
| Quarterly | Test database backup restoration |

Supabase free projects may pause after inactivity; a pause is not a fixed one-month subscription expiration. Monitor status and restore when necessary under applicable provider rules. Store backups privately outside the source repository. Use legitimate maintenance automation only within free limits.

Process documents locally where practical, avoid unnecessary realtime subscriptions/requests, keep records compact, and make AI optional. Verify provider terms before deployment; the source plan does not independently recheck current quotas.

The source's first milestone is a working local and deployed React website connected to Supabase with private authentication and design guidelines recorded in the repository, followed by the library and first study mode. Local initialization, the UI foundation, and deployment preparation are complete. The Supabase foundations are deployed, with the profile correction pending production approval and hosted verification. Private authentication and the hosted frontend verification checklist remain open.
