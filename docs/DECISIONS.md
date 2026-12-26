# Decisions

## 2026-12-26: Shared Mapbox helper, Mapbox GL JS v3, token from the environment
- **Context:** each app had its own copy of the map setup, with v2.10, placeholder or hardcoded tokens, and the
  `standard` style, which requires v3.
- **Decision:** `frontend/src/lib/mapbox.ts` loads v3.12.0 from the CDN and exposes `useMapbox()`. The token comes
  only from `VITE_MAPBOX_ACCESS_TOKEN`; there is no fallback token.
- **Alternatives:** stay on v2 with `streets-v12`; add `mapbox-gl` as an npm dependency.
- **Consequences:** the file is duplicated in three apps and must be changed in all of them. Without a token the
  map area shows a message instead of a map.
- **Security:** marker labels built from incident reports are set with `textContent`, because the public can submit them.

## 2026-12-27: Incident status tracks whether a drone arrived
- **Context:** docking always marked the incident `Resolved`, even when the drone had turned back early.
- **Decision:** use the existing `On-Site Assistance` status as the record of arrival. Only that status resolves on docking.
- **Alternatives:** a `reached` column on `missions`, which would change the schema shared by all three apps.
- **Consequences:** a recalled or low-battery drone puts the incident back in the dispatch list, unless another drone is
  still flying to it.
