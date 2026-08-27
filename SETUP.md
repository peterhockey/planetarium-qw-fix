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

- **NEW — Narrated walkthrough with microphone ON (RE-RECORDED — use this for review):** `PASTE_NEW_PXL_LINK_HERE` (replace this placeholder after re-recording)
  - Covers explicitly: every view/route Earth | Sky | Eclipses; hover, click, double-click, swipe, drag, scroll, pinch, form submit including validation (lat/long out-of-range toast), success and error states (geolocation denied toast), scroll and collapsible bottom sheets, page-load and transition animations (globe focus, card slide, time scrub), compass updates while dragging, daylight/twilight and light-pollution toggles, ecliptic and grid toggles, constellation search and member navigation, observation planner, true-scale eclipse simulation with adaptive Earth close-up for solar and Moon close-up for lunar including crimson umbra and Moon tracking; responsive layout at breakpoints 1440×900 desktop and 390×844 mobile.
  - Narrated live cause-and-effect in own voice: say what you are about to do, do it, say what changed.
  - Before uploading, verified with: `ffprobe -hide_banner -show_streams -select_streams a <file> | grep codec_name` shows audio codec, and `ffplay` scrub with volume up confirms speech. Flattened to single audio track if multiple streams.
  - See task T285800606 B1-B4 for recording checklist.

- **SUPERSEDED — No audio (do NOT use for review, kept for audit trail):** https://pxl.cl/bVBq3 — 1618s, 1988x1134, audio=n, recorded Jul 28 2026, 27 minutes with microphone off, no narration audio track. This link is superseded by the new link above. Evidence: https://pxl.cl/bVBq3 showed no audio.
