# Knowit

Knowit is a personal reviewer and study companion. The product is planned for a responsive website first and an Android app later, with one shared Supabase backend.

Knowit includes the official logo, a public landing page, light, dark, and device themes, responsive layouts, a focused study layout, accessible controls, and optional motion. Phase 4 introduces Supabase authentication, protected routes, profile settings, and administrator MFA. Phase 5 adds a personal library, folders, an autosaving reviewer editor and question bookmarks. Phase 6 adds interactive study sessions, saved results and mistake review.

## Local development

Use Node.js 24 and npm. `web/.node-version` pins 24.19.0 for Cloudflare Pages and compatible local version managers. This setup was inspected with npm 11.17.0 and Git 2.51.0 on Windows. Run package commands inside `web/`.

```powershell
cd web
npm.cmd ci
npm.cmd run dev
```

Open the address printed by Vite, normally <http://localhost:5173>. On macOS/Linux, or where PowerShell permits `npm.ps1`, use `npm` instead of `npm.cmd`. Using `npm.cmd` on Windows avoids changing the system execution policy.

No environment file or backend account is required to use the landing page, study example, and theme selection. Email and Google sign-in and the protected workspace require a configured Supabase project and the Phase 4 migration. The editor requires the Phase 5 reviewer transaction migration. Study sessions require the Phase 6 study migration. Smart Learn uses the Phase 7 schedule. Progress and Achievements depend on the Phase 8 analytics migration. See docs/database.md for rollout instructions.

## Optional backend configuration

To configure a Supabase project, copy the template from inside `web/` if `.env.local` does not already exist:

```powershell
Copy-Item .env.example .env.local
```

Set `VITE_SUPABASE_URL` to your project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to its public/publishable client key. A legacy public anon key also works in this key field. Restart Vite after editing environment variables. Do not use service-role keys, secret keys, database passwords, or Gemini credentials in the browser: Vite embeds `VITE_` values in the built app.

`src/lib/supabase.ts` caches the browser client with PKCE and SDK session persistence. Vite refuses unsupported or privileged key formats before bundling. Run `npm.cmd run check:supabase` for a read-only connectivity check. See the [authentication guide](docs/authentication.md) for OAuth, email, MFA and manual verification, and the [database guide](docs/database.md) for migration approvals.

## Verification and production build

Run these from `web/`:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

`build` runs TypeScript and emits the static application into `web/dist/`. `preview` serves that output locally for verification.

Run `npm.cmd run test:browser` after building for the dependency-free Chromium browser checks. Chrome/Edge is detected on Windows; Linux Chromium/Chrome is also detected, or set `KNOWIT_BROWSER` to the installed browser executable. The runner temporarily uses ports 4173 and 5174, an isolated browser profile, and ignored files under `node_modules/.tmp/`. It stops its servers and browser at completion. The UI fixture is available only through the development server at `/tests/fixtures/ui.html`; it is not included in the production build or application navigation.

## Hosting

Cloudflare Pages Free hosts the static frontend. The Git-connected `knowit` project uses `main`, React (Vite), root `web`, build command `npm run build`, and output `dist`. The build uses Pages’ default SPA fallback and caching. Supabase will provide the backend and PostgreSQL database in a later phase. [Cloudflare React deployment guide](https://developers.cloudflare.com/pages/framework-guides/deploy-a-react-site/)

After confirming the actual production origin, set `KNOWIT_SITE_ORIGIN` in Cloudflare’s Production environment and rebuild to emit absolute Open Graph URLs. The first build works without this value or Supabase credentials. Follow the manual GitHub connection, preview, verification, and rollback steps in the [deployment guide](docs/deployment.md).

## Routes and local preferences

| Route | Page |
| --- | --- |
| `/` | Landing page and illustrative recall example |
| `/login`, `/register` | Disabled account form shells |
| `/app` | Dashboard with recent reviewers and library totals |
| `/app/library` | Personal reviewers and folders |
| `/app/reviewers/new` | Create a reviewer |
| `/app/reviewers/:id` | Edit details, sections and questions or preview study material |
| `/app/study` | Session setup and recent sessions |
| `/app/study/session` | Focused session or results, identified by the `id` query parameter |
| `/app/planner` | Study planner shell |
| `/app/bookmarks` | Bookmarked questions |
| `/app/progress` | Progress shell |
| `/app/achievements` | Achievements shell |
| `/app/settings` | Working local theme preference; account preferences deferred |

Theme preference is stored under `knowit-theme` as `light`, `dark`, or `system`. System follows device changes. The “Reduce animations” checkbox stores a local preference under `knowit-motion`, in addition to honoring the device’s reduced-motion setting. Storage failures retain the selection for the current page session. Shared component contracts and accessibility conventions are documented in the [UI component guide](web/src/components/ui/README.md).

## Structure

```text
web/
  public/          Brand assets, blocking theme script, share image
  src/
    assets/        Imported assets
    components/    Navigation helpers and foundational UI
    layouts/       Public, application, and focused-study layouts
    pages/         Route pages
    context/       Theme and toast providers
    hooks/         Reusable React hooks
    services/      Future data access
    styles/        Shared motion tokens and interaction styles
    utils/         Pure utilities
    types/         Application types
    lib/           External client configuration
    App.tsx        Route definitions
    main.tsx       React and router entry point
    index.css      Tailwind import and base design tokens
  tests/           Browser checks and isolated development fixture
shared/            Reserved for later shared TypeScript code
supabase/          PostgreSQL migrations and local isolation checks
docs/              Source PDFs, readable requirements, actual progress
```

Empty directories contain `.gitkeep` placeholders. Add implementations as needed; do not add abstraction layers or package/workspace tooling in advance. Mobile is intentionally not initialized.

## Project references

- [Development plan](docs/plan.md): complete product roadmap transcribed from the source PDF, with the current implementation boundary.
- [Design guidelines](docs/design-guidelines.md): all source design rules and accessibility constraints.
- [Progress](docs/progress.md): implementation status, checks, limitations, and deferred work.
- [Deployment](docs/deployment.md): Cloudflare Pages setup and hosted verification.
- [Database](docs/database.md): Phase 3 schema, RLS, and Supabase setup.
- [Tailwind Vite integration](https://tailwindcss.com/docs/installation/using-vite), [React Router declarative setup](https://reactrouter.com/start/declarative/installation), and [Supabase client setup](https://supabase.com/docs/reference/javascript/initializing): official implementation references.

Phase 2.2 covers local deployment preparation. The first Cloudflare Pages deploy and hosted verification are manual steps.
