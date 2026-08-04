# Implementation Plan - Split SecuriKin into Three Dedicated Apps

This plan outlines the architecture and execution steps to split the current monolithic **SecuriKin** platform into three separate, focused applications under three distinct folders:

1. **`droneview`**: Dedicated to drone pilots and operators. Contains telemetry views, live map tracking, payload HUD simulator, and mission control APIs.
2. **`securikin`** (Admin): Dedicated to public safety coordinators. Contains the analytics dashboard, personnel registry (user management), settings, and admin incident tracking.
3. **`minisecurikin`**: Dedicated to the general public. Contains public user sign-in and a simplified incident reporting/intake page.

All three applications will share the same underlying MySQL database (`securikin_db`) to maintain full interoperability and technical features (e.g., public reports submitted on `minisecurikin` will immediately appear on the `securikin` admin dashboard, and drones controlled via `droneview` will dispatch to those incidents).

---

## User Review Required

> [!IMPORTANT]
> **Database Coexistence & Shared State**:
> All three applications will connect to the same MySQL database (`securikin_db`). DDL checks and migrations will be preserved. Public reports on `minisecurikin` will write to the `incidents` table, which is polled/read by the admin `securikin` dashboard and the operator `droneview` app.
> 
> **Simulation Engine Placement**:
> The background loop simulating drone navigation, battery drain, and mission transitions will run in the `droneview/backend` daemon. Running it in only one backend prevents conflicts where multiple servers try to update the same drone coordinates simultaneously.
> 
> **Port Assignments**:
> To allow running all three apps concurrently on a single developer machine, we will assign distinct ports for their respective frontends and backends:
> - **`securikin` (Admin)**: Frontend port `3000` (proxies `/api` to Backend port `5000`)
> - **`droneview` (Drones)**: Frontend port `3001` (proxies `/api` to Backend port `5001`)
> - **`minisecurikin` (Public)**: Frontend port `3002` (proxies `/api` to Backend port `5002`)

---

## Proposed Changes

### Clean Workspace Restructuring

#### [DELETE] [drone](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/drone)
- Remove the empty `drone` directory at the root workspace to keep things tidy.

#### [NEW] [droneview](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/droneview)
- A new folder housing the drone operator application.

#### [NEW] [minisecurikin](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/minisecurikin)
- A new folder housing the public incident submission portal.

---

### 1. droneview (Drone Control & Telemetry Portal)

This app contains only features related to drone operations, flight tracking, and mission telemetry.

#### [NEW] [droneview/backend](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/droneview/backend)
- **Configuration (`package.json`, `.env`)**: Assign backend port `5001`.
- **Database Initialization (`src/config/initDb.js`)**: Keep table initialization queries for `stations`, `drones`, and `missions`.
- **Telemetry Simulation (`src/controllers/missionController.js`)**: Retain the flight simulation loop updating drone locations, speed, and battery.
- **Routes & Controllers**:
  - `src/routes/droneRoutes.js` and `src/routes/missionRoutes.js` are fully retained.
  - `src/routes/incidentRoutes.js` is reduced to a read-only endpoint (`GET /api/incidents`) so the operator map can display incidents.
  - `src/routes/userRoutes.js` is **deleted** (operators do not manage personnel).
- **Entry point (`src/index.js`)**: Set up middleware and run server on port `5001`.

#### [NEW] [droneview/frontend](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/droneview/frontend)
- **Configuration (`vite.config.ts`, `package.json`)**: Assign dev port `3001`. Proxy `/api` to `http://localhost:5001`.
- **Main View (`src/App.tsx`)**:
  - Set default `activeView` to `'drone-management'`.
  - Simplify navigation sidebar: show only "Drone Control" and "Support" options. Remove "Dashboard", "Incident Reporting", and "User Management" options.
  - Retain polling hooks fetching `/api/drones` and `/api/missions` telemetry.
- **Components (`src/components/`)**:
  - Keep `DroneManagementView.tsx` and `LoginView.tsx`.
  - **Delete** `DashboardView.tsx`, `UserManagementView.tsx`, and `IncidentReportingView.tsx` to optimize build size.

---

### 2. securikin (Admin Reporting & Analytics Platform)

This app is stripped of drone operational details, focusing strictly on analytics, personnel duty registry, and system settings.

#### [MODIFY] [securikin/backend](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend)
- **Configuration (`.env`)**: Retain port `5000`.
- **Routes & Controllers**:
  - Keep user routes (`src/routes/userRoutes.js`) and incident routes (`src/routes/incidentRoutes.js`).
  - **Delete** `src/routes/droneRoutes.js` and `src/routes/missionRoutes.js`.
  - **Delete** `src/controllers/droneController.js` and `src/controllers/missionController.js`.
- **Database Initializer (`src/config/initDb.js`)**: Simplify table verification checks (only need users and incidents verification).
- **Entry point (`src/index.js`)**: Remove references to drone/mission routes.

#### [MODIFY] [securikin/frontend](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/frontend)
- **Main View (`src/App.tsx`)**:
  - Remove drone/mission polling interval logic.
  - Remove "Drone Control" menu option from the desktop and mobile navigation layouts.
  - Remove launch mission and RTL handler hooks.
- **Components (`src/components/`)**:
  - **Delete** `DroneManagementView.tsx`.
  - Keep `DashboardView.tsx`, `IncidentReportingView.tsx`, `UserManagementView.tsx`, and `LoginView.tsx`.

---

### 3. minisecurikin (Public Intake Portal)

A streamlined guest client containing only sign-in and the incident report submission page.

#### [NEW] [minisecurikin/backend](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/minisecurikin/backend)
- **Configuration (`package.json`, `.env`)**: Assign port `5002`.
- **Routes & Controllers**:
  - Only retain a write-only incident route (`POST /api/incidents`) and associated controller functions in `src/controllers/incidentController.js`.
  - **Delete** user management, drone control, and mission endpoints.
- **Entry point (`src/index.js`)**: Mount only the incident creation API.

#### [NEW] [minisecurikin/frontend](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/minisecurikin/frontend)
- **Configuration (`vite.config.ts`, `package.json`)**: Assign dev port `3002`. Proxy `/api` to `http://localhost:5002`.
- **Main View (`src/App.tsx`)**:
  - Default view is set to `'incident-reporting'`.
  - Remove sidebar panel entirely (public users do not navigate between admin tabs).
  - The main page will render a header title ("SecuriKin Public Portal"), the `IncidentReportingView` form, and a simplified footer.
- **Components (`src/components/`)**:
  - Keep `IncidentReportingView.tsx` and `LoginView.tsx`.
  - **Delete** `DashboardView.tsx`, `UserManagementView.tsx`, and `DroneManagementView.tsx`.

---

## Verification Plan

### Automated Verification
- Run typescript validation (`npm run lint` / `tsc --noEmit`) inside each of the three frontends (`securikin/frontend`, `droneview/frontend`, and `minisecurikin/frontend`) to ensure type-safety.

### Manual Verification
1. **Database Setup**: Start the MySQL server and verify the database `securikin_db` is configured.
2. **Concurrent Bootstrapping**:
   - Run backend & frontend for **`securikin`** (Ports 5000/3000).
   - Run backend & frontend for **`droneview`** (Ports 5001/3001).
   - Run backend & frontend for **`minisecurikin`** (Ports 5002/3002).
3. **End-to-End Interoperability Test**:
   - Open public portal at `http://localhost:3002`, sign in, and report a high-severity incident (e.g., Kuluna activity in Limete).
   - Open admin dashboard at `http://localhost:3000`. Confirm the newly reported incident displays instantly in the metrics and map tracking list.
   - Open drone control hub at `http://localhost:3001`. Confirm the incident is loaded on the map. Trigger a drone dispatch mission to this incident.
   - Confirm the live drone takes off, flies along the geofenced path, and its status changes dynamically in the shared database.
