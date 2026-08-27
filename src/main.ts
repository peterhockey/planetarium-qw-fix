import './style.css'
import { createIcons, CalendarClock, ChevronDown, ChevronRight, CircleGauge, Crosshair, Eclipse, Globe2, Info, LocateFixed, MapPin, Pause, Play, RotateCcw, Search, Sparkles } from 'lucide'
import { calculateSky, compassDirection, formatCoordinates } from './astronomy'
import { GlobeScene } from './scenes/globeScene'
import { SkyScene } from './scenes/skyScene'
import { Store } from './state'
import type { ObserverLocation, SkyObject, ViewMode } from './types'
import { formatObserverDate, formatObserverTime, fromObserverDateTimeInput, observerTimeZone, toObserverDateTimeInput } from './observerTime'
import { CONSTELLATIONS, STARS, constellationByName, constellationMembers } from './data/catalog'
import { createObservationPlan, type ObservationPlan } from './observationPlanner'
import { DEEP_SKY_OBJECTS } from './data/deepSky'
import { eclipseTimeline, type EclipseRecord } from './eclipses'
import { EclipseScene } from './scenes/eclipseScene'

const initialDate = new Date()
const store = new Store({
  location: { latitude: 37.7749, longitude: -122.4194, label: 'San Francisco' },
  date: initialDate,
  view: 'earth',
  playing: false,
  speedHoursPerSecond: 1,
  selectedObjectId: null,
  selectedConstellationName: null,
  showConstellations: true,
  showAtmosphere: true,
  showLightPollution: false,
  showEcliptic: false,
  showCelestialGrid: false,
})

let timeAnchor = new Date(initialDate)
let transitionTimer = 0

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="Meridian Planetarium home">
        <span class="brand-mark"><i data-lucide="sparkles"></i></span>
        <span><strong>Meridian</strong><small>Planetarium</small></span>
      </a>
      <div class="view-switch" role="tablist" aria-label="View mode">
        <button class="view-tab is-active" data-view="earth" role="tab"><i data-lucide="globe-2"></i> Earth</button>
        <button class="view-tab" data-view="sky" role="tab"><i data-lucide="circle-gauge"></i> Sky</button>
        <button class="view-tab" data-view="eclipses" role="tab"><i data-lucide="eclipse"></i> Eclipses</button>
      </div>
      <div class="topbar-meta">
        <span class="live-dot" id="ephemeris-dot"></span><span id="ephemeris-status">Current ephemeris</span>
      </div>
    </header>

    <main class="workspace">
      <aside class="control-panel" aria-label="Observer controls">
        <button class="mobile-panel-toggle" id="mobile-panel-toggle" aria-expanded="true" aria-controls="mobile-panel-content" aria-label="Collapse observer controls" title="Collapse observer controls">
          <span>Controls</span><i data-lucide="chevron-down"></i>
        </button>
        <div class="control-panel-content" id="mobile-panel-content">
        <section class="panel-section finder-section">
          <div class="section-heading"><span>Find in the sky</span><i data-lucide="search"></i></div>
          <div class="finder-input">
            <i data-lucide="search"></i>
            <input id="sky-search" type="search" placeholder="Star or constellation" autocomplete="off" aria-label="Find a star or constellation" aria-controls="search-results" aria-expanded="false">
          </div>
          <div class="search-results" id="search-results" role="listbox"></div>
        </section>

        <section class="panel-section location-section">
          <div class="section-heading"><span>Observer location</span><i data-lucide="map-pin"></i></div>
          <label>Latitude
            <div class="input-unit"><input id="latitude" type="number" min="-90" max="90" step="0.0001" value="37.7749"><span>°</span></div>
          </label>
          <label>Longitude
            <div class="input-unit"><input id="longitude" type="number" min="-180" max="180" step="0.0001" value="-122.4194"><span>°</span></div>
          </label>
          <div class="coordinate-actions">
            <button class="primary-button" id="apply-location"><i data-lucide="crosshair"></i> Set position</button>
            <button class="icon-button bordered" id="locate-me" aria-label="Use my location" title="Use my location"><i data-lucide="locate-fixed"></i></button>
          </div>
          <div class="location-readout"><span class="pin-dot"></span><div><strong id="location-label">San Francisco</strong><small id="coordinate-label"></small></div></div>
        </section>

        <section class="panel-section time-section">
          <div class="section-heading"><span>Date & time</span><i data-lucide="calendar-clock"></i></div>
          <label>Observer date and time<input id="datetime" type="datetime-local"></label>
          <small class="timezone-label" id="timezone-label"></small>
          <button class="text-button" id="reset-now"><i data-lucide="rotate-ccw"></i> Now</button>
        </section>

        <section class="panel-section display-section">
          <div class="section-heading"><span>Sky layers</span><i data-lucide="sparkles"></i></div>
          <label class="toggle-row"><span><strong>Constellations</strong><small>Major asterisms and guides</small></span><input id="constellations" type="checkbox" checked><span class="toggle"></span></label>
          <label class="toggle-row"><span><strong>Natural light</strong><small>Sunlight and twilight color</small></span><input id="atmosphere" type="checkbox" checked><span class="toggle"></span></label>
          <label class="toggle-row"><span><strong>Light pollution</strong><small>Artificial nighttime sky glow</small></span><input id="light-pollution" type="checkbox"><span class="toggle"></span></label>
          <label class="toggle-row"><span><strong>Ecliptic</strong><small>Apparent path of the Sun</small></span><input id="ecliptic" type="checkbox"><span class="toggle"></span></label>
          <label class="toggle-row"><span><strong>Celestial grid</strong><small>Right ascension and declination</small></span><input id="celestial-grid" type="checkbox"><span class="toggle"></span></label>
        </section>

        <section class="panel-section visible-section">
          <div class="section-heading"><span>Above the horizon</span><span class="count" id="visible-count">0</span></div>
          <div class="object-list" id="object-list"></div>
        </section>
        </div>
      </aside>

      <section class="viewport" aria-label="Planetarium visualization">
        <div class="scene-layer is-active" id="earth-scene"></div>
        <div class="scene-layer" id="sky-scene"></div>
        <div class="scene-layer" id="eclipse-scene"></div>
        <div class="scene-vignette"></div>

        <div class="viewport-status">
          <span class="mode-eyebrow" id="mode-eyebrow">World view</span>
          <h1 id="view-title">Choose your horizon</h1>
          <p id="view-description">Drag the globe, then select any point to enter its sky.</p>
        </div>

        <div class="orientation" id="orientation" aria-label="Sky compass">
          <div class="compass-dial"><span class="compass-needle"></span><div id="compass-card"><b>N</b><b>E</b><b>S</b><b>W</b></div></div>
          <div class="compass-readout"><strong id="compass-direction">N</strong><small id="compass-degrees">0°</small></div>
        </div>
        <button class="reset-fov" id="reset-fov" aria-label="Reset field of view" title="Reset field of view"><i data-lucide="rotate-ccw"></i><span>Reset view</span></button>

        <button class="enter-sky" id="enter-sky"><span><small>Selected observer</small><strong id="enter-location">San Francisco</strong></span><i data-lucide="chevron-right"></i></button>

        <div class="sky-rail" id="sky-rail">
        <article class="object-card" id="object-card" aria-live="polite">
          <button class="card-close" id="card-close" aria-label="Close object details">×</button>
          <div class="object-symbol" id="object-symbol"></div>
          <div class="object-heading"><span id="object-kind">Star</span><h2 id="object-name">Sirius</h2><p id="object-constellation">Canis Major</p></div>
          <p class="object-summary" id="object-summary"></p>
          <dl class="object-stats">
            <div><dt>Altitude</dt><dd id="object-altitude"></dd></div>
            <div><dt>Azimuth</dt><dd id="object-azimuth"></dd></div>
            <div><dt>Magnitude</dt><dd id="object-magnitude"></dd></div>
            <div><dt>Distance</dt><dd id="object-distance"></dd></div>
            <div class="phase-stat" id="phase-stat"><dt>Lunar phase</dt><dd id="object-phase"></dd></div>
          </dl>
          <section class="planner" aria-label="Observation planner">
            <div class="planner-heading"><span>Observation planner</span><span id="planner-quality">Fair</span></div>
            <div class="event-strip">
              <div><span>Rise</span><strong id="event-rise">—</strong></div>
              <div><span>Transit</span><strong id="event-transit">—</strong><small id="transit-altitude"></small></div>
              <div><span>Set</span><strong id="event-set">—</strong></div>
            </div>
            <div class="quality-track"><span id="quality-fill"></span></div>
            <p id="planner-window"></p>
            <small id="planner-summary"></small>
          </section>
        </article>

        <article class="constellation-card" id="constellation-card" aria-live="polite">
          <div class="constellation-heading">
            <span id="constellation-type">Constellation</span>
            <strong id="constellation-abbreviation">Ori</strong>
          </div>
          <h2 id="constellation-name">Orion</h2>
          <p id="constellation-summary"></p>
          <div class="constellation-members" id="constellation-members"></div>
        </article>
        </div>

        <section class="eclipse-browser" id="eclipse-browser" aria-label="Eclipse events">
          <button class="eclipse-panel-toggle" id="eclipse-panel-toggle" aria-expanded="true" aria-controls="eclipse-panel-content" aria-label="Collapse eclipse controls" title="Collapse eclipse controls">
            <span>Eclipse controls</span><i data-lucide="chevron-down"></i>
          </button>
          <div class="eclipse-panel-content" id="eclipse-panel-content">
          <div class="eclipse-browser-head">
            <div><span>Orbital simulator</span><h2>Eclipse timeline</h2></div>
            <div class="eclipse-filter" role="group" aria-label="Eclipse type">
              <button class="is-active" data-eclipse-filter="all">All</button>
              <button data-eclipse-filter="solar">Solar</button>
              <button data-eclipse-filter="lunar">Lunar</button>
            </div>
          </div>
          <div class="scale-note"><strong>True Earth–Moon scale</strong><span id="eclipse-distance">—</span></div>
          <div class="eclipse-timezone">Times in <strong id="eclipse-timezone"></strong></div>
          <div class="eclipse-framing" role="group" aria-label="Eclipse camera framing">
            <button id="focus-close">Earth</button>
            <button id="focus-system">Full system</button>
          </div>
          <div class="eclipse-list" id="eclipse-list"></div>
          </div>
        </section>

        <div class="toast" id="toast"><i data-lucide="map-pin"></i><span>Location selected</span></div>
      </section>
    </main>

    <footer class="time-dock">
      <button class="play-button" id="play-time" aria-label="Play time animation"><i class="play-state-icon" data-lucide="play"></i><i class="pause-state-icon" data-lucide="pause"></i></button>
      <div class="time-current"><strong id="time-display"></strong><small id="date-display"></small></div>
      <div class="timeline">
        <input id="time-slider" type="range" min="-48" max="48" step="0.25" value="0" aria-label="Time offset in hours">
        <div class="timeline-labels"><span>−48h</span><span>−24h</span><span id="timeline-anchor">Now</span><span>+24h</span><span>+48h</span></div>
      </div>
      <label class="speed-control">Speed
        <select id="time-speed"><option value="0.25">15m/s</option><option value="1" selected>1h/s</option><option value="6">6h/s</option><option value="24">1d/s</option></select>
      </label>
    </footer>
  </div>
`

createIcons({ icons: { CalendarClock, ChevronDown, ChevronRight, CircleGauge, Crosshair, Eclipse, Globe2, Info, LocateFixed, MapPin, Pause, Play, RotateCcw, Search, Sparkles } })

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const latitudeInput = byId<HTMLInputElement>('latitude')
const longitudeInput = byId<HTMLInputElement>('longitude')
const dateInput = byId<HTMLInputElement>('datetime')
const timeSlider = byId<HTMLInputElement>('time-slider')
const searchInput = byId<HTMLInputElement>('sky-search')
const searchResults = byId<HTMLElement>('search-results')
const objectCard = byId<HTMLElement>('object-card')
const constellationCard = byId<HTMLElement>('constellation-card')
const toast = byId<HTMLElement>('toast')
const timeSpeed = byId<HTMLSelectElement>('time-speed')
const controlPanel = document.querySelector<HTMLElement>('.control-panel')!
const mobilePanelToggle = byId<HTMLButtonElement>('mobile-panel-toggle')
const eclipseBrowser = byId<HTMLElement>('eclipse-browser')
const eclipsePanelToggle = byId<HTMLButtonElement>('eclipse-panel-toggle')
const plannerCache = new Map<string, ObservationPlan>()
const eclipses = eclipseTimeline(new Date())
let eclipseFilter: 'all' | 'solar' | 'lunar' = 'all'
let selectedEclipseCategory: EclipseRecord['category'] = 'solar'
let selectedEclipseId: string | undefined

const skyScene = new SkyScene(
  byId('sky-scene'),
  (object) => selectObject(object),
  (object) => {
    selectObject(object)
    skyScene.focusObject(object.id)
  },
  (name) => selectConstellation(name, false),
  (heading) => updateCompass(heading),
)
const eclipseScene = new EclipseScene(byId('eclipse-scene'))
const globeScene = new GlobeScene(byId('earth-scene'), store.get().location, (location) => {
  setLocation(location)
  globeScene.focusLocation()
  showToast('Location selected — entering local sky')
  window.clearTimeout(transitionTimer)
  transitionTimer = window.setTimeout(() => setView('sky'), 850)
})

function setLocation(location: ObserverLocation) {
  latitudeInput.value = location.latitude.toFixed(4)
  longitudeInput.value = location.longitude.toFixed(4)
  store.update({ location })
  globeScene.updateLocation(location)
  renderEclipseList()
}

function updateCompass(heading: number) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  byId('compass-card').style.transform = `rotate(${-heading}deg)`
  byId('compass-direction').textContent = directions[Math.round(heading / 45) % 8]
  byId('compass-degrees').textContent = `${Math.round(heading)}°`
}

function setView(view: ViewMode) {
  const wasEclipseMode = store.get().view === 'eclipses'
  const enteringEclipseMode = view === 'eclipses'
  if (enteringEclipseMode !== wasEclipseMode) configureTimeSpeeds(enteringEclipseMode)
  if (enteringEclipseMode && !wasEclipseMode) {
    const nextEclipse = eclipses.find((eclipse) => eclipse.peak.getTime() >= Date.now()) ?? eclipses.at(-1)
    if (nextEclipse) {
      selectEclipse(nextEclipse)
      return
    }
  }
  store.update({ view })
}

function configureTimeSpeeds(eclipseMode: boolean) {
  const options = eclipseMode
    ? [
      { value: 1 / 3600, label: 'Real time' },
      { value: 1 / 120, label: '30 sec/s' },
      { value: 1 / 60, label: '1 min/s' },
      { value: 1 / 30, label: '2 min/s' },
      { value: 1 / 12, label: '5 min/s' },
    ]
    : [
      { value: 0.25, label: '15m/s' },
      { value: 1, label: '1h/s' },
      { value: 6, label: '6h/s' },
      { value: 24, label: '1d/s' },
    ]
  timeSpeed.innerHTML = options.map((option) => `<option value="${option.value}">${option.label}</option>`).join('')
  const defaultValue = eclipseMode ? 1 / 120 : 1
  timeSpeed.value = String(defaultValue)
  store.update({ speedHoursPerSecond: defaultValue, playing: false })
}

function selectEclipse(eclipse: EclipseRecord) {
  timeAnchor = new Date(eclipse.peak)
  timeSlider.value = '0'
  selectedEclipseCategory = eclipse.category
  eclipseScene.setEclipseCategory(eclipse.category)
  const closeButton = byId<HTMLButtonElement>('focus-close')
  closeButton.textContent = eclipse.category === 'lunar' ? 'Moon' : 'Earth'
  closeButton.setAttribute('aria-label', `Focus ${closeButton.textContent}`)
  selectedEclipseId = eclipse.id
  store.update({ date: new Date(eclipse.peak), playing: false, view: 'eclipses' })
  if (eclipse.category === 'lunar') eclipseScene.focusMoon()
  else eclipseScene.focusEarth()
  renderEclipseList(eclipse.id)
}

function renderEclipseList(selectedId?: string) {
  selectedId ??= selectedEclipseId
  const now = Date.now()
  const filtered = eclipses.filter((eclipse) => eclipseFilter === 'all' || eclipse.category === eclipseFilter)
  const past = filtered.filter((eclipse) => eclipse.peak.getTime() < now).slice(-5).reverse()
  const upcoming = filtered.filter((eclipse) => eclipse.peak.getTime() >= now).slice(0, 7)
  const timeZone = observerTimeZone(store.get().location)
  byId('eclipse-timezone').textContent = timeZone.replaceAll('_', ' ').replace('/', ' / ')
  const eventFormatter = new Intl.DateTimeFormat(undefined, {
    timeZone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })
  const section = (title: string, records: EclipseRecord[]) => `
    <div class="eclipse-list-section"><span>${title}</span>${records.map((eclipse) => `
      <button class="eclipse-event${eclipse.id === selectedId ? ' is-selected' : ''}" data-eclipse-id="${eclipse.id}">
        <span class="eclipse-type ${eclipse.category}">${eclipse.category === 'solar' ? 'S' : 'L'}</span>
        <span><strong>${eclipse.kind} ${eclipse.category} eclipse</strong><small>${eventFormatter.format(eclipse.peak)}</small></span>
        <span class="eclipse-meta">${eclipse.obscuration !== undefined ? `${Math.round(eclipse.obscuration * 100)}%` : eclipse.durationMinutes ? `${Math.round(eclipse.durationMinutes)}m` : ''}</span>
      </button>`).join('')}</div>`
  byId('eclipse-list').innerHTML = section('Upcoming', upcoming) + section('Past', past)
  byId('eclipse-list').querySelectorAll<HTMLButtonElement>('[data-eclipse-id]').forEach((button) => button.addEventListener('click', () => {
    const eclipse = eclipses.find((candidate) => candidate.id === button.dataset.eclipseId)
    if (eclipse) selectEclipse(eclipse)
  }))
}

function selectObject(
  object: SkyObject,
  constellationName: string | null = object.kind === 'star' ? object.constellation ?? null : null,
) {
  store.update({ selectedObjectId: object.id, selectedConstellationName: constellationName })
  updateObjectCard(object)
}

function selectConstellation(name: string, center: boolean) {
  const constellation = constellationByName(name)
  if (!constellation) return
  const memberIds = new Set(constellationMembers(constellation).map((star) => star.id))
  const members = calculateSky(store.get().date, store.get().location).filter((candidate) => memberIds.has(candidate.id))
  const object = members
    .filter((candidate) => candidate.altitude > -8)
    .sort((first, second) => first.magnitude - second.magnitude)[0]
    ?? members.sort((first, second) => second.altitude - first.altitude)[0]
  if (!object) return
  if (!store.get().showConstellations) {
    byId<HTMLInputElement>('constellations').checked = true
    store.update({ showConstellations: true })
  }
  setView('sky')
  selectObject(object, constellation.name)
  if (center) skyScene.focusObject(object.id)
}

type SearchResult =
  | { type: 'star'; id: string; name: string; detail: string }
  | { type: 'constellation'; id: string; name: string; detail: string }
  | { type: 'object'; id: string; name: string; detail: string }
  | { type: 'deep-sky'; id: string; name: string; detail: string }

function findMatches(query: string): SearchResult[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return []
  const constellations: SearchResult[] = CONSTELLATIONS
    .filter((item) => `${item.name} ${item.abbreviation}`.toLowerCase().includes(normalized))
    .map((item) => ({ type: 'constellation', id: item.name, name: item.name, detail: `${item.family} · ${item.abbreviation}` }))
  const stars: SearchResult[] = STARS
    .filter((star) => `${star.name} ${star.designation}`.toLowerCase().includes(normalized))
    .map((star) => ({ type: 'star', id: star.id, name: star.name, detail: star.designation }))
  const deepSky: SearchResult[] = DEEP_SKY_OBJECTS
    .filter((object) => `${object.name} ${object.catalog} ${object.subtype} ${object.constellation}`.toLowerCase().includes(normalized))
    .map((object) => ({ type: 'deep-sky', id: object.id, name: object.name, detail: `${object.catalog} · ${object.subtype}` }))
  const searchableObjects: SearchResult[] = [
    { type: 'object', id: 'moon', name: 'Moon', detail: 'Earth’s natural satellite' },
    { type: 'object', id: 'sun', name: 'Sun', detail: 'The star at the center of the Solar System' },
  ]
  const solarSystem = searchableObjects.filter((item) => item.name.toLowerCase().includes(normalized))
  return [...solarSystem, ...constellations, ...deepSky, ...stars].slice(0, 8)
}

function chooseSearchResult(result: SearchResult) {
  const sky = calculateSky(store.get().date, store.get().location)
  let object: SkyObject | undefined
  if (result.type === 'star' || result.type === 'object' || result.type === 'deep-sky') {
    object = sky.find((candidate) => candidate.id === result.id)
  } else {
    searchInput.value = result.name
    closeSearchResults()
    selectConstellation(result.id, true)
    return
  }
  if (!object) return
  searchInput.value = result.name
  closeSearchResults()
  setView('sky')
  selectObject(object)
  skyScene.focusObject(object.id)
}

function renderSearchResults() {
  const matches = findMatches(searchInput.value)
  searchResults.innerHTML = matches.map((result, index) => `
    <button class="search-result" role="option" data-result-index="${index}">
      <span><strong>${result.name}</strong><small>${result.detail}</small></span>
      <span class="result-type">${result.type}</span>
    </button>
  `).join('')
  searchResults.classList.toggle('is-visible', matches.length > 0)
  searchInput.setAttribute('aria-expanded', String(matches.length > 0))
  searchResults.querySelectorAll<HTMLButtonElement>('[data-result-index]').forEach((button) => button.addEventListener('click', () => {
    const result = matches[Number(button.dataset.resultIndex)]
    if (result) chooseSearchResult(result)
  }))
}

function closeSearchResults() {
  searchResults.classList.remove('is-visible')
  searchInput.setAttribute('aria-expanded', 'false')
}

function updateObjectCard(object: SkyObject) {
  byId('object-symbol').style.background = object.color
  byId('object-kind').textContent = object.kind
  byId('object-name').textContent = object.name
  byId('object-constellation').textContent = object.catalog
    ? `${object.catalog} · ${object.constellation}`
    : object.constellation ?? (object.kind === 'planet' ? 'Solar System planet' : 'Solar System')
  byId('object-summary').textContent = object.summary
  byId('object-altitude').textContent = `${object.altitude.toFixed(1)}°`
  byId('object-azimuth').textContent = `${object.azimuth.toFixed(1)}° ${compassDirection(object.azimuth)}`
  byId('object-magnitude').textContent = object.magnitude.toFixed(2)
  byId('object-distance').textContent = object.distanceLabel
  byId('phase-stat').classList.toggle('is-visible', object.kind === 'moon')
  byId('object-phase').textContent = object.phaseName && object.phase !== undefined
    ? `${object.phaseName} · ${Math.round(object.phase * 100)}%`
    : ''
  updateObservationPlanner(object)
}

function formatPlanTime(date: Date | null) {
  if (!date) return '—'
  return new Intl.DateTimeFormat(undefined, {
    timeZone: observerTimeZone(store.get().location),
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function updateObservationPlanner(object: SkyObject) {
  const state = store.get()
  const hourKey = Math.floor(state.date.getTime() / 3_600_000)
  const key = `${object.id}:${state.location.latitude.toFixed(3)}:${state.location.longitude.toFixed(3)}:${hourKey}`
  let plan = plannerCache.get(key)
  if (!plan) {
    plan = createObservationPlan(object.id, state.date, state.location)
    plannerCache.set(key, plan)
    if (plannerCache.size > 30) plannerCache.delete(plannerCache.keys().next().value!)
  }
  byId('event-rise').textContent = formatPlanTime(plan.rise)
  byId('event-transit').textContent = formatPlanTime(plan.transit)
  byId('event-set').textContent = formatPlanTime(plan.set)
  byId('transit-altitude').textContent = plan.transitAltitude === null ? '' : `${Math.round(plan.transitAltitude)}° high`
  const quality = plan.windowScore >= 0.72 ? 'Excellent' : plan.windowScore >= 0.48 ? 'Good' : plan.windowScore >= 0.28 ? 'Fair' : 'Poor'
  byId('planner-quality').textContent = quality
  byId('planner-quality').dataset.quality = quality.toLowerCase()
  byId('quality-fill').style.width = `${Math.round(plan.windowScore * 100)}%`
  byId('planner-window').textContent = plan.windowStart && plan.windowEnd
    ? `Best window · ${formatPlanTime(plan.windowStart)}–${formatPlanTime(plan.windowEnd)}`
    : 'No recommended window tonight'
  byId('planner-summary').textContent = plan.summary
}

function updateConstellationCard(object: SkyObject | undefined, selectedConstellationName: string | null | undefined, visible: boolean) {
  const constellation = constellationByName(selectedConstellationName ?? undefined)
  constellationCard.classList.toggle('is-visible', visible && Boolean(constellation))
  if (!constellation) return
  byId('constellation-type').textContent = constellation.family
  byId('constellation-abbreviation').textContent = constellation.abbreviation
  byId('constellation-name').textContent = constellation.name
  byId('constellation-summary').textContent = constellation.summary
  const members = constellationMembers(constellation)
  const selectedObjectId = object?.id
  byId('constellation-members').innerHTML = members.map((star) => `
    <button class="constellation-member${star.id === selectedObjectId ? ' is-selected' : ''}" data-star-id="${star.id}">
      <span class="member-star" style="--star-color:${star.color}"></span>
      <span><strong>${star.name}</strong><small>${star.designation}</small></span>
    </button>
  `).join('')
  byId('constellation-members').querySelectorAll<HTMLButtonElement>('[data-star-id]').forEach((button) => button.addEventListener('click', () => {
    const member = calculateSky(store.get().date, store.get().location).find((candidate) => candidate.id === button.dataset.starId)
    if (!member) return
    selectObject(member, constellation.name)
    skyScene.focusObject(member.id)
  }))
}

function showToast(message: string) {
  toast.querySelector('span')!.textContent = message
  toast.classList.add('is-visible')
  window.setTimeout(() => toast.classList.remove('is-visible'), 2400)
}

function updateObjectList(objects: SkyObject[]) {
  const visibleObjects = objects.filter((object) => object.altitude > 0)
  const prioritized = [...visibleObjects].sort((a, b) => {
    if (a.id === 'moon') return -1
    if (b.id === 'moon') return 1
    return a.magnitude - b.magnitude
  })
  const visible = prioritized.slice(0, 8)
  byId('visible-count').textContent = String(objects.filter((object) => object.altitude > 0).length)
  byId('object-list').innerHTML = visible.map((object) => `
    <button class="object-row" data-object="${object.id}">
      <span class="list-symbol" style="--object-color:${object.color}"></span>
      <span><strong>${object.name}</strong><small>${object.kind}${object.constellation ? ` · ${object.constellation}` : ''}</small></span>
      <span class="altitude">${Math.round(object.altitude)}°</span>
    </button>
  `).join('')
  byId('object-list').querySelectorAll<HTMLButtonElement>('[data-object]').forEach((button) => button.addEventListener('click', () => {
    const object = objects.find((candidate) => candidate.id === button.dataset.object)
    if (object) {
      setView('sky')
      selectObject(object)
      skyScene.focusObject(object.id)
    }
  }))
}

function render(state = store.get()) {
  const objects = calculateSky(state.date, state.location)
  const selected = state.selectedObjectId ? objects.find((object) => object.id === state.selectedObjectId) : undefined
  // Each scene is re-solved only while it is the one on screen. Switching views
  // always runs a render, so the incoming scene is brought up to date before it
  // is shown.
  if (state.view === 'earth') globeScene.updateDate(state.date)
  if (state.view === 'eclipses') eclipseScene.updateDate(state.date)
  if (state.view === 'sky') {
    skyScene.updateSky(
      state.date,
      state.location,
      state.showConstellations,
      state.showAtmosphere,
      state.selectedConstellationName ?? undefined,
      selected?.id,
      state.showEcliptic,
      state.showCelestialGrid,
      state.showLightPollution,
      objects,
    )
  }
  updateObjectList(objects)
  byId('location-label').textContent = state.location.label
  byId('coordinate-label').textContent = formatCoordinates(state.location)
  byId('enter-location').textContent = state.location.label
  byId('time-display').textContent = formatObserverTime(state.date, state.location, state.playing)
  byId('date-display').textContent = formatObserverDate(state.date, state.location)
  const anchorIsNow = Math.abs(timeAnchor.getTime() - Date.now()) < 60_000
  const simulationIsCurrent = Math.abs(state.date.getTime() - Date.now()) < 60_000
  byId('ephemeris-dot').classList.toggle('is-simulated', !simulationIsCurrent)
  byId('ephemeris-status').textContent = simulationIsCurrent ? 'Current ephemeris' : 'Simulated ephemeris'
  byId('timeline-anchor').textContent = anchorIsNow
    ? 'Now'
    : new Intl.DateTimeFormat(undefined, {
      timeZone: observerTimeZone(state.location),
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(timeAnchor)
  byId('timezone-label').textContent = observerTimeZone(state.location).replaceAll('_', ' ').replace('/', ' / ')
  dateInput.value = toObserverDateTimeInput(state.date, state.location)
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => button.classList.toggle('is-active', button.dataset.view === state.view))
  byId('earth-scene').classList.toggle('is-active', state.view === 'earth')
  byId('sky-scene').classList.toggle('is-active', state.view === 'sky')
  byId('eclipse-scene').classList.toggle('is-active', state.view === 'eclipses')
  byId('eclipse-browser').classList.toggle('is-visible', state.view === 'eclipses')
  document.querySelector('.workspace')?.classList.toggle('is-eclipse-mode', state.view === 'eclipses')
  document.querySelector('.workspace')?.classList.toggle('is-sky-mode', state.view === 'sky')
  byId('enter-sky').classList.toggle('is-hidden', state.view !== 'earth')
  byId('orientation').classList.toggle('is-visible', state.view === 'sky')
  byId('reset-fov').classList.toggle('is-visible', state.view === 'sky')
  byId('mode-eyebrow').textContent = state.view === 'earth' ? 'World view' : state.view === 'sky' ? `${state.location.label} · local horizon` : 'Earth–Moon system · true scale'
  byId('view-title').textContent = state.view === 'earth' ? 'Choose your horizon' : state.view === 'sky' ? 'The sky above you' : 'Eclipse simulator'
  byId('view-description').textContent = state.view === 'earth' ? 'Drag the globe, then select any point to enter its sky.' : state.view === 'sky' ? 'Drag to look around. Select a star or planet to inspect it.' : 'Select an eclipse event to inspect the alignment at peak.'
  byId('eclipse-distance').textContent = `${byId('eclipse-scene').querySelector('canvas')?.dataset.moonDistanceRadii ?? '—'} Earth radii · Moon 0.273× Earth radius`
  byId('play-time').classList.toggle('is-playing', state.playing)
  byId('play-time').setAttribute('aria-label', state.playing ? 'Pause time animation' : 'Play time animation')

  // Both cards describe what is in the local sky, so they belong to that view
  // only — they used to linger over the globe and the eclipse simulator.
  const skyCardsVisible = state.view === 'sky'
  if (selected) updateObjectCard(selected)
  objectCard.classList.toggle('is-visible', skyCardsVisible && Boolean(selected))
  updateConstellationCard(selected, state.selectedConstellationName, skyCardsVisible)
}

document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view as ViewMode)))
document.querySelectorAll<HTMLButtonElement>('[data-eclipse-filter]').forEach((button) => button.addEventListener('click', () => {
  eclipseFilter = button.dataset.eclipseFilter as typeof eclipseFilter
  document.querySelectorAll('[data-eclipse-filter]').forEach((candidate) => candidate.classList.toggle('is-active', candidate === button))
  renderEclipseList()
}))
byId('focus-close').addEventListener('click', () => {
  if (selectedEclipseCategory === 'lunar') eclipseScene.focusMoon()
  else eclipseScene.focusEarth()
})
byId('focus-system').addEventListener('click', () => eclipseScene.focusSystem())
byId('enter-sky').addEventListener('click', () => setView('sky'))
byId('reset-fov').addEventListener('click', () => skyScene.resetFieldOfView())
searchInput.addEventListener('input', renderSearchResults)
searchInput.addEventListener('focus', renderSearchResults)
searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSearchResults()
  if (event.key === 'Enter') {
    const first = findMatches(searchInput.value)[0]
    if (first) { event.preventDefault(); chooseSearchResult(first) }
  }
})
document.addEventListener('pointerdown', (event) => {
  if (!(event.target as Element).closest('.finder-section')) closeSearchResults()
})
byId('apply-location').addEventListener('click', () => {
  const latitude = Number(latitudeInput.value)
  const longitude = Number(longitudeInput.value)
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    showToast('Enter latitude −90…90 and longitude −180…180')
    return
  }
  setLocation({ latitude, longitude, label: 'Custom coordinates' })
  globeScene.focusLocation()
  showToast('Observer coordinates updated')
})
byId('locate-me').addEventListener('click', () => {
  if (!navigator.geolocation) { showToast('Geolocation is not available in this browser'); return }
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => { setLocation({ latitude: coords.latitude, longitude: coords.longitude, label: 'Current location' }); globeScene.focusLocation() },
    () => showToast('Location permission was not granted'),
  )
})
function applyDateTimeInput() {
  const date = fromObserverDateTimeInput(dateInput.value, store.get().location)
  if (!date) return
  timeAnchor = date
  timeSlider.value = '0'
  store.update({ date, playing: false })
}

dateInput.addEventListener('input', applyDateTimeInput)
dateInput.addEventListener('change', applyDateTimeInput)
byId('reset-now').addEventListener('click', () => {
  const date = new Date()
  timeAnchor = date
  timeSlider.value = '0'
  store.update({ date, playing: false })
})
// A range input fires far faster than the scene can be rebuilt, so collapse a
// burst of drag events into a single update per animation frame.
let scrubFrame = 0
timeSlider.addEventListener('input', () => {
  if (scrubFrame) return
  scrubFrame = requestAnimationFrame(() => {
    scrubFrame = 0
    store.update({ date: new Date(timeAnchor.getTime() + Number(timeSlider.value) * 3_600_000), playing: false })
  })
})
byId('play-time').addEventListener('click', () => store.update({ playing: !store.get().playing }))
timeSpeed.addEventListener('change', (event) => store.update({ speedHoursPerSecond: Number((event.target as HTMLSelectElement).value) }))
byId<HTMLInputElement>('constellations').addEventListener('change', (event) => store.update({ showConstellations: (event.target as HTMLInputElement).checked }))
byId<HTMLInputElement>('atmosphere').addEventListener('change', (event) => store.update({ showAtmosphere: (event.target as HTMLInputElement).checked }))
byId<HTMLInputElement>('light-pollution').addEventListener('change', (event) => store.update({ showLightPollution: (event.target as HTMLInputElement).checked }))
byId<HTMLInputElement>('ecliptic').addEventListener('change', (event) => store.update({ showEcliptic: (event.target as HTMLInputElement).checked }))
byId<HTMLInputElement>('celestial-grid').addEventListener('change', (event) => store.update({ showCelestialGrid: (event.target as HTMLInputElement).checked }))
byId('card-close').addEventListener('click', () => { objectCard.classList.remove('is-visible'); constellationCard.classList.remove('is-visible'); store.update({ selectedObjectId: null, selectedConstellationName: null }) })
mobilePanelToggle.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('is-collapsed')
  mobilePanelToggle.setAttribute('aria-expanded', String(!collapsed))
  mobilePanelToggle.setAttribute('aria-label', `${collapsed ? 'Expand' : 'Collapse'} observer controls`)
  mobilePanelToggle.title = `${collapsed ? 'Expand' : 'Collapse'} observer controls`
})
eclipsePanelToggle.addEventListener('click', () => {
  const collapsed = eclipseBrowser.classList.toggle('is-collapsed')
  eclipsePanelToggle.setAttribute('aria-expanded', String(!collapsed))
  eclipsePanelToggle.setAttribute('aria-label', `${collapsed ? 'Expand' : 'Collapse'} eclipse controls`)
  eclipsePanelToggle.title = `${collapsed ? 'Expand' : 'Collapse'} eclipse controls`
})

store.subscribe((state) => render(state))
render()

let lastFrame = performance.now()
let playbackAccumulator = 0
function animateTime(now: number) {
  const deltaSeconds = Math.min((now - lastFrame) / 1000, 0.25)
  lastFrame = now
  const state = store.get()
  if (state.playing) {
    playbackAccumulator += deltaSeconds
    if (playbackAccumulator >= 0.1) {
      const date = new Date(state.date.getTime() + playbackAccumulator * state.speedHoursPerSecond * 3_600_000)
      playbackAccumulator = 0
      const offset = (date.getTime() - timeAnchor.getTime()) / 3_600_000
      if (offset > 48) timeAnchor = new Date(date)
      timeSlider.value = String(offset > 48 ? 0 : offset)
      store.update({ date })
    }
  }
  requestAnimationFrame(animateTime)
}
requestAnimationFrame(animateTime)
renderEclipseList()
