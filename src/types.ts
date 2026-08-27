export type ViewMode = 'earth' | 'sky' | 'eclipses'

export interface ObserverLocation {
  latitude: number
  longitude: number
  label: string
}

export interface StarDefinition {
  id: string
  name: string
  designation: string
  ra: number
  dec: number
  magnitude: number
  distance: number
  color: string
  summary: string
}

export interface SkyObject {
  id: string
  name: string
  kind: 'star' | 'planet' | 'moon' | 'sun' | 'deep-sky'
  altitude: number
  azimuth: number
  magnitude: number
  distanceLabel: string
  color: string
  summary: string
  constellation?: string
  phase?: number
  phaseAngle?: number
  phaseName?: string
  subtype?: 'galaxy' | 'nebula' | 'cluster'
  catalog?: string
  angularSize?: number
}

export interface ConstellationDefinition {
  name: string
  abbreviation: string
  family: 'constellation' | 'asterism'
  summary: string
  lines: [string, string][]
}

export interface AppState {
  location: ObserverLocation
  date: Date
  view: ViewMode
  playing: boolean
  speedHoursPerSecond: number
  selectedObjectId: string | null
  selectedConstellationName: string | null
  showConstellations: boolean
  showAtmosphere: boolean
  showLightPollution: boolean
  showEcliptic: boolean
  showCelestialGrid: boolean
}
