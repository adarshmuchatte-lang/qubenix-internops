# Verification Report — Qubenix InternOps

Date: 8 December 2026

## Checks completed in this workspace

| Check | Result | Notes |
|---|---|---|
| Backend JavaScript syntax | PASS | `node --check` run across all backend `.js` files. |
| Frontend JavaScript/JSX parse | PASS | TypeScript's transpiler parsed all 12 frontend JS/JSX files with React JSX enabled. This is a syntax check, not a dependency-aware production build. |
| CSS parse | PASS | `tinycss2` parsed 571 top-level rules with zero parse errors. |
| Archive/source inspection | PASS | Source files, environment examples, README, demo guide, interview notes and checklist are present. |
| Dependency installation | BLOCKED | `npm install` could not reach `registry.npmjs.org` because DNS resolution returned `EAI_AGAIN`. |
| Backend API test suite | NOT RUN TO COMPLETION | `npm test` could not load `dotenv` because dependencies could not be installed. |
| Frontend production build | NOT RUN TO COMPLETION | `npm run build` could not locate `vite` because frontend dependencies are not installed. |
| Database end-to-end flow | NOT VERIFIED HERE | Requires installed backend dependencies and a running MongoDB instance. |
| Live deployment | NOT PERFORMED | No deployment credentials or hosting project were supplied. |

## Changes included in this version

- Escaped free-text search before building MongoDB regular expressions and capped query length.
- Restricted task submission links to HTTP/HTTPS URLs.
- Preserved earlier submission attempts, links, statuses and reviewer feedback when an intern resubmits.
- Added submission history views to the admin review modal and intern workspace.
- Added a working account menu and `Ctrl+K` / `Cmd+K` search shortcut.
- Recovered safely if the browser contains malformed session JSON or a token-only session object.
- Avoided selecting password hashes in authentication middleware when they are not needed.
- Made production demo seeding opt-in and required custom production demo credentials when that opt-in is used.

## Required local verification before submission

1. Install backend and frontend packages with `npm install` in each folder.
2. Configure `backend/.env` and start a local MongoDB instance or use a dedicated MongoDB Atlas database.
3. Run `npm run seed` from `backend` for local development data.
4. Start the backend with `npm run dev` and the frontend with `npm run dev` in separate terminals.
5. Run `npm test` in `backend` and `npm run build` in `frontend`.
6. Test the complete administrator-to-intern submission-and-review workflow using both roles, and verify authorization boundaries.
7. Deploy only after the build and workflow tests pass; do not treat a local syntax check as proof that the application runs end to end.
