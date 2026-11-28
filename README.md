# Knowit

Knowit is a personal reviewer and study companion. The product is planned for a responsive website first and an Android app later, with one shared Supabase backend.

The preview includes the official Knowit logo, a landing page, light, dark, and device themes, responsive layouts, a focused study layout, accessible controls, and optional motion. Phase 2.2 prepares the static frontend for Cloudflare Pages. Authentication, database work, reviewer persistence, study tools, AI, and mobile remain planned. The application routes are openly accessible previews.

## Local development

Use Node.js 24 and npm. `web/.node-version` pins 24.19.0 for Cloudflare Pages and compatible local version managers. This setup was inspected with npm 11.17.0 and Git 2.51.0 on Windows. Run package commands inside `web/`.

```powershell
cd web
npm.cmd ci
npm.cmd run dev
```

Open the address printed by Vite, normally <http://localhost:5173>. On macOS/Linux, or where PowerShell permits `npm.ps1`, use `npm` instead of `npm.cmd`. Using `npm.cmd` on Windows avoids changing the system execution policy.

No environment file or backend account is required to explore the preview. Navigation, the landing example, and theme selection work. Account and reviewer forms are intentionally disabled and do not accept or send data.

## Optional backend configuration

When backend development begins, copy the template from inside `web/`:

```powershell
Copy-Item .env.example .env.local
```

Set `VITE_SUPABASE_URL` to your project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to its public/publishable client key. A legacy public anon key also works in this key field. Restart Vite after editing environment variables. Do not use service-role keys, secret keys, database passwords, or Gemini credentials in the browser: Vite embeds `VITE_` values in the built app.

`src/lib/supabase.ts` exposes `getSupabaseClient()`. It returns `null` when configuration is absent, incomplete, or the URL is malformed; otherwise it creates and caches a client on first use. The preview never calls it and makes no backend requests. Configuration alone does not verify connectivity, permissions, or the validity of a key. Future backend features must handle the unconfigured state and add authenticated access with RLS before using private records.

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
| `/app` | Dashboard shell |
| `/app/library` | Library shell |
| `/app/reviewers/new` | Disabled editor shell |
| `/app/study` | Study shell |
| `/app/study/session` | Focused study layout preview |
| `/app/planner` | Study planner shell |
| `/app/bookmarks` | Bookmarks shell |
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
supabase/          Reserved; no schema or functions yet
docs/              Source PDFs, readable requirements, actual progress
```

Empty directories contain `.gitkeep` placeholders. Add implementations as needed; do not add abstraction layers or package/workspace tooling in advance. Mobile is intentionally not initialized.

## Project references

- [Development plan](docs/plan.md): complete product roadmap transcribed from the source PDF, with the current implementation boundary.
- [Design guidelines](docs/design-guidelines.md): all source design rules and accessibility constraints.
- [Progress](docs/progress.md): implementation status, checks, limitations, and deferred work.
- [Deployment](docs/deployment.md): Cloudflare Pages setup and hosted verification.
- [Tailwind Vite integration](https://tailwindcss.com/docs/installation/using-vite), [React Router declarative setup](https://reactrouter.com/start/declarative/installation), and [Supabase client setup](https://supabase.com/docs/reference/javascript/initializing): official implementation references.

Phase 2.2 covers local deployment preparation. The first Cloudflare Pages deploy and hosted verification are manual steps.
