# Deploy Knowit to Cloudflare Pages

Cloudflare Pages Free hosts Knowit’s static React frontend. Supabase provides Auth and PostgreSQL. The public landing page can build and run without a configured project. Phase 4 publishing and hosted sign-in verification are manual.

## Cloudflare Pages settings

| Setting | Value |
| --- | --- |
| Provider and plan | Cloudflare Pages Free |
| Project name | `knowit` |
| Source | Existing Knowit GitHub repository |
| Production branch | `main`, the current repository branch. Use a different branch only if it is the actual release branch |
| Framework preset | React (Vite) |
| Root directory | `web` |
| Build command | `npm run build` |
| Build output directory | `dist` (relative to `web`) |
| Build runtime | Node.js `24.19.0`, pinned in `web/.node-version` |

Pages installs dependencies from the web package before running the build. The build runs TypeScript and Vite and publishes `web/dist/` at the site root. The repository includes `web/package-lock.json`. Select the Pages Git workflow in the dashboard and keep the build and caching defaults. [Cloudflare build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Build image and Node version](https://developers.cloudflare.com/pages/configuration/build-image/) · [Free plan limits](https://developers.cloudflare.com/pages/platform/limits/)

The artifact contains a root `index.html` and no root `404.html`. Pages serves existing assets directly and falls back to `index.html` for unmatched paths, so React Router handles direct navigation and refreshes. The app’s own “Page not found” screen handles unknown client routes. These routes can return HTTP 200 because the host served the SPA shell. Keep the default fallback and omit a catch-all `_redirects` rule or custom cache rule. [Cloudflare SPA and caching behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/)

## First production deployment

1. Review the changes and make them available on the GitHub production branch through your normal commit and merge process. This checkout already has a GitHub remote and uses `main`. The Cloudflare build reads the remote branch, so local changes must reach that branch before they appear in a deployment.
2. In the [Cloudflare dashboard](https://dash.cloudflare.com/), open **Workers & Pages → Create application → Pages → Import an existing Git repository** (also shown as **Connect to Git**).
3. Connect GitHub. Authorize the Cloudflare integration for the account or organization that owns Knowit and grant it access to the Knowit repository. Select that repository and continue to build setup. [Cloudflare GitHub integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
4. Enter the settings above. In particular, set **Root directory** to `web` and **Build output directory** to `dist`. Use the Free plan. Set the production public Supabase variables and `KNOWIT_SITE_ORIGIN` as described below.
5. Select **Save and Deploy**. Open **Deployments**, check the build log and source commit, and open the actual production alias from the dashboard. Use the project’s stable production URL, which may differ from its requested name. [Cloudflare first-deploy workflow](https://developers.cloudflare.com/pages/get-started/git-integration/)
6. If you deployed before confirming the domain, open **Settings → Variables and Secrets**, select **Production**, and add `KNOWIT_SITE_ORIGIN` with the stable HTTPS origin shown in the dashboard. Rebuild the production deployment from **Deployments** using **Retry deployment** if available, or publish the next approved commit on the production branch. Environment changes take effect in the next build.
7. Run the hosted checklist below on the production alias. Record the origin and deployment commit in the progress log after verification.

## Preview workflow

1. Push a feature branch covered by the project’s preview branch controls. Open a pull request into `main` and follow its Cloudflare status or the Pages **Deployments** list.
2. Test the unique preview deployment URL for the exact commit under review. The branch alias can move as later commits build. Preview branches leave the production alias on its current deployment.
3. Use previews for route, theme, and interaction review before merging into `main`. Preview URLs are public by default. Keep production secrets and live user data out of preview builds. [Cloudflare preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

## Environment variables

Configure variables under the intended **Production** or **Preview** environment in **Settings → Variables and Secrets**. Build-time values take effect on the next deployment.

| Variable | Where and when | Value |
| --- | --- | --- |
| `KNOWIT_SITE_ORIGIN` | Production after the stable domain is verified. Leave blank for local and routine preview builds | The site’s HTTPS origin with no path, query, or fragment. The build emits absolute `og:image` and `og:url` tags in the initial HTML. With no value the HTML keeps `/og-image.png` for local verification |
| `VITE_SUPABASE_URL` | Required for authentication | Supabase project HTTPS origin |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Required for authentication | The project's publishable browser key, or its legacy public anon key |

Phase 3 provides a read-only connectivity check and the database migration workflow. [Database guide](database.md)

Local development can copy `web/.env.example` to `web/.env.local`. The template stays in Git and real environment files stay ignored. `VITE_` values are public in the browser bundle, even when entered as secrets on a build platform. Keep service-role and secret keys, database passwords, and third-party tokens out of frontend variables, Git, and build logs. Use a separate test Supabase project for previews when backend work begins. [Vite environment variables and modes](https://vite.dev/guide/env-and-mode) · [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)

## Supabase authentication redirects

In Supabase **Authentication → URL Configuration**, verify **Site URL** is `https://knowit-4zq.pages.dev` and the redirect allowlist includes exactly the intended callbacks `https://knowit-4zq.pages.dev/auth/callback` and `http://localhost:5173/auth/callback`. Google, email verification, and recovery all use that path. Use a separate test project with exact trusted callback URLs for previews. Keep the production compile-time `KNOWIT_SITE_ORIGIN` set to `https://knowit-4zq.pages.dev`. Before publishing Phase 4, approve and apply the MFA migration, verify the Google provider and email settings, and add both public Supabase variables for the production build. [Authentication setup](authentication.md) · [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Repository is absent from setup | Check the Cloudflare GitHub app’s repository access and any organization approval. Confirm you authorized the account with access to Knowit |
| Build cannot find `package.json` or output | Confirm the remote commit contains `web/package.json` and `web/package-lock.json`. Set root `web`, `npm run build`, and output `dist` |
| Node engine error | Verify the remote commit contains `web/.node-version` and check the installed version in the log. Correct any conflicting `NODE_VERSION` dashboard override to `24.19.0` |
| Deep URL fails after a refresh | Confirm the project serves the full `dist/` artifact, no top-level `404.html` was published, and React Router defines the route. Check the build and router before adding redirects |
| Blank page, missing icon, or flash on refresh | In the Network tab, check that the requested JS, CSS, SVG, and `/theme.js` return asset content and appropriate MIME types. An HTML response to an asset request can mean Pages used SPA fallback for a missing file |
| Sharing card is missing or points to a preview URL | Inspect the raw production HTML. Confirm `KNOWIT_SITE_ORIGIN` is a valid stable HTTPS origin in Production, rebuild, and fetch the absolute PNG URL directly. Ask the sharing platform to refresh its preview after correcting the tags |
| Preview workspace has no Supabase connection | The preview UI can run without a session. For API connectivity, verify the intended public project URL and key with `npm.cmd run check:supabase` from `web/`. Cloudflare variable changes take effect on rebuild |

## Rollback

1. In **Workers & Pages → knowit → Deployments**, identify the previous successful production build and confirm its commit.
2. Open its actions menu, choose **Rollback to this deployment**, and confirm. A retained successful production deployment is eligible. Preview deployments cannot serve as rollback targets.
3. Recheck the production alias and the checklist below. Record the rollback target. Fix or revert the source change through a reviewed GitHub change so the next production build has the intended code and configuration. A frontend rollback does not revert the Git branch or future Supabase data. [Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)

## Hosted verification checklist

- [ ] Confirm the production build succeeded on the intended commit and the stable alias serves Knowit over HTTPS.
- [ ] In a fresh tab, open `/`, `/login`, and `/auth/callback` and confirm the SPA renders. Open `/app/library`, `/app/settings`, and `/app/study/session` and confirm they require login. Repeat as an approved signed-in user and hard-refresh each destination. Try an unknown path to verify the app’s fallback screen.
- [ ] In Network, verify the built JS and CSS, `/theme.js`, `/brand/knowit-logo.svg`, `/brand/knowit-logo.png`, and `/og-image.png` load as their expected asset types. Check logo transparency and the tab favicon in both themes.
- [ ] Inspect the raw HTML for the absolute production `og:url` and `og:image`. Fetch the 1200 × 630 PNG directly and verify the actual sharing card with a public URL.
- [ ] Check desktop and mobile layouts, keyboard focus, theme persistence across refreshes, and the early theme script. Confirm the approved animations work and that OS and app reduced-motion settings suppress them.
- [ ] Confirm the preview works with no Supabase credentials or backend calls. Once backend integration is implemented, verify it and authentication redirects separately.
- [ ] Verify a GitHub branch preview against the intended commit and confirm it leaves the production alias intact.
- [ ] Perform outstanding manual screen-reader, Safari, Firefox, and physical-device checks.
