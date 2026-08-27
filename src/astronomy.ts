import * as Astronomy from 'astronomy-engine'
import { constellationForStar, STAR_BY_ID, STARS } from './data/catalog'
import type { ObserverLocation, SkyObject, StarDefinition } from './types'
import { DEEP_SKY_OBJECTS, type DeepSkyDefinition } from './data/deepSky'

const PLANETS = [
  { body: Astronomy.Body.Mercury, color: '#c9b8a3', summary: 'The smallest planet and the closest planet to the Sun.' },
  { body: Astronomy.Body.Venus, color: '#ffe0a8', summary: 'A cloud-covered terrestrial planet and the brightest planet in our sky.' },
  { body: Astronomy.Body.Mars, color: '#ef805b', summary: 'The red planet, colored by iron minerals in its surface dust.' },
  { body: Astronomy.Body.Jupiter, color: '#eac59a', summary: 'The largest planet, with a banded atmosphere and many moons.' },
  { body: Astronomy.Body.Saturn, color: '#ead7a3', summary: 'A gas giant encircled by an extensive system of icy rings.' },
  { body: Astronomy.Body.Uranus, color: '#a8e1e6', summary: 'An ice giant rotating on its side in the outer Solar System.' },
  { body: Astronomy.Body.Neptune, color: '#7198ff', summary: 'A distant blue ice giant with the fastest winds in the Solar System.' },
]

function observer(location: ObserverLocation) {
  return new Astronomy.Observer(location.latitude, location.longitude, 0)
}

function horizontal(date: Date, site: Astronomy.Observer, ra: number, dec: number) {
  const position = Astronomy.Horizon(date, site, ra, dec, 'normal')
  return { altitude: position.altitude, azimuth: position.azimuth }
}

export function equatorialToHorizontal(date: Date, location: ObserverLocation, ra: number, dec: number) {
  return horizontal(date, observer(location), ra, dec)
}

export function sunEquatorial(date: Date) {
  const position = Astronomy.Equator(Astronomy.Body.Sun, date, new Astronomy.Observer(0, 0, 0), true, true)
  return { ra: position.ra, dec: position.dec }
}

function solarSystemObject(
  body: Astronomy.Body,
  date: Date,
  site: Astronomy.Observer,
  color: string,
  summary: string,
): SkyObject {
  const equatorial = Astronomy.Equator(body, date, site, true, true)
  const position = horizontal(date, site, equatorial.ra, equatorial.dec)
  const illumination = Astronomy.Illumination(body, date)
  const phaseAngle = body === Astronomy.Body.Moon ? Astronomy.MoonPhase(date) : undefined
  const kind = body === Astronomy.Body.Sun ? 'sun' : body === Astronomy.Body.Moon ? 'moon' : 'planet'
  return {
    id: body.toLowerCase(),
    name: body,
    kind,
    ...position,
    magnitude: illumination.mag,
    distanceLabel: body === Astronomy.Body.Moon
      ? `${Math.round(illumination.geo_dist * 149_597_870.7).toLocaleString()} km`
      : `${illumination.geo_dist.toFixed(2)} AU`,
    color,
    summary,
    phase: illumination.phase_fraction,
    phaseAngle,
    phaseName: phaseAngle === undefined ? undefined : lunarPhaseName(phaseAngle),
  }
}

export function lunarPhaseName(angle: number) {
  const normalized = ((angle % 360) + 360) % 360
  if (normalized < 22.5 || normalized >= 337.5) return 'New Moon'
  if (normalized < 67.5) return 'Waxing Crescent'
  if (normalized < 112.5) return 'First Quarter'
  if (normalized < 157.5) return 'Waxing Gibbous'
  if (normalized < 202.5) return 'Full Moon'
  if (normalized < 247.5) return 'Waning Gibbous'
  if (normalized < 292.5) return 'Last Quarter'
  return 'Waning Crescent'
}

function starObject(star: StarDefinition, date: Date, site: Astronomy.Observer): SkyObject {
  return {
    id: star.id,
    name: star.name,
    kind: 'star',
    ...horizontal(date, site, star.ra, star.dec),
    magnitude: star.magnitude,
    distanceLabel: `${star.distance.toLocaleString()} light-years`,
    color: star.color,
    summary: star.summary,
    constellation: constellationForStar(star.id),
  }
}

function deepSkyObject(object: DeepSkyDefinition, date: Date, site: Astronomy.Observer): SkyObject {
  return {
    id: object.id,
    name: object.name,
    kind: 'deep-sky',
    subtype: object.subtype,
    catalog: object.catalog,
    angularSize: object.angularSize,
    ...horizontal(date, site, object.ra, object.dec),
    magnitude: object.magnitude,
    distanceLabel: object.distanceLabel,
    color: object.color,
    summary: object.summary,
    constellation: object.constellation,
  }
}

const SOLAR_SYSTEM = [
  { body: Astronomy.Body.Sun, color: '#fff3b0', summary: 'The star at the center of our Solar System.' },
  { body: Astronomy.Body.Moon, color: '#e7e2d4', summary: 'Earth’s natural satellite, shown at its calculated position and phase.' },
  ...PLANETS,
]
const SOLAR_SYSTEM_BY_ID = new Map(SOLAR_SYSTEM.map((entry) => [entry.body.toLowerCase(), entry]))
const DEEP_SKY_BY_ID = new Map(DEEP_SKY_OBJECTS.map((object) => [object.id, object]))

export function calculateSky(date: Date, location: ObserverLocation): SkyObject[] {
  const site = observer(location)
  return [
    ...SOLAR_SYSTEM.map((entry) => solarSystemObject(entry.body, date, site, entry.color, entry.summary)),
    ...DEEP_SKY_OBJECTS.map((object) => deepSkyObject(object, date, site)),
    ...STARS.map((star) => starObject(star, date, site)),
  ]
}

/**
 * Positions only the requested objects. Sweeping a whole night for one object's
 * observing window costs hundreds of samples, and resolving the full catalog at
 * every one of them is wasted work.
 */
export function calculateSkySubset(date: Date, location: ObserverLocation, ids: string[]): SkyObject[] {
  const site = observer(location)
  const objects: SkyObject[] = []
  for (const id of new Set(ids)) {
    const solar = SOLAR_SYSTEM_BY_ID.get(id)
    if (solar) {
      objects.push(solarSystemObject(solar.body, date, site, solar.color, solar.summary))
      continue
    }
    const deepSky = DEEP_SKY_BY_ID.get(id)
    if (deepSky) {
      objects.push(deepSkyObject(deepSky, date, site))
      continue
    }
    const star = STAR_BY_ID.get(id)
    if (star) objects.push(starObject(star, date, site))
  }
  return objects
}

export function formatCoordinates(location: ObserverLocation) {
  const lat = `${Math.abs(location.latitude).toFixed(2)}° ${location.latitude >= 0 ? 'N' : 'S'}`
  const lon = `${Math.abs(location.longitude).toFixed(2)}° ${location.longitude >= 0 ? 'E' : 'W'}`
  return `${lat}, ${lon}`
}

export function subsolarLocation(date: Date): ObserverLocation {
  const equatorial = Astronomy.Equator(Astronomy.Body.Sun, date, new Astronomy.Observer(0, 0, 0), true, true)
  const longitude = ((equatorial.ra - Astronomy.SiderealTime(date)) * 15 + 540) % 360 - 180
  return { latitude: equatorial.dec, longitude, label: 'Subsolar point' }
}

export function sublunarLocation(date: Date): ObserverLocation {
  const j2000 = Astronomy.GeoVector(Astronomy.Body.Moon, date, true)
  const ofDate = Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(date), j2000)
  const equatorial = Astronomy.EquatorFromVector(ofDate)
  const longitude = ((equatorial.ra - Astronomy.SiderealTime(date)) * 15 + 540) % 360 - 180
  return { latitude: equatorial.dec, longitude, label: 'Sublunar point' }
}

export function compassDirection(azimuth: number) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return points[Math.round(azimuth / 45) % 8]
}
