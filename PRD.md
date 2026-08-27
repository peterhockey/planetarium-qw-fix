# Meridian Planetarium — Product Requirements Document

## 1. Product Overview

Meridian Planetarium is a browser-based interactive planetarium that renders an observer-centric model of the night sky. It presents three complementary perspectives that stay in sync as the visitor moves between them — a textured Earth globe for location selection, a local horizon sky dome with stars and Solar System bodies, and a true-scale Earth–Moon eclipse simulator.

The product answers: "What is above my horizon right now, where exactly, and when is the best time to see it?" It targets amateur astronomers, educators, and curious visitors who want an accurate, fast, visually legible sky without installing desktop software.

The experience opens immediately with no sign-in or required configuration. All views work from the first load. The desktop target is 1440×900 and the mobile target is 390×844 with responsive layout, keyboard access, and semantic structure.

## 2. Audience and Core Experience

- Primary audience:
  - Casual stargazer — "I'm outside, what is that bright thing?" — open the site, allow location access, tap an object in the sky view, read its name and compass direction.
  - Amateur astronomer planning a session — set custom coordinates, pick a date, select an object, read rise, transit, set and quality score to decide when to observe.
  - Educator — demonstrate Earth rotation, day and night terminator on the globe, ecliptic path, celestial grid, and eclipse geometry in class on a projector.
  - Eclipse chaser — browse the eclipse timeline, select an event, inspect true-scale alignment, note the date in local time.

- Core experience qualities:
  - Immediate spatial understanding through globe interaction and smooth transition to local sky.
  - Time as a first-class control that scrubs, types, and plays forward with an indicator for current versus simulated time.
  - Object inspection without jargon overload, showing altitude, azimuth, magnitude, distance, and plain-language descriptions.
  - Observation planning with rise, transit, set, quality, and best viewing window.
  - Constellation literacy with toggle, search by name or abbreviation, and member star navigation.
  - Eclipse awareness with upcoming and recent events, kind, local date, obscuration or duration, and adaptive framing.

## 3. Global Design System

- Typography:
  - Primary UI sans: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` with `font-synthesis: none` and `text-rendering: optimizeLegibility`.
  - Monospace for data and labels: `'DM Mono', monospace`.
  - Viewport title desktop 25px weight 600, 20px on ≤820px, leading 1.15.
  - Viewport description 11px weight 400, muted #81909b.
  - Brand mark 15px + 10px small, weight 600, uppercase 10px for "Planetarium".
  - Mode eyebrow 10px mono weight 400, uppercase, accent #f0bf55.
  - Section heading 11px mono weight 600, uppercase, #aab4bc.
  - Finder and input text 11–12px mono weight 400, placeholder #5f6c76.
  - Object name card 18px weight 600.
  - Stats labels 8px mono weight 400 uppercase #65737e, values 10px mono weight 500 #d9e1e6.
  - Timeline and badge labels 8px mono weight 400 uppercase #55626c.
  - Time readout 18px mono weight 500 #e3e9ed.

- Color tokens:
  - Shell background #05080c, panel #0b1016, panel soft #10171f, line #26313b, muted #85919d.
  - Accent #f0bf55, cyan #79c5d4, text primary #e7edf2.
  - Top bar and time dock #090d12, globe and eclipse scene backgrounds #02050a and #010307, night sky base #020409 for sun alt < −18°.
  - Twilight stops #091426 → #203c5a → #9a5f50 → #6694b6 → #3e88bd → #2584c4 — 8-stop altitude-driven gradient.
  - Pollution tint #342d35 with 46% blend when sun below −6°.
  - Constellation lines night #8ec6e0 → day #1d4f6e, highlight night #f7c975 → day #6b430f with halo #fff4dd.

- Spacing and surfaces:
  - Desktop two-column: 308px control panel + fluid viewport, time dock 64px header and 92px footer, all layers interactive.
  - Shared component styles for buttons, cards, search pill, nameplates, chip tags, level ladder, city pill, minimap.
  - Shadows, radii, and elevation consistent across cards and sheets.

- Motion language:
  - Eases: ease-out cubic-bezier(.22 1 .36 1), ease-in-out cubic-bezier(.65 0 .35 1).
  - Durations: fast 160ms, base 280ms, slow 520ms.
  - Card appears with 280ms ease-out rising from slight vertical offset and fading in.
  - Globe rotation and sky drag use ease-out with zero-velocity start and end, minimum 300ms, distance-dependent up to 1200ms.
  - Time scrub and play advance update smoothly once per frame.
  - Eclipse framing transitions use base 280ms ease-in-out.
  - When reduced motion is preferred, nonessential motion shortens to near-instant.

- Responsive system:
  - Desktop target 1440×900, mobile target 390×844.
  - ≤820px:
    - Switches to single-column layout.
    - Control panel and eclipse browser become collapsible bottom sheets.
    - Bottom sheets max-height 44% when expanded, 42px when collapsed.
    - Status text reflows.
    - Sky rail narrows to min(286px, calc(100% − 28px)).
    - Time dock reflows to second row layout.
  - ≤480px:
    - Panel max-height 41%.
    - Viewport description line wraps to 220px max-width.
  - Touch targets at least 44px for icon buttons on mobile.
  - Toggle rows 44px min-height.
  - Viewport layer reserved for drag and pinch gestures.
  - Prevents horizontal overflow at 320px width.

## 4. Global Accessibility Requirements

- Semantic structure:
  - header for top bar, main for workspace, aside labeled "Observer controls".
  - section labels for panels and browser.
  - article with live region for object and constellation cards.
  - button elements for all actions.
  - search input with aria-controls and aria-expanded.
  - tablist pattern for Earth | Sky | Eclipses.
- Keyboard: all controls reachable via Tab, Enter activates search result, Escape closes search dropdown, sliders and selects keyboard-operable, constellation and object cards reachable.
- Focus visible via outline 2px solid #79c5d4 with 2px offset.
- Color contrast targets WCAG AA for text over dark shell (#05080c background, #e7edf2 primary text) and for UI labels on panel backgrounds.
- Touch targets at least 44px for icon buttons on mobile. Sky canvas drag reserved for camera movement, control panels retain normal scrolling.
- Document declares lang="en". Text not embedded in images. LTR only in this version.
- Alt text for icons shows text label fallback, raster assets have descriptive purpose.
- Reduced motion respects prefers-reduced-motion.

## 5. Global Content and Data

- Brand and voice:
  - Product name Meridian Planetarium.
  - Intro heading "Choose your horizon" on Earth view load.
  - Voice concise, accurate, and educational, oriented to visual observing.

- Reusable catalog data:
  - Star catalog 145 entries: 37 catalog + 44 zodiac + 64 extended.
  - Constellations 35 entries: 5 catalog + 11 zodiac + 19 extended, including all 12 zodiac and Cepheus with seven principal stars.
  - Deep-sky 10 entries: galaxies, nebulae, clusters with catalog name, type, subtype, constellation, description.
  - Search keys: name, abbreviation, designation, catalog, subtype, constellation.

- Solar System objects:
  - Sun, Moon, naked-eye planets.
  - Each shows magnitude, distance label.
  - Moon shows phase line "Phase · XX%" with phase name and illumination percentage.

- Eclipse timeline dataset:
  - Window several years before and after today.
  - Split Upcoming next 7 and Past last 5.
  - Row fields: badge S or L, kind total or partial or annular or penumbral, peak time in observer local timezone with abbreviation, obscuration percentage or duration minutes.

- Observation planner dataset:
  - For selected object: rise, transit with max altitude, set, quality label, quality bar fill, best window range, summary sentence.
  - Times in observer local timezone.
  - Quality values Excellent, Good, Fair, Poor.

- Shared product assets:
  - Earth color map JPEG `earth-atmosphere.jpg` used for globe color, fallback solid #0b1016.
  - Earth normal map JPEG `earth-normal.jpg` used for globe shading, fallback flat shading.
  - Moon surface JPEG `moon-surface.jpg` used for Moon sphere, fallback flat #e7e2d4.
  - Icons sprite `icons.svg` and `favicon.svg` via open-source icon set, fallback text label.
  - Moon phase textures 128×128 per 4° bucket, ≤90 textures.
  - Planet, sky, and star sprites.
  - Eclipse shadow visuals: soft mark on Earth for solar, faint cone and axis guide in overview only, crimson fill for lunar.

## 6. Product Surfaces

### 6.1 Top Bar and Navigation

- Persistent header with brand mark, three view tabs Earth | Sky | Eclipses using tablist pattern, ephemeris status indicator dot and label.
- Switching tabs shows correct 3D view and hides others. Only one viewport active at a time.
- Top bar remains reachable by keyboard and collapses credit on narrow widths.

### 6.2 Earth View — Choose Your Horizon

- Purpose: select observer location via globe and understand day and night.
- Viewport shows globe with day and night terminator shading driven by current date, starry background, observer marker, textured Earth.
- Interaction:
  - Drag rotates globe, scroll or pinch zooms within 1.65–4.4 distance bounds without clipping.
  - Click on surface sets observer location, updates latitude and longitude inputs and coordinate readout, shows toast "Location selected — entering local sky", after 850 ms switches to Sky tab.
  - Alternative: type latitude −90…90 and longitude −180…180 and press Set position. Out-of-range shows toast error and does not switch view.
  - Press locate icon to use browser geolocation. On deny, toast states permission was not granted.
- Overlay: mode eyebrow, view title "Choose your horizon", description, Enter sky button with selected location label.
- Globe scene updates terminator shading when date changes.

### 6.3 Sky View — Local Horizon

- Purpose: inspect what is above observer horizon now and at other times.
- Viewport shows local sky with visible stars and planets at horizon positions, constellation figures, twilight coloring, compass direction, ecliptic and celestial grid when enabled.
- Canvas supports drag look-around for yaw and pitch, compass heading updates continuously.
- Features:
  - Above the horizon list shows only objects with altitude >0 sorted by brightness with Moon first, altitude badge per row.
  - Clicking an object directly in the sky selects it and opens its information card without moving camera. Double-clicking or choosing from list also centers it in viewport.
  - Object card slides in showing symbol color swatch, kind, name, catalog and constellation line, summary sentence, altitude to 0.1°, azimuth to 0.1° plus compass bearing, magnitude to 0.01, distance label, lunar phase if applicable as "Phase · XX%".
  - Observation planner section shows rise, transit with max altitude badge, set, quality label, quality bar fill, best window time range, summary sentence.
  - Constellation card shows member stars with ability to focus on any member. Selecting constellation via search ensures constellation layer on, selects brightest visible member altitude > −8° preferred, highlights figure.
  - Search in left panel:
    - Input labeled "Find in the sky".
    - Up to 8 results grouped by type.
    - Filters:
      - Constellations by name or abbreviation.
      - Stars by name or designation.
      - Deep-sky by name, catalog, subtype, or constellation.
      - Solar System objects by name.
    - Keyboard: Enter selects first result, Escape closes dropdown.
    - Clicking outside closes dropdown.
    - Deep-sky selection does not show constellation card.
    - Deep-sky selection renders subtype-specific sprite.
  - Sky layers:
    - Constellations toggle shows stick figures.
    - Light pollution toggle adds glow near horizon.
    - Natural light toggle turns daylight and twilight coloring on or off.
    - Ecliptic toggle draws Sun apparent path.
    - Celestial grid toggle shows coordinate lines.
    - Each toggle shows or hides layer immediately without reload.
    - Constellations search auto-enables layer if off.
    - Natural light off forces near-black sky.
    - Light pollution on tints twilight slope toward #342d35 when Sun below −6°.
    - Constellation lines maintain legibility in day and night via luminance-adaptive stroke colors.
  - Compass dial and readout, reset FOV button visible in Sky mode only.

### 6.4 Eclipses View — Eclipse Simulator

- Purpose: browse and inspect solar and lunar eclipses at true scale.
- Layout: observer controls hide, eclipse browser appears over 3D view. Header "Eclipse simulator" invites selection.
- Browser panel:
  - Filter All / Solar / Lunar.
  - Timeline split into Upcoming next 7 and Past last 5, each row shows S/L badge, kind total/partial/annular/penumbral, local timestamp with TZ abbreviation, obscuration % or duration minutes, timezone line.
  - Scale note shows Earth–Moon distance as "XX.X Earth radii".
  - Framing controls switch between close-up suited to event and Full system overview.
- Interaction:
  - Entering tab auto-selects nearest upcoming event.
  - Selecting any row jumps to peak time, pauses playback, resets slider, highlights row, stays in Eclipses view.
  - Solar events default to Earth close-up focused on Earth to see where shadow touches surface, lunar defaults to Moon close-up focused on Moon to show alignment. Full system remains available for true-scale geometry.
  - Framing details: Earth close-up camera within 5 Earth radii, Moon close-up within 1 radius. Lunar close-up tracks Moon as time advances while preserving observer orbit and zoom. Full system shows Earth and Moon at true relative distance.
  - Solar eclipses show soft shadow mark on Earth and faint cone with axis line only in overview.
  - Lunar eclipses show Earth darkening Moon at calculated alignment with warm crimson emissive fill approximating atmospheric red scattering, rotating Earth advances with time.
- Time controls in this mode offer slower speeds: real time, 30s/s, 1m/s, 2m/s, 5m/s with correct default on mode switch, bottom slider scrubs forward and backward.

### 6.5 Time and Playback Controls

- Footer dock persistent across modes.
- Elements: Play/pause button, current time + date readout, ±48h slider with labels, speed selector.
- Behavior:
  - Slider range −48…+48 hours with 0.25h (15 min) step, dragging updates date smoothly once per frame.
  - Typing exact date and time re-parses in observer IANA timezone derived from selected location and resets slider offset to 0.
  - Play advances time at selected speed. Sky offers faster options 15m/s, 1h/s, 6h/s, 1d/s. Eclipses offers slower options real time to 5m/s. Default speed adapts on mode switch.
  - Now button resets anchor to system time.
  - Top-bar dot green for current ephemeris and amber when simulated, label reads "Current ephemeris" vs "Simulated ephemeris".

### 6.6 Search, Cards, and Feedback

- Search pill compact, shows up to 8 results, grouped by type, keyboard navigable.
- Object card and constellation card use live region polite, slide in, remain visible on selection.
- Toasts for location selected, invalid coordinate, permission denied, and other feedback, short and dismissible.
- Cards, controls, and browser panels use paper surfaces #fbf8f1 or tinted with blur, hairline border, radius, shadow as defined in design system.

### 6.7 Responsive Behavior

- All controls reachable on mobile. Observer controls and eclipse timeline become bottom sheets that collapse to compact handles so visualization remains visible.
- No horizontal overflow at 320px width. Touch drags on sky canvas reserved for camera movement, control panels retain normal scrolling.

## 7. Acceptance Criteria

- Load shows Earth with "Choose your horizon" and hides Sky and Eclipses viewports.
- Globe drag rotates and wheel or pinch zooms within bounds.
- Globe click updates observer inputs, shows toast, and auto-switches to Sky after short delay.
- Coordinate inputs validate latitude −90…90 and longitude −180…180 with error toast on invalid.
- Use my location uses browser geolocation with denial toast on block.
- Sky list shows only altitude >0, sorted by brightness, Moon first.
- Single click opens object card without moving camera; double-click or list centers it.
- Object card shows altitude, azimuth with compass, magnitude, distance, and Moon phase when relevant.
- Observation planner shows rise, transit, set, quality, and best window in local time.
- Search returns at most 8 results grouped by type and supports name, abbreviation, designation, catalog, subtype, constellation.
- Search keyboard: Enter picks first, Escape closes, outside click closes.
- Constellation pick centers brightest visible member and highlights figure.
- Deep-sky pick hides constellation card and uses subtype sprite.
- Time slider covers ±48h with 15m steps and updates smoothly.
- Exact date input parses in observer timezone and resets slider offset.
- Play advances at selected speed with correct defaults per mode; Now resets to system time with green current dot versus amber simulated dot.
- Eclipses tab hides observer controls, shows browser with filter, timeline Upcoming ≤7 Past ≤5, each row shows badge, kind, local time with TZ, obscuration or duration.
- Entering Eclipses selects nearest upcoming; row selection jumps to peak, pauses, resets slider, highlights.
- Eclipse framing offers Earth close-up for solar and Moon close-up for lunar plus Full system overview at true distance.
- Eclipse shadows appear in correct framing: solar soft mark and cone in overview only, lunar crimson fill.
- Sky toggles show or hide layers immediately; search auto-enables Constellations if off.
- Visual states for Natural light off and Light pollution on match spec.
- Responsive: 1440×900 and 390×844 both interactive, mobile reflows without overflow, bottom sheets collapse to handles.
- Viewports render visible content in Earth, Sky, and Eclipse modes.
- Keyboard reaches all controls with visible focus ring; semantic landmarks present; contrast meets WCAG AA.
- Touch targets at least 44px on mobile.

