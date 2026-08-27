import { calculateSkySubset } from './astronomy'
import type { ObserverLocation, SkyObject } from './types'

export interface ObservationPlan {
  rise: Date | null
  transit: Date | null
  set: Date | null
  transitAltitude: number | null
  windowStart: Date | null
  windowEnd: Date | null
  windowScore: number
  summary: string
}

interface Sample {
  date: Date
  object: SkyObject
  sunAltitude: number
  moonAltitude: number
  moonPhase: number
  moonSeparation: number
  score: number
}

function separation(first: SkyObject, second: SkyObject) {
  const alt1 = first.altitude * Math.PI / 180
  const alt2 = second.altitude * Math.PI / 180
  const azimuthDifference = (first.azimuth - second.azimuth) * Math.PI / 180
  return Math.acos(Math.max(-1, Math.min(1, Math.sin(alt1) * Math.sin(alt2) + Math.cos(alt1) * Math.cos(alt2) * Math.cos(azimuthDifference)))) * 180 / Math.PI
}

function sample(objectId: string, date: Date, location: ObserverLocation): Sample | null {
  const sky = calculateSkySubset(date, location, [objectId, 'sun', 'moon'])
  const object = sky.find((candidate) => candidate.id === objectId)
  const sun = sky.find((candidate) => candidate.id === 'sun')
  const moon = sky.find((candidate) => candidate.id === 'moon')
  if (!object || !sun || !moon) return null
  const moonSeparation = separation(object, moon)
  const darkness = Math.max(0, Math.min(1, (-sun.altitude - 6) / 12))
  const altitudeQuality = Math.max(0, Math.min(1, (object.altitude - 10) / 50))
  const moonPenalty = moon.altitude > 0
    ? (moon.phase ?? 0) * Math.max(0, 1 - moonSeparation / 90) * 0.45
    : 0
  const score = object.kind === 'sun'
    ? Math.max(0, Math.min(1, object.altitude / 50))
    : object.kind === 'moon'
      ? Math.max(0, Math.min(1, object.altitude / 50))
      : Math.max(0, altitudeQuality * (0.35 + darkness * 0.65) - moonPenalty)
  return { date, object, sunAltitude: sun.altitude, moonAltitude: moon.altitude, moonPhase: moon.phase ?? 0, moonSeparation, score }
}

function interpolateHorizon(first: Sample, second: Sample) {
  const fraction = Math.abs(first.object.altitude) / Math.abs(second.object.altitude - first.object.altitude)
  return new Date(first.date.getTime() + (second.date.getTime() - first.date.getTime()) * fraction)
}

export function createObservationPlan(objectId: string, start: Date, location: ObserverLocation): ObservationPlan {
  const samples: Sample[] = []
  const stepMs = 20 * 60_000
  for (let offset = 0; offset <= 48 * 3_600_000; offset += stepMs) {
    const result = sample(objectId, new Date(start.getTime() + offset), location)
    if (result) samples.push(result)
  }

  let rise: Date | null = null
  let set: Date | null = null
  for (let index = 1; index < samples.length; index += 1) {
    const previous = samples[index - 1]
    const current = samples[index]
    if (!rise && previous.object.altitude < 0 && current.object.altitude >= 0) rise = interpolateHorizon(previous, current)
    if (!set && previous.object.altitude >= 0 && current.object.altitude < 0) set = interpolateHorizon(previous, current)
  }

  const nextDay = samples.filter((entry) => entry.date.getTime() <= start.getTime() + 24 * 3_600_000)
  const transitSample = nextDay.reduce<Sample | null>((best, entry) => !best || entry.object.altitude > best.object.altitude ? entry : best, null)
  const eligible = nextDay.filter((entry) => entry.object.altitude > 10 && entry.score >= 0.28)
  const best = eligible.reduce<Sample | null>((winner, entry) => !winner || entry.score > winner.score ? entry : winner, null)
  let windowStart: Date | null = null
  let windowEnd: Date | null = null
  if (best) {
    const bestIndex = nextDay.indexOf(best)
    let first = bestIndex
    let last = bestIndex
    while (first > 0 && nextDay[first - 1].score >= Math.max(0.25, best.score * 0.72)) first -= 1
    while (last < nextDay.length - 1 && nextDay[last + 1].score >= Math.max(0.25, best.score * 0.72)) last += 1
    windowStart = nextDay[first].date
    windowEnd = new Date(nextDay[last].date.getTime() + stepMs)
  }

  const object = samples[0]?.object
  let summary = 'No useful observing window in the next 24 hours.'
  if (best && object) {
    if (object.kind === 'sun') summary = `Highest daylight altitude is ${Math.round(transitSample?.object.altitude ?? 0)}°.`
    else if (object.kind === 'moon') summary = `Best when the Moon is high; currently ${Math.round(best.moonPhase * 100)}% illuminated.`
    else if (best.moonAltitude > 0 && best.moonPhase > 0.5 && best.moonSeparation < 60) summary = 'Good altitude, but bright moonlight may reduce contrast.'
    else if (best.sunAltitude <= -18) summary = 'Excellent astronomical darkness and useful altitude.'
    else summary = 'Best balance of darkness and altitude in the next 24 hours.'
  }

  return {
    rise,
    transit: transitSample?.date ?? null,
    set,
    transitAltitude: transitSample?.object.altitude ?? null,
    windowStart,
    windowEnd,
    windowScore: best?.score ?? 0,
    summary,
  }
}
