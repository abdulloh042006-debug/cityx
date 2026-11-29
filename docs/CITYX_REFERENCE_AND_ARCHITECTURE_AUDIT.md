# CityX — repository, reference and architecture audit

Audit baseline: 2026-11-30. This file records what was inspected before CityX implementation work. It does not represent a production-readiness certification.

## 1. Repository and archive inspection

### Public CityX repository

- Repository: `abdulloh042006-debug/cityx`
- Inspected `main` HEAD: `321fd4cb750bfec7b6f2f8678c04425f496c2cb4`
- The tracked public tree at that commit contains only `README.md` (7 bytes) and `cityx-phase042-delivery.zip` (312,374 bytes). It does not contain the expanded application source or the refreshed map dataset.
- The ZIP was inventoried and extracted into a separate working copy before implementation. It contains the Phase 0.4.2 monorepo: React 18 + TypeScript + Vite + Tailwind web app, Python FastAPI API, database schema and migrations, tests, delivery/audit reports, legacy files, and HTML design prototypes.

### Phase 0.4.2 application found in the ZIP

- The web app already has 14 route areas, Uzbek/Russian/English strings, authentication context, a typed API client, an admin area, payment/profile/social/events screens, tests, and a Three.js `CitySceneEngine`.
- The backend already contains authentication, RBAC, transactional domain services, manual-payment review boundaries, Telegram adapters, SQLite/PostgreSQL storage, migrations and audit/logging safeguards. Payment success is not to be faked; the existing manual approval boundary is retained.
- The current Three.js foundation supports desktop orbit/rotation, wheel zoom, mouse pan, two-finger pinch/pan, lighting modes, HD/Lite, context-loss recovery and disposal. However, `CitySceneEngine.buildBaseCityEnvironment()` currently renders a synthetic 140 × 140 world with two regular road axes, eight gameplay-district pads and procedural landmark silhouettes. This is a foundation, not the real Tashkent map.
- Existing `City3DPage` obtains gameplay districts and gameplay landmarks from `/api/city/map`. Those virtual coordinates must not be mixed with OSM geographic coordinates.
- The ZIP's own `FINAL_AUDIT.md`, `IMPLEMENTATION_STATUS.md` and `TEST_REPORT.md` were reviewed. They correctly describe the 3D scene as a foundation and note that the browser build was not run in the original delivery environment.

### Baseline tests run here

- `tests/test_cityx_backend.py`: 8/8 passed.
- `tests/test_phase03_unittest.py`: 9/9 passed.
- `tests/test_phase04_backend_unittest.py`: 5/5 passed.
- These results cover the shipped Python unit suites only; they do not certify the web build, live PostgreSQL, deployment or third-party Telegram/payment configuration.

## 2. NovaVerse reference analysis

Reference inspected: `https://novaverse-uz.vercel.app/`.

The reference is a single full-screen 3D city experience rather than a multi-page marketing site. The first view presents an Instagram-nickname/guest entry panel; guest entry reveals the world with live object/online counts, day/night, search, taxi, games, messages, help, Top-10 (wealth/popularity) and a camera/control rail (+/−, rotate, hand-pan, home). Property labels and top-ten rows add social context. Its scene is visually dense: dark sky, green ground, roads, many bright nameplates and a landmark tower. The key portable interaction idea is that the user can enter as a guest and immediately explore, with camera controls near the world.

CityX does not reproduce the reference's naming, imagery, colors, logo, exact HUD layout or synthetic scene. Its design instead uses the original crossroads X mark, quieter ink/jade/cyan/saffron palette, a clear OSM provenance label, actual tiled building/road geometry and a separate, explicitly unanchored CityX gameplay-zone panel. These observations are product inspiration only; no NovaVerse source code, branding or artwork is reused.

CityX design decision: prioritize a full-height real-city viewport, warm architectural materials, deep ink surfaces, jade/cyan interaction accents, restrained saffron for Uzbek identity, legible place labels and mobile-safe controls. The logo is an original X-crossroads mark; Uzbek girih geometry is reserved as a subtle district motif rather than wallpaper.

## 3. Map-source audit and provenance

Reference: `https://github.com/isroilovmuhammadjon/Tesla-auto`, checked out at the user-specified upstream commit `90b4fc68e26932ff46d32ed554d6efa06f8a2a96`.

- The repository contains a real tiled Tashkent OSM dataset in `www/map/`, with 2,653 cells of 500 m and an `index.json`, searchable features, routing graph and `ATTRIBUTION.txt`.
- Direct aggregation of that commit's cell files found 298,625 building footprints, 66,008 road records expanding to 237,471 line segments, 10,822 POI records, and 4,088 infrastructure objects (2,008 bus stops, 1,885 signals, 144 metro entrances, 51 metro records). The prompt's supplied 236,793 road-segment and 4,100-infrastructure figures differ from the counts reproducible from this exact commit; this implementation will not silently alter or relabel the source data to force those numbers.
- `index.json` reports 13 administrative districts, 12 mapped landmarks, local metric coordinates with 1 unit = 1 metre, x east / z south, and origin 41.31° N, 69.28° E. `www/map/ATTRIBUTION.txt` identifies OpenStreetMap contributors, ODbL 1.0, Geofabrik Uzbekistan extract dated 2026-11-27, relation 2216724, plus the ground-imagery attribution where applicable.
- The checked-out map has 38 MB total on disk. It is source data, not a substitute for the unavailable local validation copy at `C:\Users\T31\Downloads\cityx-phase048-validation`.
- The local Windows folders named in the request (`D:\CityX` and the validation copy) are not mounted in this Linux workspace, so their contents were not inspected. The public GitHub source and its ZIP were available and were inspected instead.

## 4. Recommended frontend and world architecture

1. Keep the ZIP's existing Vite/React/TypeScript + direct Three.js application rather than replacing it with a new Next.js scaffold; this preserves its routes, tests, API contracts and Three.js disposal/context-loss handling.
2. Keep OSM geography in a dedicated real-map layer: 500 m tile index, actual OSM building footprints, road centerlines, POIs and landmarks. Stream visible cells around the geographic camera target; dispose cells outside the view and batch/instance draw calls. Do not load the whole city into GPU memory.
3. Keep the nine conceptual CityX gameplay districts in their own virtual-coordinate layer. A mapping between a geographic coordinate and gameplay district must be explicit data, never inferred by reusing coordinates.
4. Keep the Three.js engine in the viewport adapter; UI state (selected place, search, lighting, quality) stays in React; API calls remain in `api/client.ts`; server validation remains in FastAPI. Telegram `initData` must continue to be validated on the server. No payment or multiplayer behavior should be advertised as live until its backend service is actually connected.
5. Preserve a keyboard/mouse path, touch rotation/pinch/pan, a 2D Lite fallback and status/error states. Respect mobile safe areas and reduced-motion preferences.

## 5. Feature-status audit

| Area | Status in Phase 0.4.2 source | Work needed for the requested CityX direction |
|---|---|---|
| Web app shell, localization, API client | Implemented in ZIP; backend unit suites pass | Preserve while elevating the world view |
| 3D camera and input | Implemented foundation | Bind camera to the real map coordinate system and validate rotation/zoom on mobile |
| Real Tashkent tile data | Not included in the ZIP or public main tree | Add the inspected OSM data with its exact attribution and stream it by camera |
| Gameplay districts and ownership | API/domain layer exists | Keep separate from real geography; do not show fake ownership as persisted |
| Telegram sign-in/webhook | Implemented integration boundaries | Verify in a configured Telegram environment before calling operational |
| Multiplayer, avatars, vehicles, interiors | Hooks or planned scope only | Requires authoritative realtime backend and original validated assets |
| Payments | Manual-review flow only | Keep disabled until security, legal and provider setup are verified |
| Production readiness | Not established | Run frontend tests/build and integration/migration checks in their proper environments |

## 6. Implementation roadmap

- **A — verified viewport:** load OSM index and nearby 500 m cells; render source footprints and road data with tile culling; preserve interactive orbit/zoom/pan and map attribution.
- **B — CityX shell:** original X-crossroads brand, full-height world view, district/search/profile/context panels, Uzbek-first responsive layout and language controls.
- **C — virtual layer:** explicit separation of real-city features from gameplay land, buildable homes, ownership and social interactions.
- **D — services:** verify existing auth and API behavior, Telegram Mini App validation, realtime presence and admin RBAC in staging.
- **E — beta hardening:** database/migrations, mobile performance/2D fallback, accessible controls, security review and production build. Payments remain out of production until authorized providers and webhook verification are configured.

## 7. Current implementation status — 2026-11-30

| Feature | Status | Evidence / boundary |
|---|---|---|
| Main route | **Implemented** | `/` now opens the full-screen CityX world; the original introduction remains at `/intro`. |
| Original CITYX identity | **Implemented** | Crossroads X mark, ink/jade/cyan/saffron palette, responsive world HUD and separate virtual-zone panel. No NovaVerse artwork or code is used. |
| Geographic OSM data | **Implemented** | Source commit `90b4fc68e26932ff46d32ed554d6efa06f8a2a96` copied into `apps/web/public/map/` with its attribution file; index, all 2,653 cells and searchable source metadata are retained. |
| Real 3D buildings and roads | **Implemented in code; GPU preview unverified here** | Three.js extrudes the source building footprints/heights and road segments from nearby 500 m cells, culls distant cells, selects mapped landmarks and ray-checks camera movement against loaded buildings. |
| 3D camera controls | **Implemented in code** | Orbit/rotation, zoom, mouse pan, two-finger pinch/pan, desktop modifier-pan, lighting, HD/Lite and camera reset remain wired to the Three.js scene. |
| 2D Lite fallback | **Implemented and browser-verified** | Leaflet displays the same OSM footprints, roads, mapped POIs and landmarks; it supports pan, zoom and cell streaming. Mobile screenshot and zoom interaction were checked. |
| OSM place search | **Implemented and browser-verified** | Lazy-loads the 8,171-record local `search.json` index through SWR; matches names, types and districts, then focuses the selected coordinates in both 3D and 2D. |
| Virtual gameplay zones | **Partially implemented / API required** | Zone list is explicitly a separate virtual-coordinate layer; selection does not move the geographic map because an authoritative coordinate mapping is not present. |
| Auth, wallets, ownership, vehicles, social and admin | **Backend/UI foundation in the archive; runtime API not connected in this preview** | The UI does not fabricate login, ownership or transaction success. |
| Multiplayer and Telegram | **Backend integration boundaries exist; production validation required** | No synthetic multiplayer players are drawn. Telegram initData still requires server validation and configured bot/deployment infrastructure. |
| Payment providers | **Not enabled** | Existing manual-review security boundary remains; no successful payment is simulated. |
| Production deployment / GitHub update | **Not performed** | The approved `Workspace.publish_project` attempt was blocked because connecting a repository under this workspace requires a paid plan. Work remains on the local `v0/cityx-osm-viewport` branch; no GitHub push is claimed. |

### Validation in this workspace

- `pnpm run build`: PASS.
- `pnpm run test`: 7/7 frontend tests PASS, including local OSM search selection.
- Python backend unit suites: 22/22 PASS (8 + 9 + 5), re-run after the UI/map work; backend code was not changed.
- OSM source check: 2,653 indexed cell files present; 13 districts and 12 landmarks. Aggregated counts are recorded in section 3.
- Browser checks: mobile (369×540) OSM fallback, Leaflet zoom, and the search flow (`Amir Temur` → select a Yunusobod result → selected-place card and map focus). Desktop layout was checked at 1365×900. The 3D viewport code compiles, but this headless Chrome environment failed to create a WebGL context (`BindToCurrentSequence failed`), so its rendered orbit path is **not visually verified** here; the 2D fallback was shown instead.
