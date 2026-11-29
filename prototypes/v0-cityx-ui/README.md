# CityX V0 UI prototype

This folder contains a **UI-only prototype** adapted from the uploaded V0 project. It is not the production CityX application and must not be represented as a functioning 3D metaverse.

## Current scope

- Responsive Next.js interface shell.
- Demo entry dialog with local-only nickname state.
- Static illustrative place markers for Tashkent.
- Client-side theme switch and zoom control.
- Demo ranking data, explicitly labelled as sample content.

## Not implemented

- Real 3D scene, geographic basemap, OSM tiles, or accurate marker coordinates.
- Authentication, profiles, persistent storage, backend APIs, or WebSockets.
- Multiplayer, avatars, property ownership, vehicle physics, games, or payments.
- Live user counts, weather, leaderboards, or presence.

The original ZIP used a file named `novaverse-city.png` as the entire background. That unverified reference artwork has intentionally not been included. The background is now CSS-only so this prototype does not redistribute a potentially third-party asset. The Tashkent marker positions remain illustrative UI coordinates, not real map data.

## Run locally

Requires Node.js compatible with the pinned Next.js version and pnpm 12.3.4.

```bash
pnpm install
pnpm run dev
```

Production checks:

```bash
pnpm run typecheck
pnpm run build
```

This imported snapshot does not commit a `pnpm-lock.yaml`; run `pnpm install` to generate a fresh lockfile. A successful build has not yet been verified in this environment because dependencies could not be installed from the unavailable package registry.
