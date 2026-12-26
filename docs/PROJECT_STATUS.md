# Project status

Last updated: 2026-12-27 (branch `mapbox`)

## Done
- Maps in all three apps migrated from Leaflet (and minisecurikin's static placeholder) to Mapbox GL JS v3,
  through the shared `frontend/src/lib/mapbox.ts` (identical copy per app).
- minisecurikin: reporters drag the map pin to the exact spot. It overrides the commune's fixed point until reset.
- Drone simulation: battery drops 1% every 30 s (about 18 km out and back, was about 840 m out). An incident becomes
  `On-Site Assistance` when a drone arrives and `Resolved` when it docks; if no drone arrived it returns to
  `Awaiting Dispatch`.
- securikin dashboard: Incident Trends counts real reports by day of the week and follows the filters.
  The default filter really limits the dashboard to the last 7 days; "All time" shows older incidents.
- Full-height layouts: the main area scrolls when a view is taller than the screen.

## Setup needed
Each frontend needs a Mapbox public token in `<app>/frontend/.env.local` (git-ignored), then a Vite restart:

    VITE_MAPBOX_ACCESS_TOKEN=pk.your-token

Without it the apps still work, and the map area shows "Map unavailable".

## Verified (2026-12-27)
- All three maps render real Mapbox tiles with a valid token, with no console errors: incident selection (securikin),
  no-fly zones, route and moving drone (droneview, mission simulated in the browser), commune pin (minisecurikin).
- End to end with real data: a minisecurikin report with a dragged pin (SK-472026), then two droneview missions to it
  (MSN-1032, MSN-9257). Takeoff, route, on scene, return and docking all showed on the map.
- Not covered: dragging the pin on a real phone.

## Known issues
- droneview loads incidents only on page load and after a launch, so new reports and status changes need a refresh.
  Accepted as is (2026-12-27).
- securikin dashboard: the response time, resolution rate, +12% / +2.4% changes, and the category percentages shown when no
  incident matches are made-up values, not calculated from incidents. Left as is for now (2026-12-27).
- Markers at the same coordinates hide each other: idle drones at one station, and incidents in one commune
  when the reporter did not move the pin. Accepted as is (2026-12-27).
- Backend `node_modules/` are tracked in git.
- Backend `.env` files are no longer tracked, but remain in the history from the first commit. A fresh clone must
  create them (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`; defaults in `backend/src/config/db.js`).
- `CLAUDE.md` links to docs that do not exist yet (PROJECT_OVERVIEW, ARCHITECTURE, DATABASE, DEVELOPMENT, TESTING).
- The only automated tests cover the flight simulation (`npm test` in `droneview/backend`, needs Node 22.3+).

## Next
1. Test the draggable pin on a real phone.
