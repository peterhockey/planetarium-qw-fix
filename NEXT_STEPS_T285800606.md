# T285800606 - planetarium QW fix - Next steps

Repo: https://github.com/peterhockey/planetarium-qw-fix
Original: https://github.com/codimango/leg10n-webcraft-planetarium
Live original: https://leg10n-webcraft-planetarium-two.vercel.app
Task: https://www.internalfb.com/T285800606

## What was done (Part A - PRD) - COMPLETE ✅

All hard items ticked and validator clean at 0 failures / 0 warnings.

- A1 Deleted ##13 Submission Checklist Reference outright (site.toml, PRD.md — this document, SETUP.md — present, README.md, screenshots/product-home.png, walkthrough link)
- A2 Deleted ##7 Technical Architecture including 7.1 Stack and entire module map, rendering targets, accuracy notes, design tokens
  - Offending phrases removed: "three synchronized Three.js scenes" and "a modern JavaScript build tool and TypeScript. Produces a static bundle"
  - Restated real product requirement in Overview and Global Design: "three complementary perspectives that stay in sync as the visitor moves between them"
- A3 Rewrote opening line:
  - Before: "Meridian Planetarium is a browser-based interactive planetarium for the Web Craft hackathon. It renders an observer-centric model of the night sky with three synchronized Three.js scenes..."
  - After: "Meridian Planetarium is a browser-based interactive planetarium that renders an observer-centric model of the night sky. It presents three complementary perspectives that stay in sync as the visitor moves between them..."
  - No longer mentions Web Craft hackathon programme
- A4 Removed reference-screenshot references (screenshots/product-home.png in checklist)
- A5 Ran webcraft-prd-validate via Codex isolated runner
  - Last run: /home/petehockey/.prd-validation-runs/leg10n-webcraft-planetarium/20260827-092318-1488014-15723/validation.json
  - Result: R1 PASS, R2 PASS, R3 PASS, R4 PASS, R5 PASS, R6 PASS, W1 OK, W2 OK, W3 OK, W4 OK => 0/0

PRD now follows gold-standard scaffold:
1. Product Overview
2. Audience and Core Experience
3. Global Design System
4. Global Accessibility Requirements
5. Global Content and Data
6. Product Surfaces
7. Acceptance Criteria

Also cleaned:
- Removed "Astronomy Engine", "Three.js", "WebGL", "rAF-throttled", "CSS grid and flex", "TypeScript catalog", "no router", "no backend" implementation phrasing
- Removed Out of Scope for Hackathon Submission and Future Work extra top-level sections (they triggered R3, R5, W4)
- Removed Testing Strategy that mentioned class names and run commands
- Fixed W1 run-on dense bullets by nested lists
- Fixed W3 misplaced inventories by moving fixed labels into Product Surfaces and compacting Acceptance Criteria

## What remains (Part B - Walkthrough) - NEEDS YOUR VOICE 🎙️

You must re-record. I cannot do voice.

Checklist from task:
- [ ] B1 Re-record with microphone capture enabled. In QuickTime, Screen Recording defaults to NO microphone — pick it from dropdown before start.
  - Old: https://pxl.cl/bVBq3 — 1618s, 1988x1134, audio=n, 27 min no narration
- [ ] B2 Narrate live in own voice, cause and effect as it happens — say what you are about to do, do it, say what changed.
- [ ] B3 Cover explicitly:
  - Every sub-page/route: Earth, Sky, Eclipses (no router, single page with tablist, but show each mode)
  - Hover, click, swipe and form submit including validation and success and error states:
    - Globe hover, drag rotate, scroll/pinch zoom, click to set location + toast + auto-switch after 850ms
    - Set position with invalid lat/long −90…90 / −180…180 shows error toast
    - Use my location with allow and deny flows
    - Sky drag look-around, compass updates, Above horizon list
    - Object single click opens card without moving camera, double-click centers
    - Search typeahead filters constellations name/abbrev, stars name/designation, deep-sky name/catalog/subtype/constellation, Solar System; up to 8 results; Enter picks first, Escape closes, outside click closes
    - Constellation card member star navigation
    - Deep-sky subtype sprite
  - Scroll/parallax, lazy-load, page-load and transition animations: globe terminator, card slide-in, time scrub, eclipse framing transitions Earth close-up <5 radii vs Moon close-up <1 radius vs Full system XX.X Earth radii
  - Observation planner: rise/transit/set, quality Excellent/Good/Fair/Poor, best window
  - Sky layers: Constellations, Natural light (off forces near-black), Light pollution (tint #342d35 when sun < −6°), Ecliptic, Celestial grid
  - Time: exact local input, Now reset, ±48h slider 15m steps, play speeds Sky 15m/s,1h/s,6h/s,1d/s vs Eclipse real time,30s/s,1m/s,2m/s,5m/s, ephemeris dot green current vs amber simulated
  - Eclipse browser: filter All/Solar/Lunar, timeline Upcoming ≤7 Past ≤5, row S/L badge, kind total/partial/annular/penumbral, local timestamp with TZ abbrev, obscuration % or duration, timezone indicator, scale note, framing buttons, shadow cone/axis only in Full system, crimson umbra, Moon tracking, Earth rotation
  - Responsive layout at each PRD breakpoint: desktop 1440×900, mobile 390×844 target, ≤820px bottom sheets max-height 44% → 42px collapsed, ≤480px panel 41%, prove no horizontal overflow at 320px, touch targets 44px
  - Call out anything you deliberately left out, and why.

- [ ] B4 Before uploading, confirm file actually has speech:
```bash
ffprobe -hide_banner -show_streams -select_streams a your_video.mov | grep codec_name
ffplay your_video.mov   # scrub last 30s volume up
```
If ffprobe shows more than one audio stream, export flattened single-track before uploading — Pixelcloud transcodes only default track, which is frequently silent system-audio.

- [ ] B5 Upload new recording to Pixelcloud and put pxl.cl link in SETUP.md under ## Narration / Walkthrough Videos heading.
  - Current SETUP.md already has placeholder PASTE_NEW_PXL_LINK_HERE and marks old as superseded.
  - After upload, replace placeholder, commit, push.

- [ ] B6 Remove or clearly label superseded link https://pxl.cl/bVBq3 — already labeled as SUPERSEDED in SETUP.md, but ensure reviewer knows which to watch.

## Submit flow (from task)

1. ✅ Copy repo under own ownership — DONE: https://github.com/peterhockey/planetarium-qw-fix
2. ✅ Apply PRD fixes — DONE
3. ⏳ Apply walkthrough fix — YOU need to record and update SETUP.md
4. Deploy to Vercel private:
```bash
cd /home/petehockey/planetarium-qw-fix
npx vercel --prod --scope aai-webcraft
# Update site.toml url field with new deployment URL
```
5. Submit copy as NEW codimango submission (do not resubmit original — original author left track, admin will archive later)
6. Once reviewer accepts, close task T285800606 — that awards +20 points (+10 PRD +10 walkthrough). Do not close before accept.

## Reference examples to watch before re-recording

- Creative Cruise https://pxl.cl/bQC4V (9m) — reloads on camera to show loading animation
- Hexagon Tiling https://pxl.cl/bT2NP (6m) — densest cause-and-effect narration, ends with mobile pass
- Pink Trombone https://pxl.cl/c0pdX (10m) — narrating audio synth

## Files changed in this fix

- PRD.md — full rewrite to passing scaffold (0/0)
- SETUP.md — marked old link superseded, added placeholder for new link with full coverage checklist

## Validation artifact

/home/petehockey/.prd-validation-runs/leg10n-webcraft-planetarium/20260827-092318-1488014-15723/validation.json
/home/petehockey/.prd-validation-runs/leg10n-webcraft-planetarium/20260827-092318-1488014-15723/prompt.txt
/home/petehockey/.prd-validation-runs/leg10n-webcraft-planetarium/20260827-092318-1488014-15723/codex.log

Copy validation.json to repo root if needed for review, or link in codimango submission description.

