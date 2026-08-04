# Implementation Plan - SecuriKin Drone Response Module

This plan details the full-stack implementation to integrate the SECURIKIN Drone Response Module. We will introduce a new database schema for drones, launchpad police stations, and flight missions, implement backend routes and route-planning algorithms (with restricted airspace geofencing), and build a high-fidelity frontend control dashboard containing a real-time Leaflet map tracker, simulated telemetry data feeds, and an animated camera payload HUD (WebRTC simulator).

---

## User Review Required

> [!IMPORTANT]
> **Database Table Initialization**:
> The backend will automatically verify and create the required tables (`stations`, `drones`, `missions`) on startup if they do not exist. It will also auto-seed them with the initial station coordinates and drone fleet inventory to make testing seamless.
> 
> **Airspace Geofencing**:
> We will define two circular restricted no-fly zones (NFZs) in Kinshasa:
> 1. **Ndjili Airport Airspace** (East Kinshasa): radius ~3000m.
> 2. **Gombe Presidential Palace Zone** (North-West Kinshasa): radius ~1000m.
> The backend path-planner will run a simple obstacle-bypass algorithm to route waypoints around these zones, outputting a safe flight plan.

---

## Proposed Changes

### Database & Backend

#### [MODIFY] [db.js](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend/src/config/db.js)
- Extend the database connection setup to call an initialization script that verifies/creates the database tables and seeds them if empty.

#### [NEW] [initDb.js](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend/src/config/initDb.js)
- Define and execute DDL queries for `stations`, `drones`, and `missions`.
- Seed stations:
  - `PS-GOMBE-03` (Gombe Precinct 3): `-4.3127`, `15.3150`
  - `PS-LINGWALA-01` (Lingwala Precinct 1): `-4.3260`, `15.2990`
  - `PS-LIMETE-02` (Limete Precinct 2): `-4.3460`, `15.3180`
- Seed drones:
  - `DRN-01` (Kinshasa Alpha)
  - `DRN-02` (Kinshasa Beta)
  - `DRN-03` (Kinshasa Gamma)

#### [NEW] [droneController.js](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend/src/controllers/droneController.js)
- `getDrones`: Query and return all drones and their current real-time telemetry.

#### [NEW] [missionController.js](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend/src/controllers/missionController.js)
- `getMissions`: Retrieve past and active missions.
- `createMission`: Create a new mission and dispatch a drone. It will:
  - Fetch target incident coordinates and station coordinates.
  - Calculate route waypoints that bypass restricted no-fly zone coordinates (Ndjili Airport and Presidential Palace).
  - Insert mission record with status `QUEUED`.
  - Update targeted incident status to `Units Responding`.
- `triggerRTL`: Force a manual Return-to-Launch for a running mission.
- **Flight Simulation Engine**:
  - Implement a background loop (1s interval) that simulates real-time MAVLink telemetry updates:
    - Step-by-step waypoint navigation (moving `latitude` and `longitude`).
    - Altitude rising to 70m during flight, and speed scaling up to 12m/s.
    - Battery drain (drops by 1% per second).
    - Status transitions: `QUEUED` -> `LAUNCHING` -> `ENROUTE` -> `ON_SCENE` (holds for 15s) -> `RETURNING` -> `LANDING` -> `DOCKED` / `IDLE`.
    - Auto-RTL safety triggers when battery falls below 30%.

#### [NEW] [droneRoutes.js](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend/src/routes/droneRoutes.js)
- `GET /` -> `getDrones`

#### [NEW] [missionRoutes.js](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend/src/routes/missionRoutes.js)
- `GET /` -> `getMissions`
- `POST /` -> `createMission`
- `POST /:id/rtl` -> `triggerRTL`

#### [MODIFY] [index.js](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/backend/src/index.js)
- Import and execute the DB initialization script.
- Mount `/api/drones` and `/api/missions` routes.

---

### Frontend

#### [MODIFY] [types.ts](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/frontend/src/types.ts)
- Add interfaces for `Drone`, `Station`, and `Mission`.
- Add `'drone-management'` view mode to `ActiveView`.

#### [MODIFY] [App.tsx](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/frontend/src/App.tsx)
- Add navigation link to Sidebar for **Drone Control** with a helicopter/satellite icon.
- Load initial states for drones, stations, and missions using a recurring polling query (every 2s) to fetch real-time telemetry updates.
- Pass dispatch action handlers (`handleLaunchMission`, `handleTriggerRTL`) down to children.

#### [NEW] [DroneManagementView.tsx](file:///c:/xampp/htdocs/DEV-PRI/REPORTING/securikin/frontend/src/components/DroneManagementView.tsx)
- Build a premium high-tech dispatch interface:
  - **Sidebar Dispatch Panel**: Select an active incident, choose a drone, choose a launching precinct, review the flight plan and geofenced warnings, and trigger arming/launch.
  - **Map Visualizer**: Display restricted airspaces as red-bordered translucent circles, police stations as blue marker hubs, incidents as yellow/red pings, and the live drone marker moving along the planned route line in real-time.
  - **Telemetry Grid**: Displays real-time speed, altitude, heading, signal strength (4G/LTE), and battery indicator.
  - **Live WebRTC Camera Simulator**: A canvas element overlaying visual overlays (crosshairs, roll indicator, target lock details) with buttons to toggle viewing modes (Normal, Night Vision, Thermal IR) and pan/tilt sliders to control the gimbal view dynamically.

---

## Verification Plan

### Automated Checks
- Run TypeScript linting `npm run lint` in `frontend/` to ensure full compliance with strict compilation rules.

### Manual Verification
- Start the Express backend, verify successful connection, and confirm that the tables `stations`, `drones`, and `missions` are automatically generated and seeded.
- Open the SECURIKIN browser client, login, and click the new **Drone Control sidebar tab**.
- Dispatch a drone to an active incident. Verify:
  - The map renders the planned flight path around the Gombe government restricted area.
  - The drone takes off, flies along the route, loiters at the scene, and returns to the station.
  - The Live Video canvas switches tracking views and updates color maps depending on whether Normal, Night Vision, or Thermal mode is toggled.
  - Toggling gimbal sliders correctly shifts the scanning view coordinates.
  - Pressing "Emergency RTL" forces the drone to immediately abort and head straight home.
