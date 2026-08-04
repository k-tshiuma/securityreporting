# Implementation Plan - Prepare Express/MySQL Backend & Connect Frontend

This plan outlines the architecture and implementation steps to set up the `backend` folder as a Node.js Express server connecting to the MySQL database, and to transition the React frontend from local storage to dynamic API calls.

## User Review Required

> [!IMPORTANT]
> **Database Credentials**: By default, the backend will expect a running MySQL instance on `localhost:3306` with database `securikin_db`. You can configure the credentials (e.g., username/password) in the `backend/.env` file.
> 
> **Database Schema**: The backend will assume the MySQL tables (`users` and `incidents`) are created. The database DDL script in `database_schema.md` must be executed prior to running the backend.
>
> **Development Port**: The backend will run on port `5000`. We will add a proxy rule in the frontend `vite.config.ts` to redirect all `/api` traffic from port `3000` to port `5000` automatically.

## Open Questions

No open questions. The data models align perfectly between frontend and MySQL definitions.

## Proposed Changes

### Backend Component

#### [NEW] [package.json](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/package.json)
- Define node dependencies: `express`, `mysql2`, `dotenv`, `cors`.
- Define dev dependencies: `nodemon` (for hot reloading backend edits).
- Add scripts for starting the server (`npm start`, `npm run dev`).

#### [NEW] [.env](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/.env)
- Environment variables defining port (`PORT=5000`) and MySQL credentials (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).

#### [NEW] [db.js](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/src/config/db.js)
- Create a MySQL pool connection using the promise-based wrapper `mysql2/promise`.

#### [NEW] [userController.js](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/src/controllers/userController.js)
- Implement CRUD operations for database users:
  - `getUsers`: SELECT all fields from `users`.
  - `createUser`: INSERT a new user profile.
  - `updateUserStatus`: UPDATE the status field of a user.
  - `deleteUser`: DELETE a user profile.

#### [NEW] [incidentController.js](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/src/controllers/incidentController.js)
- Implement database queries for incidents:
  - `getIncidents`: SELECT all fields from `incidents` (ordered by timestamp DESC).
  - `createIncident`: INSERT a new reported incident case.

#### [NEW] [userRoutes.js](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/src/routes/userRoutes.js)
- Define routes:
  - `GET /` -> `getUsers`
  - `POST /` -> `createUser`
  - `PUT /:id/status` -> `updateUserStatus`
  - `DELETE /:id` -> `deleteUser`

#### [NEW] [incidentRoutes.js](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/src/routes/incidentRoutes.js)
- Define routes:
  - `GET /` -> `getIncidents`
  - `POST /` -> `createIncident`

#### [NEW] [index.js](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/backend/src/index.js)
- Setup Express app, configure middleware (`cors`, `express.json`), mount routes on `/api/users` and `/api/incidents`, and listen on specified port.

---

### Frontend Component

#### [MODIFY] [vite.config.ts](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/frontend/vite.config.ts)
- Configure the Vite dev server proxy option: redirect `/api` calls to `http://localhost:5000`.

#### [MODIFY] [App.tsx](file:///c:/xampp/htdocs/DEV-PRI/SECURIKIN/frontend/src/App.tsx)
- Switch the initial state values from local storage/initial constants to dynamic fetch calls:
  - Fetch incidents and users from `/api/incidents` and `/api/users` in `useEffect` hooks.
- Update action handlers to send HTTP requests to the backend:
  - `handleAddIncident`: POST `/api/incidents`
  - `handleAddUser`: POST `/api/users`
  - `handleDeleteUser`: DELETE `/api/users/:id`
  - `handleUpdateUserStatus`: PUT `/api/users/:id/status`

---

## Verification Plan

### Automated Tests
- Run `npm run lint` (`tsc --noEmit`) in the frontend to verify there are no compilation errors.

### Manual Verification
- Start the backend server (`npm run dev` in `backend/`).
- Verify connection to the MySQL database succeeds.
- Reload the frontend, login, and confirm that active users and recent incidents are loaded dynamically from the MySQL database tables.
- Submit a new incident report and confirm it is successfully written to the MySQL `incidents` table.
- Toggle a user's status or delete a user profile, and verify the changes persist in the MySQL `users` table.
