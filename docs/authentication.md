# Knowit authentication

Phase 4 adds Supabase Auth to Knowit's existing React SPA. The application is served on Cloudflare Pages. Supabase issues sessions, provisions profiles, and enforces database access. The original reviewer, study, and planner screens remain feature shells. The admin route verifies access before showing the Phase 4.1 placeholder.

## Local and production configuration

From the repository root on Windows:

```powershell
cd web
npm.cmd ci
# If .env.local does not exist:
Copy-Item .env.example .env.local
npm.cmd run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the same authorized project before starting Vite. Use the publishable browser key. Keep the Google client secret, Supabase secret and service-role keys, and database password out of Vite, the repository, and the browser. The landing page works without Supabase configuration. Auth forms show the configuration error and protected content stays closed. Local browser automation uses a loopback fixture. Use a disposable Supabase project for manual write testing if production test approval is unavailable.

| Setting | Value |
| --- | --- |
| Local site | `http://localhost:5173` |
| Production site and Supabase Site URL | `https://knowit-4zq.pages.dev` |
| Supabase project | `https://fhwyhveaqoftihaysonk.supabase.co` |
| Supabase Auth redirect allowlist | `http://localhost:5173/auth/callback` and `https://knowit-4zq.pages.dev/auth/callback` |
| Google OAuth authorized JavaScript origins | `http://localhost:5173` and `https://knowit-4zq.pages.dev` |
| Google OAuth authorized redirect URI | `https://fhwyhveaqoftihaysonk.supabase.co/auth/v1/callback` |
| Cloudflare build metadata | `KNOWIT_SITE_ORIGIN=https://knowit-4zq.pages.dev` |

Login and registration use **Continue with Google**, with Google's approved brand mark and Supabase's standard Google identity scopes. Review the provider setup under Supabase **Authentication → Sign In / Providers → Google**, including enabled status and the Web OAuth client credentials. Edit scopes or request consent changes only if they are needed. In Google Cloud, confirm the OAuth client's project and audience. A consent screen in testing mode may limit sign-in to configured test users. Verify publishing status before releasing to a broader audience. Supabase handles supported identity linking. Google email and profile data grant no Knowit privileges. [Supabase Google setup](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Google branding](https://developers.google.com/identity/branding-guidelines)

The public Auth endpoint reports Google enabled, and OAuth initiation redirects to Google. The live Cloudflare build serves the Phase 4 login and callback routes. The owner confirmed their production account setup and MFA enrollment. Verify the configured Site URL, redirect allowlist, SMTP and email templates in the dashboard if a hosted flow fails. [Hosted verification](progress.md#phase-4-hosted-verification)

Cloudflare keeps branch `main`, root `web`, build command `npm run build`, output `dist`, and the existing Node pin. Set the public variables for the intended environment. Keep the default SPA fallback and stable production callback URL. The production host served HTML for both `/` and `/auth/callback`; this confirms fallback only. [Deployment guide](deployment.md)

## Architecture and session lifecycle

The Supabase SDK owns persistent sessions and token refresh. `AuthProvider` subscribes once to session changes and resolves authorization through `account_access()`, followed by an owner-only profile read. Each response is tied to the current access token; pending requests are cancelled when the session changes. Authorization rechecks on token changes, visible-window focus, return to the visible tab, and about every 30 seconds while visible. Database policies enforce status immediately on requests. Configuration, network, missing profile, expired session, and suspended-account states have separate UI recovery paths.

The SDK uses PKCE with one explicit callback handler. It exchanges a single code using the SDK verifier, or verifies a supported email token hash of the expected type. Token-hash links require the user to confirm the action on the page. Cancellation and invalid or expired callbacks return actionable feedback. The app strips callback parameters from the address bar and processes the current callback once, including during React's development remount. Recovery comes from a successful SDK recovery exchange or token verification. A session-ID marker restores the reset screen for that verified session after refresh. The app stores no extra auth tokens, and query parameters alone cannot start a password reset. The only remembered login return paths are confined to the internal workspace or admin route. [Supabase PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) · [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates)

Sign out revokes the browser's current Supabase session with local scope and clears account state. Other devices remain signed in. Device theme and motion settings are preserved. The SDK can fall back to memory if browser storage is unavailable; persistent login and a PKCE verifier across a full navigation need functioning storage. For a browser that cannot preserve the PKCE verifier, retry with storage enabled. Changing or losing browser storage can end a session.

## Routes

| Route | Access and purpose |
| --- | --- |
| `/` | Public homepage |
| `/login`, `/register` | Guest-only credentials and Google OAuth |
| `/forgot-password`, `/auth/confirm` | Guest-only reset request and signup confirmation/resend |
| `/auth/callback` | Public entry that validates and completes supported Auth callbacks |
| `/reset-password` | Password form for a verified recovery session |
| `/auth/suspended` | Suspended account status, refresh, and sign-out |
| `/app`, `/app/library`, `/app/reviewers/new`, `/app/study`, `/app/study/session` | Active account study space and existing shells |
| `/app/planner`, `/app/bookmarks`, `/app/progress`, `/app/achievements`, `/app/settings` | Active account pages, including real profile settings |
| `/auth/mfa` | Active admin with insufficient assurance |
| `/admin` and its child routes | Active admin with database-confirmed AAL2. See [admin routes](admin.md#workspace-routes) |

## Email sign-up, confirmation, and recovery

Registration validates a display name, email, password, and confirmation. The app requires eight characters for new passwords and still applies any stronger Supabase rules. Review the live password policy under Auth providers before production acceptance. Login supports password visibility, unconfirmed email guidance, rate-limit and network feedback. The email forms use generic success messages and a 60-second resend cooldown. Registration sends only permitted display-name metadata. The Auth trigger alone creates the profile; roles always come from the database. Google may provide `name` or `full_name` without the permitted `display_name` field. Those users can set a display name in Settings.

With default templates using `{{ .ConfirmationURL }}`, open links in the browser and origin where you started the request, so PKCE can use its verifier. Both email flows use the same allowlisted callback as Google; no extra redirect URLs are required. For cross-device email links, the app also supports explicit token-hash templates. If you approve updating templates, use these destinations with the redirect passed by the client:

```html
<!-- Confirm signup -->
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=email">Confirm email</a>
<!-- Reset password -->
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>
```

Supabase's built-in SMTP is intended for restricted testing, including delivery constraints for project-team addresses and rate limits. The prior public signup fixture did not verify mail delivery. Use an authorized recipient to test the current service, or review a custom SMTP option if delivering to external addresses is required. Verify the sender domain, credentials, pricing, and appropriate quotas before approving any change. Keep confirmation enabled. Open one link at a time; used or expired links require a fresh request. If preview security scanners consume default links, consider the app's explicit confirmation screen with token-hash templates. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)

## Profile, suspension, and administrator access

Settings shows the account's email, creation date and sign-in methods when available, and saves validated names on the existing profile. RLS and column grants control the update. Theme, system mode, and the reduced-animation preference stay on the device to preserve the pre-render theme initialization and avoid account switching changing someone else's appearance. A missing profile can be retried; the browser does not insert a replacement.

Migration `20261128000400_admin_mfa.sql` adds a caller-only authorization RPC that works at AAL1 and for suspended users. It requires the signed JWT's AAL2 claim on the existing admin RLS path and keeps the status RPC's active-admin lock. Role assignment remains trusted SQL by exact Auth UUID. The original ownership and audit rules stay in force. A suspended user's authenticated session cannot read protected application rows. Restored users can refresh status and return to their workspace. [Database migration guide](database.md) · [Admin role assignment](admin.md#manually-assign-the-platform-owner-role)

Admin MFA uses Supabase TOTP enrollment, factor discovery, challenge and verification. Scan the QR in an authenticator or use the manual key. Keep the key private and protect your authenticator account. For later sign-ins use a current six-digit code. The SDK upgrades the token and Knowit revalidates access with the database. Sign out is available during setup and after verification. If you lose all factors, an authorized operator must verify ownership out of band and use supported Supabase factor management. [Supabase TOTP](https://supabase.com/docs/guides/auth/auth-mfa/totp)

## Deployment and manual verification

1. The linked production migration and its function and policy catalog have been verified. The Phase 4 frontend is live on Cloudflare and uses the linked project.
2. In Supabase and Google Cloud, verify the settings above. Confirm Google is enabled for the linked project before testing. Publish via the existing GitHub/Cloudflare Pages process only when authorized.
3. For Google, open `/login` at localhost and at the approved production origin. Choose **Continue with Google**, complete Google's UI yourself, and verify return to Knowit, profile access, and ordinary role. Repeat as a returning user. Cancel once and check feedback. Verify a hard refresh, sign-out and back navigation.
4. With approval for hosted test writes and emails, use `/register` with an authorized mailbox. Check the instructions, resend cooldown, and received confirmation link. Verify login before and after confirmation. Use **Forgot password**, open the email, reset the password, then sign in with the new password. Try a used reset link and verify rejection. Check no extra profile was created.
5. Follow the [owner role instructions](admin.md#manually-assign-the-platform-owner-role) only when you authorize promotion. Reload `/admin`, enroll a factor, enter the current code, then verify the admin page. Sign out and sign in again to test a returning challenge. Use an approved ordinary session to verify denial. Hosted AAL1/AAL2 database checks and fixture cleanup also require approval.
6. Verify responsive layouts, keyboard and screen-reader behavior, private route refresh, dark/light/system themes, and reduced motion on the deployed build. Run local regressions with `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`, and `npm.cmd run test:browser` from `web`. Run SQL suites against a disposable database with all four migrations.

Production MFA policies are deployed and the owner confirmed role assignment and enrollment. Email delivery and MFA recovery remain manual checks. Phase 4.1 production rollout has separate [acceptance checks](admin.md#phase-41-rollout-and-manual-checks).
