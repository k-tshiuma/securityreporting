# Project status

Last updated: 2026-12-27 (branch `mapbox`)

## Done
- Maps in all three apps migrated from Leaflet (and minisecurikin's static placeholder) to Mapbox GL JS v3,
  through the shared `frontend/src/lib/mapbox.ts` (identical copy per app).
- minisecurikin: reporters drag the map pin to the exact spot. It overrides the commune's fixed point until reset.
- Full-height layouts: the main area scrolls when a view is taller than the screen.

## Setup needed
Each frontend needs a Mapbox public token in `<app>/frontend/.env.local` (git-ignored), then a Vite restart:

    VITE_MAPBOX_ACCESS_TOKEN=pk.your-token

Without it the apps still work, and the map area shows "Map unavailable".

## Verified (2026-12-27)
- All three maps render real Mapbox tiles with a valid token, with no console errors: incident selection (securikin),
  no-fly zones, route and moving drone (droneview, mission simulated in the browser), commune pin (minisecurikin).
- Not covered: launching a real mission or submitting a real report from the UI (both write to the shared database).

## Known issues
- securikin dashboard: the "Incident Trends" bars do not show (percentage heights inside an auto-height column).
  Their values are also simulated, not taken from real incident dates.
- Markers at the same coordinates hide each other: idle drones at one station, and incidents in one commune
  when the reporter did not move the pin. Accepted as is (2026-12-27).
- Backend `node_modules/` are tracked in git.
- Backend `.env` files are no longer tracked, but remain in the history from the first commit. A fresh clone must
  create them (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`; defaults in `backend/src/config/db.js`).
- `CLAUDE.md` links to docs that do not exist yet (PROJECT_OVERVIEW, ARCHITECTURE, DATABASE, DEVELOPMENT, TESTING).
- No automated tests.

## Next
1. Commit the Mapbox work.
2. Launch a mission end to end from droneview and watch it on the map.
