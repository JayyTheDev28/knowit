# Knowit development progress

Updated: 2026-12-15 (Asia/Shanghai).

## Current scope

### Phase 8 learning analytics and achievements

**Implemented and verified locally.** Progress now shows interactive practice and accuracy trends, a UTC calendar, consistency, current mastery, self-ratings, topic comparisons, difficult questions and recent completed sessions. The dashboard links to the report and collectible gallery. Thirteen milestones and two optional guides are available. [Report definitions, award rules and rollout](database.md#phase-8-learning-analytics-and-achievements) · [Screenshots and recordings](phase-8/README.md)

ESLint, TypeScript, production build, 27 Node tests, nine local PostgreSQL suites and the complete Chromium suite passed. Local database tests used PGlite with simulated Auth. A separate upgrade fixture verified historical awards and repeated evaluation. Tests included range boundaries, private access, direct write denial, suspended accounts, maintenance, archived and deleted material, skips, ratings, empty accounts, keyboard controls, reduced motion and the new walkthroughs. A landing logo timing assertion observed one layout in an earlier run and passed on rerun without landing changes. Vite retains the large JavaScript chunk warning.

The production dry run listed only `20261215000200_learning_analytics.sql`. No migration was applied. Hosted behavior, simultaneous database clients, large-history workloads, assistive technology, Safari, Firefox and physical devices remain unverified. No commit, push or deployment was made.

### Phase 7 smart learning

**Production ledger confirmed through 20261215000100. Frontend rollout still pending.** The public Cloudflare entry bundle checked on December 15 included the Phase 6 response RPC and lacked the Smart Learn and learning_queue references. Open Daily review from the dashboard, Study, a notebook or the editor. Smart Learn prioritizes overdue and due questions, then new material, with a separate option for extra practice. The next seven days, mastery indicators, saved response feedback and two optional guides use personal study data. [Scheduling rules and rollout](database.md#phase-7-smart-learning) · [Chromium recording with local sample history](smart-learning/smart-learn.gif)

Local checks passed for lint, TypeScript, build, 22 Node tests and eight disposable PostgreSQL suites using PGlite and simulated Auth. Tests covered date boundaries, ranking, intervals, ratings, hints, skips, retries, isolation, suspension and maintenance. A pre-upgrade history fixture preserved counters and rebuilt the expected schedule. Separate session submissions were exercised serially. Simultaneous database clients remain untested.

Chromium with mock accounts covered the Smart Learn guide, interruption and resume, completion, queue refresh, editor stages and reduced motion. Queue and workspace layouts were inspected in both themes across phone, tablet and desktop sizes. The recording uses a cursor overlay and adjusted frame timing. The build still has a large-chunk advisory.

Verify Smart Learn in an authenticated hosted session after frontend deployment.

### Phase 6.2 visual design and usability

**Authenticated workspace approved.** The public landing page is approved. The [workspace gallery](workspace-review/index.html) compares 11 views using the same local fixture data in both themes at 1366 × 900 and 390 × 844. It includes updated tablet views at 768 × 900 and nine Chromium recordings. Shuffled choices can appear in different positions. The recordings use a cursor overlay and adjusted frame timing. All 110 screenshots and nine clips were opened in the local gallery.

The desk links to unfinished sessions and recent results. Creation previews the title and folder on the notebook cover. The editor has a section and entry index, a picker for ten question types and notes, editable choices and pairs, a preview and a direct study link. Setup groups notebook selection, mode demonstrations and question settings. Matching connections show current choices, exam navigation shows recording status and completion separates grading from skips and self-ratings. Existing save, grading, access and tutorial completion mechanisms remain in use.

Local Chromium checks covered creation and discard, autosave recovery, touch matching and card swipes, keyboard exam navigation, delayed feedback, bookmarks, results and session resumption. The cancellation test exposed a scroll lock after leaving an unfinished reviewer. The creation dialog now closes before the discard prompt opens. Both keeping and discarding the draft are covered. No hosted writes or deployment were performed. Physical devices, manual screen-reader checks, Safari and Firefox remain outstanding.

#### Earlier visual passes

The [matched comparison](phase-6.2-refinement.pdf) supersedes the [first review](phase-6.2-visual-review.pdf). Each pair uses identical saved local fixtures, selection, theme and viewport. The five views were captured in light and dark at 1366 × 900, 768 × 900 and 390 × 844. The sample biology session has four correct answers out of five. Populated layouts were also checked at 320 pixels.

Review the Chromium recordings of [idle drift, pointer movement and mascot reactions](phase-6.2-scenery.gif), [navigation, folders and notebook opening](phase-6.2-library.gif), [study demonstrations](phase-6.2-study-modes.gif) and [session completion](phase-6.2-results.gif). Playback timing is adjusted for inspection. The slow-motion review caught a counter clock mismatch. After the fix, the sampled score increased from 0 to 80 without leaving that range.

ESLint, TypeScript, production build, 17 unit tests and the local Chromium suite passed. Checks covered saved favorites, editor shortcuts, failed saves, mistake review, preview focus and reduced motion, tutorials, simulated authentication and admin access, and layouts from 320 to 1600 pixels. Vite still reports a bundle over 500 kB. Safari, Firefox, assistive technology and physical-device checks remain manual. No dependencies, database changes, deployment or Phase 7 work were included.

### Phase 6.1 onboarding and interactive tutorials

Settings now links to **Help & Tutorials**. Learners can follow 25 optional guides for workspace navigation, library tasks, reviewer editing, the ten question formats, reading notes, study modes, results and account settings. An additional guide covers the MFA-protected administrative workspace. Each guide keeps its own version, status and last step in the account's profile preferences. No new database migration is required.

Local checks covered the Phase 6 production build and seven disposable database suites before integration. Phase 6.1 passed lint, TypeScript, the production build and 17 unit tests. Chromium fixtures exercised the welcome invitation, navigation, genuine folder creation, failed and successful editor saves, study responses, pausing, skipping, replaying, refreshing, missing targets, account separation and reduced motion. The library guide was visually inspected at 375, 768 and 1280 pixels in both themes. The build retains Vite's bundle-size advisory.

The full Chromium regression suite passed. The administrator walkthrough traversed all six destinations using an MFA-authorized fixture account. The request log contained only reads and the account's own tutorial preference updates during that walkthrough.

Hosted Phase 6 rollout and hosted tutorial persistence still need verification. Screen-reader, physical-device, Safari and Firefox checks remain manual. Future feature registrations and the storage model are documented in [Help & Tutorials](tutorials.md).

### Phase 6 interactive study modes

The owner reports that Phase 5 was deployed and manually tested. Phase 6 adds local session selection, focused practice, resumable responses and completion results. The dashboard links to recent completed sessions. All ten editor formats are supported; setup identifies excluded material, including standalone reading notes. Exams defer feedback until completion. Flashcard ratings, skips and automatically graded answers have separate result counts.

Unsubmitted responses survive navigation between questions in the open session. Recorded responses survive refresh and session exit. The summary preserves the original question text and order. Retrying mistakes or restarting creates a fresh session against available reviewer material. Adaptive scheduling and offline draft sync remain future work.

**Local verification.** ESLint, TypeScript, the production build, 17 existing unit tests, seven disposable PostgreSQL suites and the full Chromium regression suite passed. Study tests exercised all ten formats, duplicate submissions, lost-response retry, refresh, unfinished-session exit, bookmark updates, section filtering, exam feedback, results and mistake retry. Database fixtures verified suspension, maintenance and owner-only access including an MFA-authorized administrator. Reviewed 24 screenshots of setup, feedback, flashcard and results screens in light and dark themes at 375, 768 and 1280 px. The production build retains Vite?s bundle-size advisory.

**Changed files.** Study setup, question controls, persistence and results live in `web/src/study/{StudySetup,StudyQuestion,SessionView}.tsx` and `web/src/study/session.ts`. Integration touches `web/src/pages/{StudyPage,StudySessionPage,DashboardPage,LandingPage,FeatureShellPage}.tsx`, `web/src/styles/study.css`, `web/src/main.tsx` and `web/src/lib/database.types.ts`. Database work lives in the new study migration and `supabase/tests/study_sessions.sql`. Chromium coverage uses `web/tests/browser.mjs`, `web/tests/study-workflow.mjs` and the library/study fixtures. README, plan, database and progress documentation describe the phase.

**Rollout.** The additive study migration was tested locally. Hosted application and verification require approval. Phase 6 has not been committed, pushed or deployed by this task.

### Phase 5 personal library and reviewer editor

The local workspace now supports folder and reviewer management, searchable grid/list views, favorites, archiving, question bookmarks, recent edits and personal library totals. The editor has separate details, section/question editing, and preview modes. It supports all ten database question formats, standalone study notes, explanations and hints. Section removal retains its questions under Unsectioned. Folder deletion retains its reviewers.

Saving uses a 700 ms debounce, serialized writes, stable child identities, revision checks, retry keys and confirmed database acknowledgments. Invalid or disconnected edits stay in the open editor, with navigation and unload protection. An interrupted save can be retried. An unresolved concurrent edit requires reopening the saved version. There is no persistent offline draft cache.

The additive migration is `supabase/migrations/20261130000100_reviewer_editor.sql`. It was replayed locally. Hosted rollout and write verification await approval. The existing five SQL suites and the new reviewer transaction suite passed against disposable PostgreSQL. ESLint, TypeScript, the production build and 17 unit tests passed. The build still reports the existing bundle-size warning.

The full local Chromium regression suite passed using the isolated Auth/PostgREST fixture. It exercised creation, folder moves and deletion, search and sorting, duplicate reviewers, reordered and moved questions, bookmarks, standalone notes, failed-save retry, refresh and signing out and back in. Reviewed 18 renders of the editor, preview and populated library across both themes at 375, 768 and 1280 px. Hosted provider, physical-device and assistive-technology checks remain separate.

**Changed areas.** Routes, bootstrap and database types in `web/src`; library, editor, dashboard, bookmarks, study and landing pages in `web/src/pages`; document model, queries, question fields, editor and previews in `web/src/library`; responsive styles in `web/src/styles/library.css`; browser workflows, fixtures and material tests in `web/tests`; one migration and one SQL suite under `supabase`; README, plan, database and progress documentation. Phase 6 remains deferred.

### Phase 4.2 journal redesign

The public journal cover and sample recall card, account forms, student workspace and administrator console share a new light and dark visual system. The original two-cat artwork appears intact. No new dependencies, database migrations or deployment changes were needed.

The landing landscape follows a desktop mouse at different depths. Account covers use a moving orbital grid. The student dashboard has a contour print and administration has a slower drafting grid. Pointer movement updates only the nearby artwork, at most once per rendered frame. Touch layouts simplify the scenes, both motion preferences disable decorative motion, hidden tabs pause it, and each animated heading offers the shared pause control. Focused study stays still.

Shared components include `StudySky`, `DashboardScene`, `MotionToggle`, `SectionNavigation`, `AnimatedCount`, and a local pointer-depth hook. Text, forms and hit areas remain stable during interactions. The session-ended message now belongs to the login redirect following an unexpected sign-out of an active session.

The visual brief came through as text. Earlier workspace screenshots supplied the comparison baseline. Hosted provider consent, manual screen-reader use, Safari, Firefox and physical-device motion checks remain separate from local Chromium verification. Phase 5 requires visual approval.

**Local verification passed.** ESLint, TypeScript, the production build, four authentication unit tests and five PostgreSQL isolation suites passed. Chromium exercised signup, login, recovery, Google PKCE, profile editing, MFA and admin workflows with a simulated backend. It verified the session-ended notice on unexpected termination and its absence after navigating to registration or starting another login.

Reviewed 198 screenshots covering 33 screens and states in both themes at 375, 768 and 1280 px. Additional checks covered 320 and 1600 px, keyboard navigation and focus, control labels, semantic contrast, theme initialization, mouse tracking, touch fallback, reduced motion, hidden tabs, and a simulated low-memory device. The review led to adjustments to mobile cover contrast, navigation wrapping, registration spacing and table scrolling. Screenshots are local in `web/node_modules/.tmp/phase42-review/`. To reproduce the matrix from `web/` in PowerShell, run `npm.cmd run build`, set `$env:KNOWIT_VISUAL_REVIEW='1'`, then run `npm.cmd run test:browser`.

The landing scene had zero additional layouts during the 500 ms idle sample. The 95th-percentile frame interval was 16.8 ms over 90 frame intervals at each of 375 and 1280 px in local headless Chromium. The production JS chunk measured 579.26 kB (167.31 kB gzip) and retained Vite’s 500 kB warning. These measurements apply to this machine.

**Status:** Phase 4.2 is ready for visual approval. The changes are local. No commit, push, deployment or hosted data change was performed.

The ambient-star update adds two faint layers to the landing and account covers and dashboard headings. Student and admin shells use a still pattern that fades down the page. Both reduced-motion settings, narrow and touch viewports, and the low-memory fallback keep the stars still. Hidden tabs pause the animation.

ESLint, TypeScript, the production build, and Chromium passed for the star update. Reviewed 30 screenshots of the landing page, login, registration and both dashboards in light and dark themes at 375, 768 and 1280 px. The sampled idle landing motion added zero layouts and again measured a 16.8 ms 95th-percentile frame interval at 375 and 1280 px in local Chromium.

#### Official mascot variations

The six supplied tabby and tuxedo poses now appear on the landing recall card, account covers, both dashboard headings and sidebars, library and preview empty states, settings, loading indicators and confirmation toasts. The landing cover also has a brief corner peek on wide pointer devices. The original two-cat logo and all 12 supplied SVG and PNG originals match their pre-change hashes.

`Mascot` reserves dimensions and selects responsive 160 px or 320 px transparent WebP files. The 12 optimized copies total 176 kB, with individual files about 8–25 kB. Motion uses whole-image CSS transforms and the existing pointer coordinates. Hidden tabs pause motion, reduced-motion preferences turn effects off, and focused study stays clear. Dense admin screens keep the mascots on the sidebar shelf.

ESLint, TypeScript, the production build, four authentication unit tests, five local PostgreSQL suites, and the Chromium regression suite passed. Chromium served all 12 WebP files and checked mascot placement, pointer response, hidden-tab timing, reduced motion, and focused-study exclusion. Reviewed 42 screenshots covering seven screens in both themes at 375, 768 and 1280 px. Local Chromium again sampled a 16.8 ms 95th-percentile landing frame interval and no added layouts during idle motion.

Phase 4.2 remains local and awaits visual approval before Phase 5.

#### Compact layouts with all 12 mascots

The six newer poses are distributed across the journal, account pages, dashboards, empty states, and confirmations. The dashboard and sidebar artwork sits outside layout flow. The study dashboard rotates among three poses on navigation and keeps the same pose during data refreshes. Short sidebars omit their shelf companion to leave space for navigation and account controls. Focused study stays free of ambient mascot motion.

All 24 supplied SVG and PNG originals match their recorded hashes. The responsive WebP set keeps their proportions and transparency. The component uses a central inventory of original dimensions and selects one WebP per instance. The original logo and starfield are still used.

At 1280 px wide, the study banner measured 168 px and the admin overview banner measured 203 px. Removing the artwork in Chromium left both heights unchanged. Both expanded and compact sidebars fit without internal scrolling at the tested desktop size. Reviewed the landing page, account screens, dashboards, library, and settings in both themes at 375, 768 and 1280 px. ESLint, the TypeScript production build, four auth unit tests, and the local Chromium suite passed. No deployment was performed.

The placement refinement gives the original pair the landing cover, the thinking tuxedo the recall-card edge, and the occasional stretching visitor the desktop footer. Library and Bookmarks use the leading edge of their empty states. Account covers and dashboard headings reserve separate space for motion controls. Public notices use text, and stacked workspace notices share one celebrating mascot.

Reviewed local Chromium renders of these placements in light and dark themes at 375, 768 and 1280 px, including loading and notification states. ESLint, TypeScript, the production build and four authentication unit tests passed. Browser coverage included the production assets, reduced motion, account and admin fixtures, and mascot spacing. A final end-to-end pass is unconfirmed. Repeat Chrome runs timed out during navigation, and Edge did not expose its debugging endpoint.

### Prior rollout status

At the last Phase 4.1 check, the owner had confirmed Phase 4 production administrator assignment and MFA enrollment. Cloudflare served the Phase 4 build and the linked Supabase dry run listed only `20261128000500_admin_workspace.sql`, with no seeds or roles.

### Phase 4.1 administration

- Added seven admin destinations with database-backed totals and UTC trends, paginated account directory and audit search, user detail and confirmed status actions, announcement publishing and ordinary workspace delivery, resource counts and provider links, and audited maintenance mode. Existing feature flags are read-only in the interface until they have consumers. AI usage and provider-reported quotas remain unavailable in the application.
- The fifth migration adds four scoped administrator RPCs and a workspace availability check. The existing AAL2, suspension, ownership and audit rules remain in force. Maintenance restricts ordinary workspace reads and writes at RLS while active AAL2 administrators retain access to settings. The original migrations and brand assets were preserved.
- The image attachment was not present in the available files. The interface follows the written mockup direction and existing design guidelines. [Admin routes and rollout checklist](admin.md#phase-41-rollout-and-manual-checks)
- ESLint, TypeScript, four auth unit tests, the Vite build, and Chromium passed. Chromium used simulated Auth and Data API responses for signed-in behavior. All five PostgreSQL suites passed locally with Auth claims simulated and fixtures rolled back. Vite still warns that the main JavaScript chunk exceeds 500 kB.

| Phase 4.1 files | Inventory |
| --- | --- |
| Database | Added `supabase/migrations/20261128000500_admin_workspace.sql` and `supabase/tests/admin_workspace.sql`. Updated `supabase/tests/admin_isolation.sql`. |
| Admin workspace | Added `web/src/admin/AdminLayout.tsx`, `AdminOverviewPage.tsx`, `AdminUsersPage.tsx`, `AdminAnnouncementsPage.tsx`, `AdminResourcesPage.tsx`, `AdminActivityPage.tsx`, `AdminSettingsPage.tsx`, `AdminUI.tsx`, `admin-data.ts`, and `admin-types.ts`. |
| Shared frontend | Added `web/src/components/WorkspaceAnnouncements.tsx` and `web/src/styles/admin.css`. Updated `web/src/App.tsx`, `index.css`, `auth/AuthGuards.tsx`, `auth/AuthProvider.tsx`, `auth/auth-context.ts`, `auth/auth-utils.ts`, `layouts/AppLayout.tsx`, `lib/database.types.ts`, and `pages/AdminAuthPage.tsx`. |
| Browser and unit tests | Updated `web/tests/auth.test.mjs`, `web/tests/browser.mjs`, and `web/tests/fixtures/auth-mock.mjs`. |
| Documentation | Updated `AGENTS.md` and `docs/admin.md`, `authentication.md`, `database.md`, `design-guidelines.md`, `plan.md`, and `progress.md`. |

### Phase 4 hosted verification

| Check | Result |
| --- | --- |
| Migration and database enforcement | The linked ledger includes `20261128000400_admin_mfa.sql`. All four affected functions match the local definitions, security modes, fixed empty search paths, and execution grants. The existing RLS, constraints, grants, and audit triggers match the earlier catalog baseline. Six retained application audit entries are present. |
| Anonymous Data API access | `account_access()` and `set_account_status()` both returned HTTP 401 / `42501`. Requests targeting `knowit_private` returned HTTP 406 / `PGRST106`. |
| Supabase Auth | Public settings report Google and email enabled, signup enabled, and email confirmation required. Google authorization initiation from both the production and localhost callback URLs returned HTTP 302 to Google with the expected Supabase callback and `email profile` scopes. Clicking the live Google button reached that redirect in Chromium. Provider consent, redirect behavior after consent, and session exchange remain unverified. |
| Cloudflare frontend | The live bundle contains Phase 4 Auth, matches the linked Supabase project and its publishable key, and serves an absolute sharing image URL. Fresh Chromium verified enabled Google and password controls on `/login`, anonymous redirects from `/app/settings` and `/admin`, cancellation feedback on the callback, and denial of password reset without a verified recovery session. |

The initial check preceded the owner's promotion. The owner subsequently confirmed production authentication, permanent role assignment, and MFA enrollment. Email confirmation and recovery delivery remain unverified. [Manual verification](authentication.md#deployment-and-manual-verification) · [Owner setup](admin.md#manually-assign-the-platform-owner-role)

## Phase 4 implementation and local verification

Added Google PKCE sign-in, email signup and login, confirmation and resend, recovery and password reset, persistent sessions, sign-out, protected workspaces, suspension handling, profile editing, and administrator TOTP enrollment and challenge. The new admin entry confirms access and describes Phase 4.1. Appearance and reduced motion remain device preferences. The original two-cat branding, reviewer shells, and Cloudflare SPA setup are preserved. [Authentication and route inventory](authentication.md)

| Verification | Result |
| --- | --- |
| Local frontend | ESLint, TypeScript and Vite production build passed. The minifier reported that the main JavaScript chunk exceeds 500 kB. |
| Local automated Auth | Node tests covered safe return paths, callback parsing, validation, safe errors and project configuration. Chromium exercised real SDK calls against a simulated local Auth/Data API. Local browser checks included registration, login, confirmation and resend, PKCE, recovery, profile editing, session restoration, suspension and MFA. |
| Local database | All three existing PostgreSQL isolation suites and the new `admin_mfa.sql` suite passed with simulated signed claims. AAL1 could read its own access state and personal profile. Privileged operations required an active admin at AAL2. Audit and cross-user isolation remained intact. |
| Frontend credential scan | Scanned 51 frontend source and build files for privileged key, JWT, and database connection string patterns. No matches were found. Confirmed the production build emitted the absolute sharing image URL and verified the existing ignored environment and link files. |

The previous Phase 3 and 3.1 results remain valid within their recorded scope.

### Phase 4 file inventory

| Change | Files |
| --- | --- |
| Added database migration and suite | `supabase/migrations/20261128000400_admin_mfa.sql`, `supabase/tests/admin_mfa.sql` |
| Updated database suites | `supabase/tests/admin_isolation.sql`, `supabase/tests/profile_provisioning.sql` |
| Added provider, guards, components, and utilities | `web/src/auth/AuthProvider.tsx`, `AuthGuards.tsx`, `AuthUI.tsx`, `auth-context.ts`, `auth-utils.ts`, `use-auth-action.ts` |
| Added authentication and account screens | `web/src/pages/AdminAuthPage.tsx`, `AuthCallbackPage.tsx`, `PasswordPages.tsx`, `ProfileForm.tsx` |
| Added public schema types and Google brand asset | `web/src/lib/database.types.ts`, `web/public/brand/google-sign-in-icon.png` |
| Updated app entry, client and presentation | `web/index.html`, `web/src/main.tsx`, `App.tsx`, `index.css`, `lib/supabase.ts`, `layouts/AppLayout.tsx`, `layouts/PublicLayout.tsx`, `pages/AuthPage.tsx`, `pages/DashboardPage.tsx`, `pages/LandingPage.tsx`, `pages/SettingsPage.tsx` |
| Added auth test command and updated browser coverage | `web/package.json`, `web/tests/auth.test.mjs`, `web/tests/fixtures/auth-mock.mjs`, `web/tests/browser.mjs` |
| Added and updated guides | Added `docs/authentication.md`. Updated `AGENTS.md`, `README.md`, `docs/admin.md`, `docs/database.md`, `docs/deployment.md`, `docs/plan.md`, and `docs/progress.md` |
| Removed files | None |

## Automatic profile provisioning correction

Added `supabase/migrations/20261128000300_automatic_profile_provisioning.sql`. The Auth insert trigger creates each account's profile by UUID and accepts only a validated optional display name. The migration backfills missing profiles using table defaults. The two applied migrations, public table definitions, RLS, role assignment, and audit rules were preserved. [Provisioning design](database.md#automatic-profile-provisioning)

| Check | Result |
| --- | --- |
| Local migration replay | All three migrations applied in disposable PGlite PostgreSQL 19. The backfill created a missing profile, preserved an existing profile, admin role, suspended status, and audit rows, and returned zero on repeat |
| Local SQL suites | `isolation.sql`, `admin_isolation.sql`, and `profile_provisioning.sql` passed and rolled back their fixtures. Tests used simulated Auth inserts, including unconfirmed and provider-style accounts. Verified UUIDs, default roles, malformed and privilege-claiming metadata, duplicate handling, function grants, account deletion, suspension, cross-user isolation, and audit retention |
| Frontend regression | ESLint, TypeScript, and Vite production build passed. The Chromium suite passed on rerun after the first run timed out waiting for the Create Reviewer route |
| Hosted migration dry run | `supabase migration list --remote` confirmed the first two versions in production. `supabase db push --dry-run --remote` listed only `20261128000300_automatic_profile_provisioning.sql`, with no seeds or roles |

After the approved production application, `supabase migration list --remote` confirmed all three versions match. Read-only catalog checks confirmed the enabled trigger, exact routine bodies, function security modes, empty search paths, and execution denials. The earlier schema and permissions matched their saved baseline. Production had zero existing Auth accounts and zero missing profiles, so the populated backfill case remains verified locally. All six earlier audit events matched the recorded subject and event counts.

One approved disposable account was created with the supported Supabase signup-link flow after public signup rejected the reserved address and left zero accounts. Its single profile existed before confirmation and used the Auth UUID, normalized display name, and empty preferences. Forged admin and suspension metadata left the fixture an active `user`. Token confirmation, password sign-in, and the signed-in owner's profile read passed. Auth Admin removed the fixture. Follow-up queries found no associated Auth, role, profile, learning, or Knowit audit rows. Production profile, role and status, audit, settings, and announcement fingerprints matched before and after the fixture test. [Hosted verification and cleanup](database.md#verification-scope)

## Approved hosted signed-in verification

On 2026-11-28, the user explicitly approved two disposable fixture accounts and their isolated test records in the linked production project. Both accounts signed in with real Supabase Auth sessions. The test admin was promoted through trusted SQL only after verifying its default role. Privileged credentials stayed in process memory. The applied migrations, schema, grants, UI, and dependency files were untouched.

| Check | Result |
| --- | --- |
| Authenticated access and signup roles | **Passed.** Two hosted sessions worked and both accounts defaulted to active `user` despite metadata claiming `admin` |
| Automatic profile creation | **Failed.** Zero of two profiles appeared after account creation and sign-in. Both accounts could explicitly insert and read their own profiles. The fixtures used those profiles for the remaining checks |
| Reviewer CRUD and cross-user access | **Passed.** Owner created, retrieved, updated, and deleted its reviewer. Cross-user reads and writes were denied in both directions. Admin had no read access to the other account's fixtures in the eight core tables. Foreign keys rejected a cross-owner section link |
| Escalation and account management | **Passed.** The ordinary user could not assign roles, read role rows, or call the status operation. Trusted promotion took effect in the test admin's existing session. The admin could manage ordinary account status and could not assign roles or suspend an admin |
| Suspension and restoration | **Passed.** The exact same access token lost reads across all eight core tables, and insert, update, delete, and self-restoration attempts were blocked. Restoration returned access to intact fixture data |
| Announcements | **Passed.** Admin created a draft, published it for a brief bounded window, then archived it. The ordinary user could see it only when published. Ordinary announcement writes were denied |
| System settings | **Partially exercised on production.** Admin read the singleton. Ordinary read returned zero rows. Both roles made a zero-row PATCH against an unused ID. The live row was not modified and its timestamp matched afterward. Actual settings mutation and audit behavior passed the local suite |
| Audit creation and protection | **Passed.** Six expected events were recorded with correct source and actor attribution. Ordinary reads and both roles' insert and update attempts were denied. Effective grants denied delete/truncate. Audit records were preserved during cleanup |
| Cleanup | **Passed.** Exact fixture queries returned zero Auth users, identities, sessions, refresh tokens, roles, profiles, folders, reviewers, sections, questions, progress, study sessions, study answers, and announcements |

Six audit records remain intentionally: one role change, one announcement creation, two announcement updates, one suspension, and one restoration. Deleted actor UUIDs were cleared by the existing FK. Two accounts were sufficient and no other accounts or unrelated production records were changed in that run. The missing automatic profile provisioning was fixed and verified in the later hosted test above. No credential exposure or authorization bypass was observed. No commits, pushes, or deployments were made. [Database findings](database.md#verification-scope) · [Admin audit details](admin.md#production-verification)

## Phase 3 and 3.1 hosted verification

Verified on 2026-11-28. The user supplied approval and confirmed both production migrations applied successfully. The independent CLI run used `--remote` and confirmed the same ledger. Development and production Vite config resolved to the linked production project. The verification itself performed no hosted writes, schema changes, or account creation.

| Check | Verified result |
| --- | --- |
| Production migration ledger | `20261128000100` and `20261128000200` match in local and remote history, confirmed by Supabase CLI 3.4.0 |
| Hosted schema and relationships | Compared the read-only catalog with a fresh local migration replay. It matched for 12 tables, 98 columns including types, defaults and nullability, 69 constraints including foreign keys, and 33 valid indexes |
| RLS and permissions | All 12 tables have RLS. All 47 policies and effective table and column privileges for `anon`, `authenticated`, and `service_role` matched. Verified the restrictive active-account policies on all eight core tables and the separate admin rules for roles, settings, announcements, and logs |
| Status, role assignment, audit and functions | All 15 trigger definitions and seven function definitions matched, including function security mode, `search_path`, and execute grants. The settings singleton exists and no Auth account is missing a role row. These are catalog and aggregate checks, not signed-in hosted operation tests |
| Live anonymous restrictions and project connectivity | Hosted Auth settings accepted the frontend publishable key. All 12 zero-row API reads returned `401` / `42501`. The Supabase SDK reproduced denial on `profiles`. PostgREST rejected `knowit_private` with `PGRST106` |
| TypeScript database types | Generated from the hosted public schema and compared all 12 tables, 98 columns, public foreign-key relationships, and the status RPC signature. Verified nullability and field optionality. A strict Supabase SDK type-check passed using the generated file in the ignored temporary directory |
| Credentials | Scanned 43 local frontend source and build files. No privileged key patterns or matching privileged environment values were found. `.env.local` and linked CLI state remain ignored |

**Local regression verification passed.** ESLint, TypeScript, production build, and the existing Chromium suite passed with unchanged asset filenames. The original and admin isolation SQL suites passed against a disposable PostgreSQL replay with simulated Supabase identities. Fixtures rolled back. They covered signup defaults, ownership, role escalation denial, suspension and restoration, settings and announcement writes, and audit protections. UI, themes, animations, mascot assets, dependency lockfile, and historical PDFs were preserved.

The approved Phase 3 signed-in session results supplement these read-only findings. [Database report](database.md#verification-scope) · [Admin report](admin.md#production-verification)

## Phase 3.1 administrative database foundation

- Preserved `20261128000100_database_foundation.sql`, all eight core tables, and the original isolation suite. Added `20261128000200_admin_foundation.sql` as a separate migration.
- Added `user_roles`, `system_settings`, `platform_announcements`, and `admin_activity_logs` with RLS. New and preexisting Auth accounts start as `user`. Manual promotion is by Auth UUID in trusted SQL. No administrator account was created.
- Kept private learning data owner-only for both roles. Restrictive policies deny access to suspended or unprovisioned accounts. An active admin may suspend or restore an ordinary account through a database-checked operation. Admins can manage platform settings and announcements under RLS and can read audit records. Only database triggers append audit events through application operations.
- Deferred admin screens, aggregate analytics, enforcement of maintenance and feature flags, and AI monitoring and limits. [Admin plan and manual role assignment](admin.md)

| Verification | Result |
| --- | --- |
| Migration status | Local inventory inspected. Hosted zero-row `profiles` API probe returned HTTP 404 / `PGRST205`. This indicates the table is unavailable through the API. The migration ledger could not be verified using the available public connection |
| Migration replay | Both migrations executed in disposable PGlite PostgreSQL 19 with Supabase-style default grants and simulated Auth identities. Confirmed existing account backfill and 12 RLS-enabled tables |
| Original isolation | Original suite passed without changes after the additive migration |
| Admin isolation | Verified signup defaults despite role metadata, anonymous and ordinary-user denial, no privilege escalation, active admin permissions, continued admin isolation from private data, suspension and restoration, publication visibility, and protected audit records |
| Function security | Verified empty `search_path`, security mode, and execution grants for the private functions and public wrapper. Tested denied calls to both status entry points and verified the audit actor comes from the session |
| Frontend | ESLint, TypeScript, production build, and existing Chromium suite passed. Production JS and CSS filenames matched the Phase 3 build |

Both SQL test transactions rolled back. Hosted migration history and signed-in Supabase REST enforcement still require verification. The locally tested maintenance flag is stored configuration. Suspension affects protected database access and does not perform Auth token revocation. No hosted writes, commits, pushes, or deployments were performed. [Migration review and approval workflow](database.md#apply-migrations-to-supabase)

Phase 3.1 added `supabase/migrations/20261128000200_admin_foundation.sql`, `supabase/tests/admin_isolation.sql`, and `docs/admin.md`. It updated `AGENTS.md`, `docs/plan.md`, `docs/database.md`, and this progress log. The website, Cloudflare setup, historical PDFs, and dependency files are unchanged by this phase.

## Phase 3 implementation and verification

- Added UUID-based `profiles`, `folders`, `reviewers`, `reviewer_sections`, `questions`, `question_progress`, `study_sessions`, and `study_answers`. The migration defines timestamps, indexes, constraints, private ownership, JSONB payload shape checks, and deliberate deletion behavior.
- Enabled RLS across all eight tables. Anonymous clients have no table grants. Authenticated clients can read and write only their own rows within column-level grants. Owner and identity columns cannot be reassigned. Composite foreign keys keep both owners and reviewer/section links consistent. Profile deletion is reserved for the future account workflow.
- Configured the lazy browser client with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Added build-time rejection of unsupported and privileged key formats and a read-only connectivity command. The preview remains usable without backend configuration or a session.

| Check | Result |
| --- | --- |
| Hosted Supabase connectivity | Passed `npm.cmd run check:supabase` with the existing ignored `web/.env.local`. The configured `/auth/v1/settings` endpoint responded successfully. No credential values or response bodies were printed |
| Configuration and build safeguards | Locally verified blank/partial settings, malformed/non-HTTPS hosted URLs, loopback development URLs, publishable and legacy anon keys, and pre-bundle rejection of privileged keys |
| Migration and RLS | Applied the migration to disposable PGlite PostgreSQL 19.0 with Supabase-style roles, broad default grants, and a minimal `auth.users` / `auth.uid()` shim. All eight tables enabled RLS |
| Cross-user SQL tests | Passed owner CRUD, anonymous access denial, missing-subject denial, isolation across all eight tables, known-UUID association rejection, ownership immutability, malformed values, duplicate prevention, detachments, and cascades. Confirmed the rollback left no fixture identities |
| Frontend | ESLint, TypeScript, production build, and the existing Chromium suite passed. Approved UI, routes, assets, styles, and package lock were preserved. Built app JS and CSS matched Phase 2.2 |
| Repository | Confirmed `.env.local` and Supabase CLI state are ignored. No project dependencies added. No remote migration, commit, push, or Cloudflare deployment was performed |

The local SQL tests validate PostgreSQL behavior with simulated Supabase identities. Full local Supabase and hosted authenticated REST isolation still need verification. Review the dry run before applying the migration remotely. Manual screen-reader, Safari, Firefox, physical-device, and hosted sharing checks remain open. [Database and migration guide](database.md)

### Phase 3 file inventory

| Change | Files |
| --- | --- |
| Added migration and SQL tests | `supabase/migrations/20261128000100_database_foundation.sql`, `supabase/tests/isolation.sql` |
| Added configuration and connectivity helper | `web/src/lib/supabase-config.ts`, `web/scripts/check-supabase.mjs` |
| Updated client and tooling | `web/src/lib/supabase.ts`, `web/vite.config.ts`, `web/package.json`, `web/.env.example`, `.gitignore` |
| Added database guide | `docs/database.md` |
| Updated documentation | `AGENTS.md`, `README.md`, `docs/deployment.md`, `docs/plan.md`, `docs/progress.md` |

## Phase 2.2 deployment preparation

- Inspected the static build, React Router, assets, early theme script, Supabase configuration, Git ignore rules, and GitHub remote. The current production branch is `main`.
- Documented the Cloudflare Pages project `knowit` using React (Vite), root `web`, build command `npm run build`, and output `dist` on Free. Pinned Node.js `24.19.0` in `web/.node-version` to match the verified runtime and web package requirement.
- Kept Cloudflare Pages’ default SPA fallback and caching. The artifact has `index.html` at its root and no `404.html`, `_redirects`, or `_headers` there. [Cloudflare serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/)
- Added `KNOWIT_SITE_ORIGIN` as an optional build setting. After the stable HTTPS origin is set, Vite writes absolute Open Graph URLs in the initial HTML. The unconfigured build keeps the local image path. Phase 2.2 did not establish a live production origin.
- Documented the GitHub connection, first deployment, branch previews, environment variables, troubleshooting, rollback, future Supabase authentication redirects, and hosted checks. Supabase remains the future backend and PostgreSQL provider. [Deployment guide](deployment.md)
- Preserved the original PDF references, mascot files, frontend code, animations, and dependency set. No repository or hosting service was changed externally.

## Phase 2.2 local verification

| Check | Result |
| --- | --- |
| ESLint, TypeScript, and Vite production build | `npm.cmd run lint`, `npm.cmd run typecheck`, and `npm.cmd run build` passed with Node 24.19.0 |
| Existing Chromium suite | `npm.cmd run test:browser` passed with deployment-specific checks added. Tests used local Vite servers and isolated Chromium |
| Routing and responsive layout | Local preview served the SPA shell at a nested path. Direct route loads, both fallback screens, and a hard refresh of `/app/study/session` passed. Pages were tested at 320, 375, 768, 1280, and 1600px |
| Theme and motion | Persisted light theme survived a hard refresh. Persisted dark mode applied before the app bundle ran. System and local reduced-motion preferences, landing logo motion, and existing interaction checks passed |
| Production assets | Compiled JS and CSS, blocking `/theme.js`, the favicon SVG, both mascot formats, and the 1200 × 630 PNG returned successful responses with expected content types. Chromium decoded the favicon and verified the SVG logo’s transparency |
| Open Graph metadata | Checked the raw build HTML with no origin and with an example HTTPS origin. The configured build emitted absolute `og:url` and `og:image`. An invalid origin was rejected with a clear error |
| Supabase and runtime | The production preview rendered without Supabase variables, runtime exceptions, unexpected failed requests, or outbound backend calls |
| Git hygiene and preservation | Only `web/.env.example` was tracked among environment-file candidates. Verified ignore rules for real environment files and build output. The targeted scan found no tracked matches for common secret-key or credential patterns. Frontend source, historical PDFs, mascot assets, and package files match the Phase 2.1 commit |

Local Vite verification does not exercise Cloudflare’s edge or dashboard. Still to verify are the actual project, stable HTTPS origin, GitHub preview workflow, edge deep-link and asset serving, and public sharing preview. Manual screen-reader, Safari, Firefox, and physical-device checks remain outstanding. The hosted checks are listed in the [deployment guide](deployment.md#hosted-verification-checklist).

## Phase 2.2 file inventory

| Change | Files |
| --- | --- |
| Added | `docs/deployment.md`, `web/.node-version` |
| Updated project documentation | `AGENTS.md`, `README.md`, `docs/plan.md`, `docs/progress.md`, `web/README.md` |
| Updated build configuration and template | `web/vite.config.ts`, `web/.env.example` |
| Updated local verification | `web/tests/browser.mjs` |

The sections below retain the records from earlier phases.

## Phase 2.1 implementation

- Checked both supplied 1177 × 1177 assets. The SVG contains only vector paths and no embedded raster data. The PNG is RGBA. SHA-256 checks confirmed both originals remained byte-for-byte intact.
- Added a `BrandLogo` with 36px, 48px, and 224px reserved dimensions. The compact lockup links home. The landing places the original cats above the illustrative recall example. The browser favicon uses the original SVG, and the new 1200 × 630 Open Graph image composites the original PNG without redrawing it.
- Strengthened typography, purple actions, warm notices, and selective depth in both themes. Refined the landing, account previews, desktop sidebar, mobile navigation, and empty states. The recall example reserves space for its prompt and answer.
- Added tactile primary-button press and hover, animated navigation selection, dialog and mobile menu transitions, dropdown and tooltip open/close transitions, toast entrances and exits, checkbox feedback, and brief account-route and recall-answer entrances. Phase 2’s loading and submitting behaviors are preserved.
- Added a one-time settling motion and a gentle hover tilt for the whole landing logo. Decorative motion pauses when the tab is hidden. Settings applies a persisted reduction preference alongside the OS preference. The focused study layout keeps decorative effects out of the session.
- Added opt-in CSS for future flip, stack, swipe, correct/incorrect feedback, matching, question transitions, tabs, progress, mastery, achievement, session completion, and optional confetti. Bookmark and favorite animation can be wired when those actions exist. No fake study activity or sample progress data was added.

## Phase 2.1 verification

| Check | Result |
| --- | --- |
| ESLint, strict TypeScript, and Vite production build | Passed |
| Existing browser suite with added Phase 2.1 coverage | Passed in isolated local headless Chrome |
| Responsive navigation and layouts | All routes verified at 320, 375, 768, 1280, and 1600px with no horizontal overflow |
| Visual review | Inspected light and dark landing, mobile landing and navigation, light login, dark application, and sharing image |
| Brand asset | SVG rendered with transparent corners and opaque artwork in the browser. Dimensions reserved. Production serves the 1200 × 630 share PNG |
| Motion and performance | Chrome reported no layout recalculations during a 500 ms sample of the logo animation after initial layout. Repeated answer reveals preserved geometry at 320 and 1280px |
| Motion preferences | Local reduction persisted across reloads, OS reduction remained effective, and simulated hidden-tab events paused logo motion |
| Keyboard and repeated interactions | Skip and route focus, modal containment/restoration, repeated dropdown open and close, visible focus, field validation and loading, tooltip dismissal, and toast timing passed |
| Contrast | Tested text pairs met 4.5:1. Form boundaries and tested focus colors met 3:1 |
| Browser runtime and network | No runtime exceptions, unexpected failed page loads, or external page requests |

The browser suite is a local Chromium check. Manual screen-reader, Safari, Firefox, physical-device, and hosted sharing-preview verification remain outstanding. Overlay exits use progressive CSS support where available, with immediate dismissal as the fallback. Phase 2.2 documents how to set the absolute Open Graph image URL once the production origin is known.

## Phase 2.1 file inventory

| Area | Files |
| --- | --- |
| Added | `web/src/components/BrandLogo.tsx`, `web/src/styles/motion.css` |
| Brand, metadata, and pre-render settings | `web/public/og-image.png`, `web/public/theme.js`, `web/index.html`, `web/src/context/ThemeProvider.tsx`. The old `web/public/favicon.svg` was removed |
| Layout and visuals | `web/src/index.css`, `web/src/layouts/PublicLayout.tsx`, `AppLayout.tsx`, `StudyLayout.tsx`, `web/src/pages/LandingPage.tsx`, `AuthPage.tsx`, `SettingsPage.tsx` |
| Shared components | `web/src/components/ui/Dialog.tsx`, `Dropdown.tsx`, `Tooltip.tsx`, `Toast.tsx`, `States.tsx` |
| Verification | `web/tests/browser.mjs` |
| Docs | `AGENTS.md`, `README.md`, `docs/design-guidelines.md`, `docs/plan.md`, `docs/progress.md` |

Phase 2.1 used the existing dependency set. This task made no commits, pushes, or deployments.

The sections below preserve the Phase 2 and Phase 1 records.

## Phase 2: completed work

- Re-read the empty root `AGENTS.md`, the full plan, design guidelines, progress log, and existing source/configuration before changes. No additional project instruction files were found.
- Re-verified the Phase 1 dependency inventory, strict TypeScript, lint, and build successfully before editing. The web baseline was committed at `4ab91a4` when Phase 2 began; existing untracked root/docs/shared/Supabase files were preserved. This implementation did not stage, commit, or push anything.
- Added semantic typography, color, spacing, radius, width, and layered overlay-shadow tokens through CSS variables and Tailwind. Retained system sans-serif, compact headings, restrained purple, neutral surfaces, open sections, and subtle separators.
- Added light, dark, and device themes. A blocking head script applies the initial theme before the app loads; the provider maintains local preferences, device changes, and storage-event synchronization. Blocked storage is handled without a crash.
- Added visible keyboard focus, skip links, route titles/focus updates, active-route states, minimum 44px controls, and reduced-motion support.
- Added public, application, and focused-study layouts. Desktop navigation becomes a modal menu on narrower screens; every application destination remains reachable. No mobile application was initialized.
- Added Button, Input, Textarea, Select, Checkbox, Dialog, Dropdown, Tooltip, Toast, LoadingState, EmptyState, and ErrorState. Their contracts are documented in `web/src/components/ui/README.md`.
- Added all 13 requested page shells plus a focused study-session shell. Application routes are unguarded previews, not authenticated pages yet. Unknown URLs have recovery links.
- Replaced the temporary home with a responsive landing page, working navigation CTAs, and a clearly labeled astronomy recall example. No data or study activity is recorded. Planned features are explicitly described as planned.
- Used genuine empty states throughout the application. Account/editor fields are disabled with visible explanations. Settings changes only local appearance; no account or study preferences are fabricated.
- Added a favicon and 1200 x 630 PNG sharing image with Open Graph metadata.
- Added a development-only component fixture and a reproducible browser test script using installed Chromium. No dependency or framework was added; the package lock and installed dependency versions remain unchanged.

## Phase 2: verified results

All checks ran on 2026-11-28, with the final code passing:

| Check | Result |
| --- | --- |
| `npm.cmd run typecheck` | Passed; application and component fixture are included under strict settings |
| `npm.cmd run lint` | Passed without errors or warnings |
| `npm.cmd run build` | Passed; 120 modules, HTML 1.37 kB, CSS 19.40 kB (5.28 kB gzip), JS 285.43 kB (89.12 kB gzip) |
| `npm.cmd run test:browser` | Passed using isolated local headless Chrome; test servers/browser stopped afterward |
| Routes and responsive layout | All requested pages, focused-study shell, and public/application fallbacks loaded at 320, 375, 768, and 1280px; no horizontal overflow; one main landmark per page |
| Navigation | Landing example and CTAs, skip link, desktop active route, mobile-menu navigation, main-content focus, and responsive menu closure passed |
| Modal accessibility | Forward/backward Tab containment, Escape closure, background modality, and focus restoration verified |
| Theme switching | Menu and Settings select, persisted selection, device changes, explicit override, and blocked localStorage verified |
| Theme before app execution | Blocked the app JavaScript bundle and confirmed the stored dark theme/color-scheme was already applied by the head script |
| Contrast | Semantic body/action text pairs checked at 4.5:1 or higher in both themes; control boundaries checked at 3:1 or higher |
| Form components | Accessible names, labels, hint/error associations, blur validation, recovery, Enter submission, duplicate-submit prevention, loading label, disabled states, and checkbox keys verified in the isolated fixture |
| Menus/tooltips | Arrow/Home navigation, disabled-item skipping, Enter selection, Tab/Escape closure, focus/hover descriptions, hoverable tooltip content, and viewport-edge positioning verified |
| Toasts | Hover/focus pause, simulated document-hidden pause, remaining-time resume, explicit dismissal, persistent errors, and live status/alert roles verified |
| States and motion | Error retry callback and reduced-motion animation/transition durations verified |
| Runtime and network | No runtime exceptions, unexpected failed page requests, or external page requests; production share image served successfully |
| Visual review | Inspected landing light theme, desktop application dark theme, and mobile navigation screenshots |

The browser checks exposed a modal Tab-wrapping issue, which was fixed and verified. Menu and tooltip edge positioning were also improved. Initial test-harness issues (DOM serialization, native Enter event simulation, variable scope, and shorthand color parsing) were corrected before the final passing run. The fixture's Fast Refresh lint issue was resolved.

## Phase 2: modified files

| Area | Files |
| --- | --- |
| Design/routing/bootstrap | `web/src/index.css`, `web/src/App.tsx`, `web/src/main.tsx`, `web/index.html`, `web/public/theme.js` |
| Layouts | `web/src/layouts/PublicLayout.tsx`, `AppLayout.tsx`, `StudyLayout.tsx` |
| Shared navigation | `web/src/components/Navigation.tsx`, `PageHeading.tsx`, `RouteEffects.tsx`, `ThemeMenu.tsx` |
| UI primitives | `web/src/components/ui/Button.tsx`, `Fields.tsx`, `Dialog.tsx`, `Dropdown.tsx`, `Tooltip.tsx`, `Toast.tsx`, `States.tsx`, `README.md` |
| Providers | `web/src/context/ThemeProvider.tsx`, `theme-context.ts`, `ToastProvider.tsx`, `toast-context.ts` |
| Pages | `web/src/pages/LandingPage.tsx`, `AuthPage.tsx`, `DashboardPage.tsx`, `LibraryPage.tsx`, `CreateReviewerPage.tsx`, `StudyPage.tsx`, `StudySessionPage.tsx`, `FeatureShellPage.tsx`, `SettingsPage.tsx`, `NotFoundPage.tsx` |
| Assets | `web/public/favicon.svg`, `web/public/og-image.png` |
| Verification | `web/tests/browser.mjs`, `web/tests/fixtures/ui.html`, `web/tests/fixtures/ui.tsx`, `web/package.json` (test script only), `web/tsconfig.app.json` (fixture type-checking) |
| Documentation | `README.md`, `web/README.md`, `docs/plan.md`, `docs/design-guidelines.md`, `docs/progress.md` |
| Removed | Temporary `web/src/pages/HomePage.tsx`; now-unnecessary `.gitkeep` files in public/components/context/layouts |

## Phase 2: limits and remaining tasks

No known Phase 2 implementation errors remain. Automated browser coverage uses local Chrome; manual screen-reader, Safari/Firefox, physical-device, and hosted social-preview testing have not been performed. The hidden-tab toast check dispatches a simulated visibility change. These checks are not a full accessibility certification.

Run locally with `cd web` then `npm.cmd run dev`. No credentials or manual configuration are needed for this preview. A local Chromium installation is needed only to rerun `npm.cmd run test:browser`; set `KNOWIT_BROWSER` if it is not automatically found. Browser profiles and screenshots are under ignored `web/node_modules/.tmp/`.

Later phases must implement actual authentication, route protection, database migrations/RLS, real reviewer creation/storage, study sessions, dashboard data, planner functionality, progress/achievements, and account preferences. AI and mobile remain unstarted. Supabase configuration is still prepared but unused. There are no tables, account requests, or backend calls.

Phase 2 deferred hosting setup and deployment. Phase 2.2 now documents Cloudflare Pages’ default SPA fallback, production Open Graph configuration, and future public Supabase environment variables.

---

## Phase 1 historical record

The sections below record the completed initialization work and its state at that time; Phase 2 supersedes references to the temporary home and previously deferred UI/theme work.

## Inspected baseline

- Read root `AGENTS.md`; it is empty and provides no additional instructions.
- Inspected project-owned files/directories, package manifests/lockfiles, source assets, and installed dependency inventory before edits.
- Read all 12 development-plan PDF pages and all four design-guideline PDF pages. Converted requirements to readable Markdown; original PDFs retained.
- Existing app: React 19.3.1, Vite 8.4.0, TypeScript 6.0.3; all declared direct dependencies installed.
- Tools: Node 24.19.0, npm 11.17.0, Git 2.51.0 on Windows. Use `npm.cmd` because PowerShell blocks `npm.ps1` under the current execution policy.
- Root/docs Markdown files were empty; `shared/` and `supabase/` were empty; the root lockfile described no package. Git had only untracked project files.

## Implementation

- Configured Tailwind's Vite integration and replaced starter styles with restrained design tokens.
- Removed Vite demonstration content/assets and optional starter devtools packages.
- Established the plan's responsibility-based source directories using `.gitkeep` where empty.
- Added declarative React Router with a temporary home and unknown-route recovery.
- Added typed optional environment variables and a lazy Supabase client factory. No backend requests are made by the home page; missing credentials are supported.
- Added `.env.example`, root ignore rules, local development instructions, and complete planning/design documentation.
- Removed the unused root lockfile; npm remains scoped to `web/`.
- Enabled strict TypeScript checks in application and Vite configuration projects.

## Validation

All checks below ran on 2026-11-28:

| Check | Result |
| --- | --- |
| `npm.cmd ls --depth=0` | Passed; all direct dependencies present with no missing/invalid entries |
| Dependency installation audit | Zero reported vulnerabilities |
| `npm.cmd run typecheck` | Passed under strict TypeScript settings |
| `npm.cmd run lint` | Passed without warnings/errors |
| `npm.cmd run build` | Passed; Vite built 95 modules |
| Production home in isolated headless Chrome | Rendered without credentials; correct title and Tailwind computed styles |
| Responsive smoke check | No horizontal overflow at 1280px and 375px viewport widths |
| Direct unknown-route load | Rendered Page not found through the SPA fallback |
| Keyboard navigation | Tab focused Return home with visible outline; Enter returned to `/` |
| Browser runtime/network | No runtime exceptions, failed loads, or external requests |
| Supabase configuration smoke checks | Factory returned `null` for missing, partial, malformed, and unsupported-URL configuration |
| Ignore rules | Environment secrets, dependencies, and generated builds ignored; `.env.example` remains includable |
| Starter cleanup | No remaining starter asset or devtools references in application/configuration files |

Installed additions: React Router 8.5.3, Supabase JS 2.119.2, Tailwind CSS 4.3.5, and Tailwind Vite plugin 4.3.5. Existing React 19.3.1, Vite 8.4.0, and TypeScript 6.0.3 were retained. Removed the three optional Vite devtools packages.

Production output: HTML 0.57 kB; CSS 7.06 kB (2.32 kB gzip); JavaScript 257.61 kB (81.99 kB gzip). Build files and temporary browser smoke-test artifacts are ignored. Test servers and the isolated browser were stopped after verification.

No unresolved Phase 1 implementation errors were found. Browser checks are limited to local Chrome; no live Supabase connection or hosted deployment was tested. No additional test dependencies were installed.

## Deferred and manual work

No credentials are required for Phase 1. Later, populate `web/.env.local` with the Supabase project URL and public/publishable key, then restart Vite. Backend connectivity has not been tested.

Authentication, profiles/preferences, database schema/migrations/RLS, full navigation/layouts, dashboard, library, all study modes, scheduling, AI/imports, analytics, planner, and mobile had not started at the end of Phase 1. Dark mode and the 1200 x 630 sharing image were future design requirements. External service setup and deployment were deferred.

## File change inventory

- Documentation: `README.md`, `web/README.md`, `docs/plan.md`, `docs/design-guidelines.md`, `docs/progress.md`.
- Configuration: root `.gitignore`, `web/.env.example`, `web/package.json`, `web/package-lock.json`, `web/vite.config.ts`, `web/tsconfig.app.json`, `web/tsconfig.node.json`, `web/index.html`.
- Application: `web/src/main.tsx`, `web/src/App.tsx`, `web/src/index.css`, `web/src/pages/HomePage.tsx`, `web/src/pages/NotFoundPage.tsx`, `web/src/lib/supabase.ts`, `web/src/vite-env.d.ts`.
- Directory placeholders: `.gitkeep` in `shared/`, `supabase/`, `web/public/`, and the source directories `assets/`, `components/`, `layouts/`, `context/`, `hooks/`, `services/`, `utils/`, `types/`.
- Removed: unused root `package-lock.json`; redundant `web/.gitignore` (rules consolidated at root); `web/src/App.css`; starter `react.svg`, `vite.svg`, `hero.png`, `web/public/favicon.svg`, and `web/public/icons.svg`.
- Preserved: source PDFs, empty `AGENTS.md`, existing ESLint setup, root web TypeScript project references, and Git history/state. No files were staged, committed, or pushed.
