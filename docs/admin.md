# Knowit administration

Phase 4.1 adds Knowit’s administration workspace. It builds on the existing role, suspension, audit, and Supabase TOTP foundations. The Phase 4.1 migration and frontend have passed local checks and await production rollout.

## Roles and permissions

Knowit has exactly two application roles, `user` and `admin`. Every new Auth account gets an `active` `user` row through a database trigger. Existing accounts are backfilled as users when the additive migration runs. The trigger only reads the Auth user ID. Email, profile fields, and JWT metadata do not determine administrative privileges.

The separate Phase 3 profile correction creates the profile from the same Auth UUID. It writes only to `profiles`, so provisioning and backfill leave roles, suspension status, and audit records intact. The local signup test supplied metadata claiming admin privileges and a different account status. The database still assigned an active `user` role. [Profile provisioning](database.md#automatic-profile-provisioning)

| Capability | Active user | Active admin |
| --- | --- | --- |
| Personal profiles, reviewers, and study data | Own rows only | Own rows only |
| Platform announcements | Read published announcements within their visibility window | Read all, create, edit, publish, and archive |
| Account list | — | Read account ID, role, status, display name, email, primary provider, registration and last sign-in |
| Account suspension and restoration | — | Change ordinary accounts through the database RPC |
| System settings | — | Change maintenance mode, review stored feature flags |
| Administrative activity log | — | Read |
| Assign or revoke admin roles | — | Trusted database operation only, outside the app |

Anonymous visitors and suspended accounts cannot access protected table data. Suspension blocks subsequent database reads and writes even with a still-valid Auth token. Maintenance applies to ordinary workspace data and profile changes, while sign-in, an active account’s own profile lookup, and the admin MFA path remain available. Active AAL2 administrators can turn maintenance off in System settings.

## Database enforcement

Phase 4 adds an AAL2 requirement to the existing admin policies and status RPC. `account_access()` still lets a signed-in caller see their own role and status before MFA, including during suspension. Migration `20261128000400_admin_mfa.sql` is deployed. The owner confirmed production role assignment and MFA enrollment. [Hosted verification](progress.md#phase-4-hosted-verification)

- All four new tables enable RLS. The original eight tables retain their owner policies and gain a restrictive active-account policy on all commands. An admin has no exception for another person’s reviewers, answers, or progress. [PostgreSQL policies](https://www.postgresql.org/docs/current/sql-createpolicy.html)
- The database derives the caller from `auth.uid()` and resolves role and status from `user_roles`. Browser clients cannot write directly to that table. The `set_account_status(target_user_id, new_status)` RPC accepts only the target and proposed status. Its database implementation requires an active administrator and limits changes to existing ordinary accounts. The caller’s authorization row is locked during the operation. Repeating an already-applied status is a no-op.
- `knowit_private` is outside Supabase’s exposed schemas and must stay that way. Its security-definer functions use an empty `search_path` and schema-qualified relations. `authenticated` can execute the caller-only policy checks and status operation. `anon`, `PUBLIC`, and `service_role` have no execution grants on these routines. The public RPC is a security-invoker wrapper. The signup and audit trigger functions are unavailable for direct client execution. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [PostgreSQL function security](https://www.postgresql.org/docs/current/sql-createfunction.html)
- Auditing runs in the same transaction as each role, status, settings, or announcement change. The trigger derives the actor from `auth.uid()` when a user session is present. A trusted SQL change without a user session records `source = 'database'` and no actor UUID. The log stores the event, subject ID, timestamp, and narrow metadata. It excludes announcement bodies, raw settings values, and Auth metadata. Application roles cannot insert, edit, delete, or truncate audit records. The database owner remains a trusted operator.
- The Phase 4.1 public analytics and directory RPCs are security-invoker wrappers. Their private implementations check the signed caller's active admin role and AAL2 before reading any data. The directory returns only its documented account fields and aggregate learning counts. RLS still protects individual study records. The existing status RPC and RLS-protected announcement and settings writes still use the existing audit triggers.

## Manually assign the platform owner role

Before promoting the owner, verify that the MFA migration has been applied to the intended project and that the matching frontend is deployed. Promotion remains a separate trusted operation.

1. From Knowit's production login page, choose **Continue with Google** and select your intended owner account. In the linked project's **Authentication → Users**, verify the account email, Google identity provider, and recent sign-in, then copy the exact Auth UUID. Keep it local to the dashboard operation.
2. Open **SQL Editor** in the same project as an authorized database operator. Preview the matching row by substituting your UUID. It should be one `active` `user` row.

   ```sql
   select user_id, role, status
   from public.user_roles
   where user_id = 'REPLACE_WITH_YOUR_AUTH_USER_UUID'::uuid;
   ```

3. After verifying the UUID and project, run this update in the SQL Editor. It changes only the specified active ordinary account. Confirm that it returns one row with `role = 'admin'`. The audit trigger records the role change.

   ```sql
   update public.user_roles
   set role = 'admin'
   where user_id = 'REPLACE_WITH_YOUR_AUTH_USER_UUID'::uuid
     and role = 'user'
     and status = 'active'
   returning user_id, role, status;
   ```

4. Hard-refresh `/admin` to reload authorization. Choose **Set up an authenticator**, scan the QR code or enter the private setup key in your authenticator, then enter the current six-digit code. Confirm that `/admin` opens. Sign out and return to confirm the existing-factor challenge. With an approved ordinary account, verify that `/admin` shows access denied.
5. Keep recovery and demotion with a trusted operator. To demote, verify the same UUID, set `role = 'user'`, and require `role = 'admin'` in the `WHERE` clause. Use supported Supabase factor management for a lost authenticator after verifying the account owner's identity. [Authentication guide](authentication.md)

## Workspace routes

| Route | Purpose |
| --- | --- |
| `/admin` | Current account and learning totals, registration and completion trends, recent audit entries |
| `/admin/users`, `/admin/users/:userId` | Search and filter accounts, view account history and learning counts, suspend or restore ordinary accounts |
| `/admin/analytics` | Registration, reviewer, question, and completion trends and account status distribution |
| `/admin/announcements` | Draft, schedule, publish, and archive platform messages |
| `/admin/resources` | Measured database size and record counts, provider dashboard links, AI availability |
| `/admin/settings` | Enforced maintenance mode and read-only stored feature flags |
| `/admin/activity` | Search and filter immutable administrative activity records |

The reporting period uses UTC calendar days for 7 and 30 days, including today, and months for all time. Platform totals reflect existing rows. The sign-in count is based on each account’s last recorded sign-in. It measures sign-in recency. Account status remains a separate count. Database bytes measure the connected PostgreSQL database. Disk, network traffic, billing, and Cloudflare build usage are provider reports, which Knowit links to. [Supabase database size reference](https://supabase.com/docs/guides/platform/database-size)

Announcements can be edited, previewed, scheduled, published, returned to draft, and archived. Archival preserves history. Only published announcements within their visibility window appear in the signed-in workspace. The study session screen stays focused. Flags currently have no feature consumers and remain read-only in the UI. AI usage and limits remain deferred to AI integration.

## Phase 4.1 rollout and manual checks

1. Review `20261128000500_admin_workspace.sql`. From the repository root run `supabase migration list --remote` and `supabase db push --dry-run --remote`. The dry run should show only the Phase 4.1 migration. After separate approval, apply it with `supabase db push --remote` and verify the ledger. Publish the reviewed frontend through the existing Cloudflare Pages workflow after the migration. [Deployment configuration](deployment.md)
2. In a new session, visit `/admin` before and after entering MFA. Verify the redirect to MFA and that both Overview and direct links work after verification. Use an approved ordinary account to verify admin denial and the learning workspace.
3. Compare overview totals to authorized database counts and switch among the three reporting ranges. Verify directory search, filter, sort and pagination. With approved fixtures, suspend and restore an ordinary account and check its existing session and the audit trail.
4. Preview, publish, unpublish and archive an approved test announcement. Verify ordinary workspace visibility and audit entries. Test maintenance mode against an ordinary session in staging or an approved maintenance window, keep the AAL2 admin session available, and turn maintenance off afterward.
5. Verify the desktop and mobile menus, dark and system themes, reduced motion, and keyboard focus. Use the provider dashboards to confirm provider-reported usage when needed.

## Production verification

Read-only catalog checks found the expected role constraints and default, signup and audit triggers, restrictive suspension policy on all eight personal tables, admin policies on the four administrative tables, and effective table and column grants. The deployed status RPC wrapper is security invoker. Its private implementation and the other private routines matched the migration, including fixed empty search paths and execution privileges. The Data API rejected `knowit_private` and denied anonymous reads on the four administrative tables. Production has one settings row and no Auth accounts missing role rows. These checks neither reveal nor assign any account's role.

With explicit approval, two disposable production accounts authenticated through Supabase Auth. Both initially received `user`; one was promoted by trusted SQL after sign-in. Its existing session gained administrator permissions. The ordinary session could not list roles or audit records, promote itself, use the status RPC, or read system settings. The admin session could list the two fixture roles and read settings, but could not grant roles or suspend an admin. It could not read the other account's records in any of the eight private tables. Attempts by either account to edit or delete the other's reviewer affected zero rows.

The test admin created, published, and archived one clearly marked announcement. The ordinary account could read it only while published and could not create, edit, or delete announcements. The admin suspended and restored the ordinary account. Without changing its access token, the suspended session lost reads on all eight core tables and could not create a folder, update or delete its reviewer, or restore itself. After restoration, it could read its existing study answer again.

The database recorded six events for this fixture run. Actor attribution was verified before cleanup. Both app roles received permission denials when attempting to insert or update audit entries. Effective grants deny deletion and truncation. Cleanup left the six entries in place, and the Auth foreign key cleared the test admin actor UUID on account deletion. The entries retain their subject IDs and event metadata.

| Retained audit event | Count |
| --- | ---: |
| Trusted role change | 1 |
| Announcement created | 1 |
| Announcement updated (publish and archive) | 2 |
| Account suspended | 1 |
| Account restored | 1 |

The admin could read the system settings singleton and both sessions made a zero-row PATCH request against an unused ID. No test changed the live singleton, and its update timestamp matched after cleanup. The local admin suite still verifies settings changes and their audit trigger. No owner account was created or promoted. [Database findings and cleanup](database.md#verification-scope)

The profile correction passed local suspension, administrator isolation, and audit retention checks. Production verification confirmed the new trigger and both routines, including empty search paths and denial of direct execution to API roles. The approved signup fixture stayed an active `user` despite forged admin and suspension metadata. Deleting it left no associated Knowit administrative audit entry. The six earlier audit entries matched their recorded subjects and event counts. Phase 3.1 is complete within its documented scope, which covers actual settings writes locally and read-only and zero-row settings checks in production. [Current verification status](progress.md#automatic-profile-provisioning-correction)

See the database guide for the migration inventory and approval-controlled workflow. [Database guide](database.md#apply-migrations-to-supabase)
