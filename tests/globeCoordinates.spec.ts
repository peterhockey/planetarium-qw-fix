import { expect, test } from '@playwright/test'
import { globePointToLocation, locationToGlobePoint } from '../src/globeCoordinates'
import { CONSTELLATIONS, constellationByName, constellationMembers } from '../src/data/catalog'
import { lunarPhaseName, sublunarLocation, subsolarLocation } from '../src/astronomy'
import { createObservationPlan } from '../src/observationPlanner'
import { DEEP_SKY_OBJECTS } from '../src/data/deepSky'
import { eclipseTimeline } from '../src/eclipses'

test('round trips representative globe coordinates', () => {
  const locations = [
    { latitude: 31.76, longitude: -100, label: 'Texas' },
    { latitude: 29.5, longitude: 9.07, label: 'North Africa' },
    { latitude: -33.87, longitude: 151.21, label: 'Sydney' },
  ]

  for (const location of locations) {
    const result = globePointToLocation(locationToGlobePoint(location))
    expect(result.latitude).toBeCloseTo(location.latitude, 5)
    expect(result.longitude).toBeCloseTo(location.longitude, 5)
  }
})

test('includes the eight requested Gemini member stars', () => {
  const gemini = constellationByName('Gemini')
  expect(gemini).toBeDefined()
  const members = constellationMembers(gemini!).map((star) => star.name).sort()
  expect(members).toEqual([
    'Alhena',
    'Alzirr',
    'Castor',
    'Mebsuta',
    'Pollux',
    'Posterior',
    'Propus',
    'Wasat',
  ])
})

test('includes all twelve classical zodiac constellations with members', () => {
  const zodiac = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
  const catalogNames = new Set(CONSTELLATIONS.map((constellation) => constellation.name))
  for (const name of zodiac) {
    expect(catalogNames.has(name)).toBe(true)
    expect(constellationMembers(constellationByName(name)!).length).toBeGreaterThanOrEqual(3)
  }
})

test('includes the requested northern and equatorial constellation catalog', () => {
  const requested = [
    'Ursa Major', 'Ursa Minor', 'Cassiopeia', 'Cygnus', 'Pegasus', 'Perseus',
    'Andromeda', 'Hercules', 'Draco', 'Boötes', 'Lyra', 'Aquila', 'Auriga',
    'Orion', 'Canis Major', 'Canis Minor', 'Crux', 'Centaurus', 'Hydra', 'Cetus',
  ]
  for (const name of requested) {
    const constellation = constellationByName(name)
    expect(constellation, name).toBeDefined()
    expect(constellationMembers(constellation!).length, name).toBeGreaterThanOrEqual(2)
  }
})

test('includes Cepheus and its principal stars', () => {
  const cepheus = constellationByName('Cepheus')
  expect(cepheus?.abbreviation).toBe('Cep')
  expect(constellationMembers(cepheus!).map((member) => member.name)).toEqual(expect.arrayContaining([
    'Alderamin', 'Alfirk', 'Errai', 'Delta Cephei', 'Zeta Cephei', 'Iota Cephei', 'Kurhah',
  ]))
})

test('names all eight lunar phase sectors', () => {
  expect([0, 45, 90, 135, 180, 225, 270, 315].map(lunarPhaseName)).toEqual([
    'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
    'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent',
  ])
})

test('moves the subsolar point as time advances', () => {
  const first = subsolarLocation(new Date('2026-07-21T00:00:00Z'))
  const second = subsolarLocation(new Date('2026-07-21T12:00:00Z'))
  const angularDistance = Math.abs(((second.longitude - first.longitude + 540) % 360) - 180)
  expect(angularDistance).toBeGreaterThan(170)
  expect(angularDistance).toBeLessThan(190)
})

test('calculates a changing sublunar point', () => {
  const first = sublunarLocation(new Date('2026-07-21T00:00:00Z'))
  const second = sublunarLocation(new Date('2026-07-21T06:00:00Z'))
  expect(first.latitude).toBeGreaterThanOrEqual(-30)
  expect(first.latitude).toBeLessThanOrEqual(30)
  expect(Math.abs(second.longitude - first.longitude)).toBeGreaterThan(60)
})

test('plans rise, transit, set, and a viewing window', () => {
  const plan = createObservationPlan('sirius', new Date('2026-01-15T00:00:00Z'), {
    latitude: 37.7749,
    longitude: -122.4194,
    label: 'San Francisco',
  })
  expect(plan.transit).not.toBeNull()
  expect(plan.transitAltitude).toBeGreaterThan(30)
  expect(plan.rise).not.toBeNull()
  expect(plan.set).not.toBeNull()
  expect(plan.windowStart).not.toBeNull()
  expect(plan.windowEnd!.getTime()).toBeGreaterThan(plan.windowStart!.getTime())
})

test('includes galaxies, nebulae, and clusters in the deep-sky catalog', () => {
  expect(new Set(DEEP_SKY_OBJECTS.map((object) => object.subtype))).toEqual(new Set(['galaxy', 'nebula', 'cluster']))
  expect(DEEP_SKY_OBJECTS.find((object) => object.catalog.includes('M31'))?.name).toBe('Andromeda Galaxy')
  expect(DEEP_SKY_OBJECTS.find((object) => object.catalog.includes('M42'))?.name).toBe('Orion Nebula')
})

test('generates past and upcoming solar and lunar eclipse events', () => {
  const center = new Date('2026-07-22T00:00:00Z')
  const timeline = eclipseTimeline(center, 2)
  expect(timeline.some((eclipse) => eclipse.category === 'solar')).toBe(true)
  expect(timeline.some((eclipse) => eclipse.category === 'lunar')).toBe(true)
  expect(timeline.some((eclipse) => eclipse.peak < center)).toBe(true)
  expect(timeline.some((eclipse) => eclipse.peak > center)).toBe(true)
})
