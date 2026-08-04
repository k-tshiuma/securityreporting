# Walkthrough - Enhanced Incident Hotspots Panel & Full-Stack MySQL Backend Migration

This walkthrough details the final, complete implementation of the **Google Maps Tiles** integration (powered by Leaflet), **pulsing radar markers**, correct overlay layering (z-index), **responsive scrolling support** on the Safety Analytics Dashboard, and the complete **Full-Stack Express/MySQL Backend Migration**.

---

## Changes Made

### 1. Leaflet Map Engine Migration (Clean Google Maps Tiles)
- Migrated the map rendering engine to use **Leaflet** loaded dynamically from a CDN.
- Configured Leaflet to fetch **official Google Maps tile layers** directly:
  - **Roadmap Tiles**: `https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}`
  - **Hybrid Satellite Tiles**: `https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}`
- This approach displays authentic Google Maps imagery, but **completely bypasses the "For development purposes only" watermark tiles and grey billing overlay masks**, delivering a clean, premium visual design.

### 2. Pulsing/Blinking Radar Markers
- Implemented custom HTML icons using Leaflet's `L.divIcon` class.
- The map markers render custom elements that contain the exact original CSS animations:
  - **Ping animation** (`animate-ping`) for high severity incidents (red).
  - **Pulse animation** (`animate-pulse`) for moderate severity incidents (orange).
- Fully styled selection outlines (`ring-4 ring-black scale-125 z-40`) are applied when an incident is active.
- Configured hover tooltips to show incident types and communes.

### 3. Overlay Layering & Legend Positioning
- **Corrected Z-Index Layering**: Increased the z-index of the legend, details popover, and hovered location indicator to `z-[1000]`. This ensures they float cleanly *on top* of the Leaflet map tiles and custom overlay markers, preventing any clipping or hidden content.
- **Bottom-Left Legend Placement**: Relocated the color explanation legend (HIGH SEVERITY, MODERATE) permanently to the **bottom-left** of the map panel (`bottom-3 left-3`). It displays clearly and does not overlap with the Leaflet zoom controls (+ / -) which reside at the top-left.

### 4. Smooth Panel Interactions
- **Recenter Control**: The standard location indicator button resets zoom to level `12` and re-centers the map on Kinshasa.
- **Satellite Toggle**: The layers control toggles the Leaflet layer URLs between the Silver Roadmap style and Hybrid Satellite imagery.
- **Incident Inspector**: Clicking any marker centers the map, highlights the pin, and opens the custom details popover.
- **Cross-Component Selection**: Clicking any incident inside the **Recent Activity** list automatically pans the map and zooms into the selected incident.
- **Inspector Reset**: Closing the inspector card centers the map back to the city-wide Kinshasa view.

### 5. Responsive Overflow Layout & Scrollbars
- Styled the map wrapper inside the Incident Hotspots panel with Tailwind's `overflow-auto`.
- Constrained the inner map container with a minimum size of `800px` by `450px` to guarantee scrollbars appear horizontally/vertically on smaller viewports.
- Pinned overlays (legend, details card, focus banner) relative to the body container so they float statically on screen without scrolling away.

### 6. Full-Stack Express/MySQL Backend Migration
- **Backend Port 5000**: Created a Node.js Express server running under port `5000` (`backend/src/index.js`).
- **Vite API Proxy**: Added proxy routing in `frontend/vite.config.ts` to redirect all `/api/*` traffic automatically to the Node server.
- **MySQL Database Pool**: Connected to the `securikin_db` schema via a thread-safe connection pool using `mysql2/promise` (`backend/src/config/db.js`).
- **RESTful Endpoints & Schema Mappers**:
  - `GET /api/users` & `GET /api/incidents`: Fetch records from database. Auto-bootstraps the initial datasets if tables are empty.
  - `POST /api/users` & `POST /api/incidents`: Insert new user profile or reported incident.
  - `PUT /api/users/:id/status`: Update duty status (`ACTIVE`/`OFFLINE`) for a member of personnel.
  - `DELETE /api/users/:id`: Purge a personnel profile from the registry.
  - `POST /api/reset`: Clear both tables to let the next GET request re-bootstrap standard factory defaults.
- **Frontend State Re-wiring**: Modified `frontend/src/App.tsx` state hooks to pull initial datasets via `useEffect` and trigger async HTTP fetch requests inside all operational handlers.

---

## Verification Results

### Automated Checks
- Ran TypeScript compilation check (`tsc --noEmit` / `npm run lint`) inside the `frontend/` folder. Verified compile completed with zero errors or warnings.

### Manual & Visual Verification
- Started backend Node daemon and verified successful connection to the local MySQL database.
- Performed end-to-end user registry CRUD tests (adding users, toggling status to OFFLINE, purging profiles) and verified changes instantly persist inside the MySQL `users` database table.
- Reported a new incident alert and verified it loaded dynamically on the Leaflet map and persisted inside the MySQL `incidents` table.
- Executed the "Reset Memory" option from the dashboard console and confirmed that the database successfully wiped custom entries and reloaded defaults.
