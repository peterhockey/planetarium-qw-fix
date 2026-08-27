import * as THREE from 'three'
import type { ObserverLocation } from './types'

export function globePointToLocation(point: THREE.Vector3): ObserverLocation {
  const normal = point.clone().normalize()
  return {
    latitude: THREE.MathUtils.radToDeg(Math.asin(normal.y)),
    longitude: THREE.MathUtils.radToDeg(Math.atan2(-normal.z, normal.x)),
    label: 'Selected point',
  }
}

export function locationToGlobePoint(location: ObserverLocation) {
  const latitude = THREE.MathUtils.degToRad(location.latitude)
  const longitude = THREE.MathUtils.degToRad(location.longitude)
  return new THREE.Vector3(
    Math.cos(latitude) * Math.cos(longitude),
    Math.sin(latitude),
    -Math.cos(latitude) * Math.sin(longitude),
  )
}
