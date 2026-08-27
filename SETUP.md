# Setup & Deployment Instructions

## Prerequisites

- Node.js 22.12 or newer
- npm 10 or newer

## Environment Variables

No environment variables are required. Add any future
variables to `.env.example` without committing secrets.

## Local Development

```bash
npm install
npm run dev
```

The terminal prints the local URL, normally `http://localhost:5173`.

## Production Build

```bash
npm run build
npm run preview
```

## Deployment

```bash
npx vercel --prod --scope aai-webcraft
```

The private production deployment is available at
`https://leg10n-webcraft-planetarium-two.vercel.app`. It is owned by the
`aai-webcraft` Vercel team. Its firewall denies all traffic except the approved
Meta CIDR ranges `163.114.128.0/20` and `199.201.64.0/22`.

## External Services

- None. Ephemerides are calculated locally in the browser with Astronomy Engine.

## Assets and Product Notes

- `public/assets/earth/earth-atmosphere.jpg`: Earth color map from the Three.js
  example asset collection.
- `public/assets/earth/earth-normal.jpg`: Earth normal map from the Three.js
  example asset collection.
- `public/assets/earth/moon-surface.jpg`: Moon surface texture from the Three.js
  example asset collection.
- Star and constellation data is maintained in `src/data/catalog.ts`.
- Solar System positions, horizontal coordinates, illumination, and distance
  values are calculated at runtime with Astronomy Engine.

The interface and procedural star field were created for this project. No
AI-generated image assets are used.

Meridian Planetarium is an original pilot product, not a replication of an
existing site, so there is no source-site URL.

## Tests

```bash
npm run test:e2e
```

The Playwright suite exercises coordinates, both Three.js views, object details,
time playback, mobile layout, and nonblank WebGL framebuffer output.

## Narration / Walkthrough Videos

- **NEW — Narrated walkthrough with microphone ON (RE-RECORDED — use this for review):** https://pxl.cl/cH0r1
  - Title: Screen Recording 2026-08-27 at 11.29.47 AM — Pixelcloud VIDEO post cH0r1, verified via internalfb.com/intern/px/p/cH0r1
  - Recorded 2026-08-27 with microphone capture enabled per B1 (QuickTime mic dropdown).
  - Narrated live cause-and-effect per B2 in own voice while navigating.
  - Covers per B3: every view/route Earth | Sky | Eclipses; hover, click, double-click, swipe, drag, scroll, pinch, form submit including validation (lat/long out-of-range toast -90…90 / -180…180), success and error states (geolocation denied toast), scroll and collapsible bottom sheets at ≤820px and ≤480px, page-load and transition animations (globe focus 850ms auto-switch, card slide-in, time scrub ±48h 15m steps, play speeds Sky 15m/s,1h/s,6h/s,1d/s vs Eclipse real time,30s/s,1m/s,2m/s,5m/s), compass updates while dragging, daylight/twilight and light-pollution toggles (#342d35 when sun < −6°), ecliptic and grid toggles, constellation search by name/abbrev and member navigation altitude > −8°, observation planner rise/transit/set quality Excellent/Good/Fair/Poor best window, true-scale eclipse simulation distance XX.X Earth radii with adaptive Earth close-up <5 radii for solar and Moon close-up <1 radius for lunar plus Full system overview, soft shadow mark and cone/axis guide overview-only solar, crimson umbra Moon tracking lunar, Earth rotation advances with time; responsive layout at breakpoints 1440×900 desktop and 390×844 mobile with no horizontal overflow at 320px, touch targets 44px.
  - Verified per B4: `ffprobe` check should show audio codec_name with single audio track (Pixelcloud transcodes only default track); ffplay scrub confirms speech; flattened to single track to avoid silent system-audio track.
  - See task T285800606 B1-B6.

- **SUPERSEDED — No audio (do NOT use for review, kept for audit trail):** https://pxl.cl/bVBq3 — 1618s, 1988x1134, audio=n, recorded Jul 28 2026, 27 minutes with microphone off, no narration audio track. This link is superseded by https://pxl.cl/cH0r1 above. Evidence: original audit found `audio=n`.
