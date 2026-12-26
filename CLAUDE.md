# SecuriKin — Security Reporting Platform

Public-safety incident reporting and drone response platform for Kinshasa (DRC). The public submit
incident reports, coordinators triage them on an admin dashboard, and drone operators dispatch
simulated drones to incidents. It is split into three independent apps sharing one MySQL database.

## Business objectives
- Let the public report incidents quickly (minisecurikin).
- Give coordinators a live picture of incidents and personnel (securikin).
- Let operators dispatch and monitor drones to incidents (droneview).
- TODO: confirm — production/deployment goals; the apps are currently a local prototype.

## Stack
- Frontends: React 19, TypeScript ~5.8, Vite 6, Tailwind CSS 4, lucide-react, motion, Mapbox GL
  (loaded from CDN at runtime). Originally exported from Google AI Studio.
- Backends: Node.js, Express 4, `mysql2/promise`, plain JavaScript ES modules, nodemon for dev.
- Database: MySQL `securikin_db` (local XAMPP), shared by all three backends.

## Architecture
Three apps, each a `frontend/` (Vite, proxies `/api` to its backend) + `backend/` (Express):

| App | Audience | Frontend | Backend | API |
| --- | --- | --- | --- | --- |
| `securikin` | Admin / coordinators | 3000 | 5000 | `/api/users`, `/api/incidents` (GET, POST), `/api/reset` |
| `droneview` | Drone operators | 3001 | 5001 | `/api/drones`, `/api/missions`, `/api/incidents` (GET) |
| `minisecurikin` | Public | 3002 | 5002 | `/api/incidents` (POST) |

Details in `docs/ARCHITECTURE.md`; schema in `docs/DATABASE.md`.

## Key directories
| Path | Contents |
| --- | --- |
| `<app>/frontend/src/App.tsx` | App shell, navigation, data polling, session state |
| `<app>/frontend/src/components/` | Views (`*View.tsx`) |
| `<app>/frontend/src/types.ts`, `data.ts` | Shared types and static data (identical copies per app) |
| `<app>/backend/src/index.js` | Express entry point, route mounting |
| `<app>/backend/src/config/` | `db.js` (MySQL pool), `initDb.js` (DDL + seed on startup) |
| `<app>/backend/src/controllers/`, `routes/` | Request handlers and routers |
| `implementation_plan*.md`, `<app>/backend/implementation_plan.md`, `walkthrough.md` | Historical design plans |
| `docs/` | Project knowledge base |

## Commands
Run inside `<app>/frontend` or `<app>/backend`:
```
npm install                 # per app, frontend and backend separately
npm run dev                 # frontend: vite on its port; backend: nodemon src/index.js
npm run lint                # frontend only: tsc --noEmit
npm run build               # frontend only: vite build -> dist/
start_all.bat | start_all.ps1   # repo root: start all six processes in separate windows
```
`npm test` in `droneview/backend` runs the flight simulation tests; nothing else is covered yet — see `docs/TESTING.md`.

## Conventions
- **Duplicated code must stay in sync.** `backend/src/config/initDb.js`, `config/db.js`,
  `controllers/incidentController.js`, `frontend/src/components/LoginView.tsx`, `src/types.ts`,
  `src/data.ts` and `src/lib/mapbox.ts` are identical copies across apps. Change all copies together (or extract a shared
  package — see `docs/PROJECT_STATUS.md`).
- Backend: DB columns are `snake_case`; controllers map rows to `camelCase` for the frontend.
- Backend: use parameterised `pool.query(sql, [params])`; never interpolate request values.
- Frontend calls relative `/api/...` URLs only; the port mapping lives in each `vite.config.ts`.
- Do not modify the `DISABLE_HMR` / `watch` block in `vite.config.ts` (AI Studio requirement).

## Constraints
- The drone flight simulation (`setInterval` in `droneview/backend/src/controllers/missionController.js`)
  must run in **droneview only** — running it in more than one backend corrupts drone state.
- All backends share one database; a schema change affects all three apps.
- Secrets (DB credentials, `VITE_MAPBOX_ACCESS_TOKEN`) come from `.env` / `VITE_*` env vars, never source code.

## Definition of done (project-specific)
- `npm run lint` passes in every frontend touched.
- Duplicated files changed consistently across all apps.
- Verified in the running app(s), including cross-app flow when incidents/drones are affected.
- `docs/` updated (ARCHITECTURE for routes/ports, DATABASE for schema).

## Further documentation
- Overview: `docs/PROJECT_OVERVIEW.md`
- Architecture: `docs/ARCHITECTURE.md`
- Database: `docs/DATABASE.md`
- Development setup: `docs/DEVELOPMENT.md`
- Testing: `docs/TESTING.md`
- Decisions: `docs/DECISIONS.md`
- Status, known issues and next steps: `docs/PROJECT_STATUS.md`
