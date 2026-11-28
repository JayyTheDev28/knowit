# Knowit development progress

Updated: 2026-11-28 (Asia/Shanghai).

## Current scope

Phase 1, Phase 2, and Phase 2.1 are complete within their requested scopes. Phase 2.1 closes with branding, visual refinement, and motion. Phase 3, authentication, database work, real reviewer data and study sessions, AI, and mobile remain planned.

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

The browser suite is a local Chromium check. Manual screen-reader, Safari, Firefox, physical-device, and hosted sharing-preview verification remain outstanding. Overlay exits use progressive CSS support where available, with immediate dismissal as the fallback. Add the absolute Open Graph image URL when the public host is assigned.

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

Before eventual hosting, configure the SPA fallback and public Supabase environment variables when needed, use an absolute Open Graph image URL on the final host, and verify deployed behavior. No service setup, deployment, commit, or push was performed.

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

Authentication, profiles/preferences, database schema/migrations/RLS, full navigation/layouts, dashboard, library, all study modes, scheduling, AI/imports, analytics, planner, and mobile have not started. Dark mode and the 1200 x 630 sharing image are retained future design requirements. No database tables, mobile app, external Supabase/Render/GitHub setup, deployment, commits, or pushes are performed.

## File change inventory

- Documentation: `README.md`, `web/README.md`, `docs/plan.md`, `docs/design-guidelines.md`, `docs/progress.md`.
- Configuration: root `.gitignore`, `web/.env.example`, `web/package.json`, `web/package-lock.json`, `web/vite.config.ts`, `web/tsconfig.app.json`, `web/tsconfig.node.json`, `web/index.html`.
- Application: `web/src/main.tsx`, `web/src/App.tsx`, `web/src/index.css`, `web/src/pages/HomePage.tsx`, `web/src/pages/NotFoundPage.tsx`, `web/src/lib/supabase.ts`, `web/src/vite-env.d.ts`.
- Directory placeholders: `.gitkeep` in `shared/`, `supabase/`, `web/public/`, and the source directories `assets/`, `components/`, `layouts/`, `context/`, `hooks/`, `services/`, `utils/`, `types/`.
- Removed: unused root `package-lock.json`; redundant `web/.gitignore` (rules consolidated at root); `web/src/App.css`; starter `react.svg`, `vite.svg`, `hero.png`, `web/public/favicon.svg`, and `web/public/icons.svg`.
- Preserved: source PDFs, empty `AGENTS.md`, existing ESLint setup, root web TypeScript project references, and Git history/state. No files were staged, committed, or pushed.
