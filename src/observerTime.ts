import tzlookup from 'tz-lookup'
import type { ObserverLocation } from './types'

interface WallTimeParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

export function observerTimeZone(location: ObserverLocation) {
  try {
    return tzlookup(location.latitude, location.longitude)
  } catch {
    return 'UTC'
  }
}

function partsAt(date: Date, timeZone: string): WallTimeParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]))
  return values as unknown as WallTimeParts
}

export function toObserverDateTimeInput(date: Date, location: ObserverLocation) {
  const parts = partsAt(date, observerTimeZone(location))
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`
}

export function fromObserverDateTimeInput(value: string, location: ObserverLocation) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const [, year, month, day, hour, minute] = match.map(Number)
  const desiredWallTime = Date.UTC(year, month - 1, day, hour, minute)
  const timeZone = observerTimeZone(location)

  // Two passes handle offsets whose DST state differs around the initial UTC guess.
  let instant = desiredWallTime
  for (let pass = 0; pass < 2; pass += 1) {
    const actual = partsAt(new Date(instant), timeZone)
    const actualWallTime = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute, actual.second)
    instant += desiredWallTime - actualWallTime
  }
  return new Date(instant)
}

export function formatObserverTime(date: Date, location: ObserverLocation, includeSeconds: boolean) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: observerTimeZone(location),
    hour: '2-digit',
    minute: '2-digit',
    second: includeSeconds ? '2-digit' : undefined,
  }).format(date)
}

export function formatObserverDate(date: Date, location: ObserverLocation) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: observerTimeZone(location),
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}
