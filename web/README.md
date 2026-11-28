# Knowit web

React, TypeScript, Vite, Tailwind CSS, and React Router. Supabase client configuration is prepared for later backend work.

See the [project README](../README.md) for setup, environment variables, commands, and directory responsibilities, and the [progress log](../docs/progress.md) for current scope and validation.

From this directory, run `npm.cmd ci` and `npm.cmd run dev`. No credentials are needed for the Phase 2 preview. Routes include the landing, account shells, and the application area under `/app`.

Run `npm.cmd run typecheck`, `npm.cmd run lint`, and `npm.cmd run build`. After building, `npm.cmd run test:browser` verifies responsive layouts, themes, keyboard behavior, and shared components using an installed Chromium browser without adding dependencies. See the [UI component guide](src/components/ui/README.md) for component contracts.
