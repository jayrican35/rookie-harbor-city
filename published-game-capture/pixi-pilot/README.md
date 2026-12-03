# PixiJS Pilot — Southbay / Bayview

An additive pilot page: the game's real Southbay district (map data and
illustrated art exactly as shipped in `MAPS.southbay` plus the Harbor City
art-builder placements) rendered with **PixiJS v8** instead of the
hand-rolled Canvas 2D renderer. Built to answer one question: how does a
real district look and run if PixiJS does the drawing?

## What it does

- Renders the full 1600×1100 Southbay map: ground, roads, the illustrated
  buildings (Bayview Inn, Café on the Bay, seafood shop, boat shed, marina
  office, both houses), seawall, pier, boats, palms, benches, lamps, signs.
- Art is loaded from the package's own folders (`../assets/southbay/`,
  `../assets/southbay-addon/`); nothing is duplicated except the small
  batch1 props/Jay sheet, embedded as data URIs in `b1-assets.js`.
- Walkable: WASD / arrow keys, or press-and-hold to walk toward a point.
  Camera follows. Building collision uses the same solids the game's
  art builder computes.
- Effects layer (the point of the pilot): soft shadows, water shimmer,
  lamp glow, and a dusk grade — press **L** or the Dusk button.
- A small perf readout (top-left) shows fps / median / p99 frame times.

## What it is not

- Not a gameplay port: no missions, NPCs, traffic, saves, or map exits.
- Not wired into the game: `index.html` and every existing file are
  untouched. This folder can be deleted and nothing changes.

## How to view

Serve the package root over HTTP (as usual — GitHub Pages, the dev
server, or the phone test site) and open
`pixi-pilot/southbay.html`. Opening via `file://` will not work; browsers
block texture loading from local files.

## Provenance

Pilot source lives in the ROOKIE experiment lab (`rookie-lab`,
`src/southbay-pilot.ts` + `src/southbay-data.ts`); `southbay-pilot.js`
here is its standalone build. District data was extracted from the game's
own definitions — see the lab scorecard for the renderer comparison that
motivated this pilot.
