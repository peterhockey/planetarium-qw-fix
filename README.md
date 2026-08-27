# Meridian Planetarium

Browser-based interactive planetarium for the Web Craft hackathon. Three synchronized Three.js scenes — textured Earth globe, local-horizon sky dome, and true-scale Earth-Moon eclipse simulator — with all ephemerides computed client-side via Astronomy Engine.

Live: https://leg10n-webcraft-planetarium-two.vercel.app

## Features (features.json rubrics)

1. **Observer & sky** — Earth location via globe click or lat/lon inputs + observer-local date/time via tz-lookup + horizon positions for Sun/Moon/planets/bright stars/deep-sky
2. **3D nav & polish** — interactive globe with terminator shading, sky dome drag/compass/FOV, true-scale eclipse (Earth R=1, Moon 0.273, distance in Earth radii)
3. **Search / inspect** — typeahead Find in sky, object card (alt/az/compass, mag, distance, phase, constellation, summary), constellation cards with member navigation
4. **Time** — exact local input, Now reset, ±48h scrub, play speeds (sky 15m/s–1d/s, eclipse real-time–5m/s), ephemeris live vs simulated dot, daylight/twilight/light-pollution rendering
5. **Planner / eclipses** — rise/transit/set + quality window, eclipse timeline (All/Solar/Lunar, 7 upcoming + 5 past), observer-timezone dates, shadow geometry (umbra/penumbra) and Earth / Full system framing

## Stack

- Vite 8 + TypeScript 6 strict
- Three.js 0.185 (WebGLRenderer, OrbitControls)
- astronomy-engine 2.1.19
- tz-lookup 6.1 + Intl for observer TZ
- lucide icons
- Playwright 1.61 E2E

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc && vite build
npm run preview
npm run test:e2e   # 23 tests passing
```

## Structure

- `src/main.ts` — shell HTML, Store wiring, render loop (~10Hz), search, cards, eclipse list
- `src/state.ts` — tiny observable store
- `src/astronomy.ts` — `calculateSky()` → SkyObject[], subsolar/sublunar
- `src/observerTime.ts` — TZ resolution + locale formatting
- `src/observationPlanner.ts` — rise/transit/set sampling + scoring + LRU cache (30 entries)
- `src/eclipses.ts` — `eclipseTimeline()` via astronomy-engine eclipse search
- `src/scenes/globeScene.ts` — Earth globe, terminator light, focus animation
- `src/scenes/skyScene.ts` — horizon dome, star sprites, planet textures, constellations/ecliptic/grid, compass callback
- `src/scenes/eclipseScene.ts` — true-scale orbital scene, shadow textures, framing presets
- `src/data/` — catalog, deep-sky, zodiac (12 zodiac), extended constellations (incl. Cepheus + 7 members for rubric)
- `tests/` — globeCoordinates spec (incl. Cepheus) + planetarium E2E

See `PRD.md` for full requirements and `SETUP.md` for deployment notes.
