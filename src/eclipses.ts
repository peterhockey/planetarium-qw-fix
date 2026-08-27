import * as Astronomy from 'astronomy-engine'

export interface EclipseRecord {
  id: string
  category: 'solar' | 'lunar'
  kind: string
  peak: Date
  obscuration?: number
  durationMinutes?: number
  latitude?: number
  longitude?: number
}

function lunarRecord(info: Astronomy.LunarEclipseInfo): EclipseRecord {
  return {
    id: `lunar-${info.peak.date.toISOString()}`,
    category: 'lunar',
    kind: String(info.kind),
    peak: info.peak.date,
    obscuration: info.obscuration,
    durationMinutes: info.sd_partial > 0 ? info.sd_partial * 2 : info.sd_penum * 2,
  }
}

function solarRecord(info: Astronomy.GlobalSolarEclipseInfo): EclipseRecord {
  return {
    id: `solar-${info.peak.date.toISOString()}`,
    category: 'solar',
    kind: String(info.kind),
    peak: info.peak.date,
    obscuration: info.obscuration,
    latitude: info.latitude,
    longitude: info.longitude,
  }
}

export function eclipseTimeline(center: Date, yearsEachSide = 4) {
  const start = new Date(center)
  start.setUTCFullYear(start.getUTCFullYear() - yearsEachSide)
  const end = new Date(center)
  end.setUTCFullYear(end.getUTCFullYear() + yearsEachSide)
  const records: EclipseRecord[] = []

  let lunar = Astronomy.SearchLunarEclipse(start)
  while (lunar.peak.date <= end) {
    records.push(lunarRecord(lunar))
    lunar = Astronomy.NextLunarEclipse(lunar.peak)
  }
  let solar = Astronomy.SearchGlobalSolarEclipse(start)
  while (solar.peak.date <= end) {
    records.push(solarRecord(solar))
    solar = Astronomy.NextGlobalSolarEclipse(solar.peak)
  }
  return records.sort((first, second) => first.peak.getTime() - second.peak.getTime())
}
