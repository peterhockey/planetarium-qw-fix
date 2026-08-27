import * as THREE from 'three'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { calculateSky, equatorialToHorizontal } from '../astronomy'
import { CONSTELLATIONS } from '../data/catalog'
import type { ObserverLocation, SkyObject } from '../types'
import { BaseScene } from './baseScene'
import { moonPhaseTexture } from './celestialTextures'

// Constellation figures have to stay legible against everything from a black
// midnight sky to a bright blue midday one, so the stroke colour is chosen from
// how luminous the sky behind it actually is rather than from a fixed palette.
// Both ends stay within the sky's own hue family — a near-black stroke reads as
// a hole punched in the daytime blue rather than as part of the scene.
const LINE_NIGHT = '#8ec6e0'
const LINE_DAY = '#1d4f6e'
const HIGHLIGHT_NIGHT = '#f7c975'
const HIGHLIGHT_DAY = '#6b430f'
const HIGHLIGHT_HALO_DAY = '#fff4dd'
const STAR_CONTRAST_DAY = '#1a4a66'

function srgbLuminance(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16)
  const red = ((value >> 16) & 255) / 255
  const green = ((value >> 8) & 255) / 255
  const blue = (value & 255) / 255
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

const SKY_STOPS = [
  { altitude: -90, color: '#020409' },
  { altitude: -18, color: '#030711' },
  { altitude: -12, color: '#091426' },
  { altitude: -6, color: '#203c5a' },
  { altitude: -1, color: '#9a5f50' },
  { altitude: 6, color: '#6694b6' },
  { altitude: 25, color: '#3e88bd' },
  { altitude: 90, color: '#2584c4' },
].map((stop) => ({ ...stop, luminance: srgbLuminance(stop.color) }))

const POLLUTION_TINT = '#342d35'
const LIGHTS_OFF = '#020409'
const LIGHTS_OFF_POLLUTED = '#171b25'

export class SkyScene extends BaseScene {
  private readonly objects = new THREE.Group()
  private readonly lines = new THREE.Group()
  private readonly guides = new THREE.Group()
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private readonly clickable: THREE.Object3D[] = []
  private yaw = 0
  private pitch = 0.27
  private dragging = false
  private dragStart = new THREE.Vector2()
  private previousPointer = new THREE.Vector2()
  private targetYaw = 0
  private targetPitch = 0.27
  private skyObjects: SkyObject[] = []
  private lastClickedObjectId: string | null = null
  private lastClickTime = 0
  private targetFov = 55
  private readonly activePointers = new Map<number, THREE.Vector2>()
  private pinchDistance = 0
  private pinching = false
  private readonly onHeadingChange: (heading: number) => void
  private readonly textures = new Map<string, THREE.CanvasTexture>()
  private readonly disposables: { dispose(): void }[] = []
  private readonly lineMaterials = new Set<LineMaterial>()
  private readonly lineResolution = new THREE.Vector2(1, 1)
  private readonly unitSphere = new THREE.SphereGeometry(1, 10, 8)
  private readonly hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })

  constructor(
    container: HTMLElement,
    onSelect: (object: SkyObject) => void,
    onCenter: (object: SkyObject) => void,
    onSelectConstellation: (name: string) => void,
    onHeadingChange: (heading: number) => void,
  ) {
    super(container, new THREE.Vector3(0, 0.35, 0))
    this.onHeadingChange = onHeadingChange
    this.scene.background = new THREE.Color('#020409')
    this.raycaster.params.Line = { threshold: 0.12 }
    // LineSegments2 picks in screen space, so the threshold pads the stroke width in pixels.
    this.raycaster.params.Line2 = { threshold: 8 }
    this.root.add(this.objects, this.guides, this.lines)
    this.createEnvironment()
    this.resize()

    const canvas = this.renderer.domElement
    canvas.style.touchAction = 'none'
    canvas.addEventListener('pointerdown', (event) => {
      this.activePointers.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY))
      if (this.activePointers.size === 2) {
        this.pinchDistance = this.pointerDistance()
        this.pinching = true
        this.dragging = false
      }
      this.dragging = true
      this.dragStart.set(event.clientX, event.clientY)
      this.previousPointer.copy(this.dragStart)
      try { canvas.setPointerCapture(event.pointerId) } catch { /* Synthetic pointers may not be capturable. */ }
    })
    canvas.addEventListener('pointermove', (event) => {
      if (this.activePointers.has(event.pointerId)) {
        this.activePointers.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY))
      }
      if (this.activePointers.size === 2) {
        const distance = this.pointerDistance()
        if (this.pinchDistance > 0) this.adjustFov((this.pinchDistance - distance) * 0.18)
        this.pinchDistance = distance
        return
      }
      if (!this.dragging) return
      this.targetYaw -= (event.clientX - this.previousPointer.x) * 0.005
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + (event.clientY - this.previousPointer.y) * 0.004, -0.15, 1.35)
      this.previousPointer.set(event.clientX, event.clientY)
    })
    canvas.addEventListener('pointerup', (event) => {
      this.dragging = false
      this.activePointers.delete(event.pointerId)
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      if (this.pinching) {
        if (this.activePointers.size === 0) this.pinching = false
        return
      }
      if (this.dragStart.distanceTo(new THREE.Vector2(event.clientX, event.clientY)) > 5) return
      const rect = canvas.getBoundingClientRect()
      this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      this.raycaster.setFromCamera(this.pointer, this.camera)
      const hits = this.raycaster.intersectObjects(this.clickable, false)
      const hit = hits.find((candidate) => {
        const skyObject = candidate.object.userData.skyObject as SkyObject | undefined
        return skyObject && skyObject.kind !== 'star'
      }) ?? hits.find((candidate) => candidate.object.userData.skyObject) ?? hits[0]
      const object = hit?.object.userData.skyObject as SkyObject | undefined
      const constellationName = hit?.object.userData.constellationName as string | undefined
      if (!object && constellationName) {
        onSelectConstellation(constellationName)
        return
      }
      if (!object) return
      const now = performance.now()
      const isDoubleClick = object.id === this.lastClickedObjectId && now - this.lastClickTime <= 500
      this.lastClickedObjectId = object.id
      this.lastClickTime = now
      if (isDoubleClick) {
        this.lastClickedObjectId = null
        onCenter(object)
      } else {
        onSelect(object)
      }
    })
    canvas.addEventListener('pointercancel', (event) => {
      this.activePointers.delete(event.pointerId)
      this.dragging = false
      if (this.activePointers.size === 0) this.pinching = false
    })
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault()
      this.adjustFov(event.deltaY * 0.035)
    }, { passive: false })
  }

  protected canvasLabel() { return 'Interactive celestial hemisphere. Drag to look around, scroll to zoom, and select an object.' }

  updateSky(
    date: Date,
    location: ObserverLocation,
    showConstellations: boolean,
    showAtmosphere: boolean,
    highlightedConstellation?: string,
    selectedObjectId?: string,
    showEcliptic = false,
    showCelestialGrid = false,
    showLightPollution = false,
    precomputedObjects?: SkyObject[],
  ) {
    this.renderer.domElement.dataset.highlightedConstellation = highlightedConstellation ?? ''
    this.renderer.domElement.dataset.selectedObject = selectedObjectId ?? ''
    this.skyObjects = precomputedObjects ?? calculateSky(date, location)
    const sunAltitude = this.skyObjects.find((object) => object.id === 'sun')?.altitude ?? -90
    const naturalStarVisibility = THREE.MathUtils.clamp((-sunAltitude + 4) / 12, 0.07, 1)
    const lightPollutionFactor = showLightPollution ? 0.42 : 1
    const starVisibility = naturalStarVisibility * lightPollutionFactor
    const sky = this.skyAppearance(sunAltitude, showAtmosphere, showLightPollution)
    // 0 while the sky is dark enough for luminous marks, 1 once it is bright
    // enough that only dark marks read against it.
    const dayFactor = THREE.MathUtils.smoothstep(sky.luminance, 0.18, 0.42)
    this.releaseSceneResources()
    this.clickable.length = 0

    for (const object of this.skyObjects) {
      if (object.altitude < -8) continue
      const position = this.toPosition(object.altitude, object.azimuth, 8.4)
      if (object.kind === 'star') {
        const isSelected = object.id === selectedObjectId
        const brightness = THREE.MathUtils.clamp((3.5 - object.magnitude) / 4.5, 0.18, 1)
        const coreScale = (0.052 + brightness * 0.058) * (isSelected ? 1.65 : 1)
        this.addSprite(this.starCoreTexture(object.color), position, coreScale, {
          opacity: isSelected ? 1 : starVisibility,
          additive: true,
        })

        const haloScale = (0.09 + brightness * 0.11) * (isSelected ? 1.45 : 1)
        this.addSprite(this.starHaloTexture(object.color), position, haloScale, {
          opacity: (isSelected ? 1 : starVisibility) * (isSelected ? 0.72 : 0.18 + brightness * 0.32),
          additive: true,
        })

        // Additive marks vanish over a bright sky, so fade in an opaque dark dot
        // to keep the figure's vertices readable in daylight.
        if (dayFactor > 0.02) {
          this.addSprite(this.starContrastTexture(), position, coreScale * 0.86, {
            opacity: dayFactor * (0.24 + brightness * 0.46) * (isSelected ? 1 : 0.92),
          })
        }

        if (isSelected) {
          this.addSprite(this.selectionRingTexture(), position, 0.27, { opacity: 0.9 })
        }

        this.addHitTarget(object, position, 0.11)
        continue
      }

      if (object.kind === 'moon') {
        this.addSprite(moonPhaseTexture(object.phaseAngle ?? 180), position, 0.42, {
          opacity: object.altitude < 0 ? 0.2 : 1,
        })
        this.addHitTarget(object, position, 0.22)
        continue
      }

      if (object.kind === 'deep-sky') {
        const apparentScale = THREE.MathUtils.clamp(0.18 + Math.log10(Math.max(1, object.angularSize ?? 1)) * 0.13, 0.18, 0.48)
        this.addSprite(this.deepSkyTexture(object.subtype ?? 'cluster', object.color), position, apparentScale, {
          opacity: object.altitude < 0 ? 0.12 : starVisibility * 0.82,
          additive: true,
        })
        this.addHitTarget(object, position, Math.max(0.15, apparentScale * 0.42))
        continue
      }

      if (object.kind === 'planet') {
        this.addSprite(this.planetTexture(object.color), position, 0.24, {
          opacity: object.altitude < 0 ? 0.2 : 1,
        })
        this.addHitTarget(object, position, 0.13)
        if (object.altitude > 0) {
          this.addSprite(this.glowTexture(object.color), position, 0.34, { opacity: 0.12 })
        }
        continue
      }

      const marker = new THREE.Mesh(this.unitSphere, this.trackMaterial(new THREE.MeshBasicMaterial({
        color: object.color,
        transparent: object.altitude < 0,
        opacity: object.altitude < 0 ? 0.18 : 1,
      })))
      marker.position.copy(position)
      marker.scale.setScalar(0.25)
      marker.userData.skyObject = object
      this.objects.add(marker)
      this.clickable.push(marker)

      if (object.altitude > 0) {
        this.addSprite(this.glowTexture(object.color), position, 1.8, { opacity: 0.5 })
      }
    }

    if (showConstellations) this.createConstellations(highlightedConstellation, dayFactor)
    if (showCelestialGrid) this.createCelestialGrid(date, location)
    if (showEcliptic) this.createEcliptic(date, location)
    this.renderer.domElement.dataset.eclipticVisible = String(showEcliptic)
    this.renderer.domElement.dataset.celestialGridVisible = String(showCelestialGrid)
    this.scene.background = sky.color
    this.renderer.domElement.dataset.sunAltitude = sunAltitude.toFixed(2)
    this.renderer.domElement.dataset.lightLevel = this.lightLevelName(sunAltitude, showAtmosphere)
    this.renderer.domElement.dataset.lightPollution = String(showLightPollution)
  }

  focusObject(id: string) {
    const object = this.skyObjects.find((candidate) => candidate.id === id)
    if (!object) return
    this.targetYaw = -THREE.MathUtils.degToRad(object.azimuth)
    this.targetPitch = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(object.altitude), -0.1, 1.25)
  }

  resetFieldOfView() {
    this.targetFov = 55
  }

  protected resize() {
    super.resize()
    // BaseScene resizes from its own constructor, before these fields exist.
    if (!this.lineResolution) return
    this.renderer.getSize(this.lineResolution)
    for (const material of this.lineMaterials) material.resolution.copy(this.lineResolution)
  }

  /**
   * The sky is rebuilt from scratch on every update, so anything allocated for
   * the previous build has to be handed back to the GPU. Cached textures and
   * the shared hit-target geometry survive; everything else is per-build.
   */
  private releaseSceneResources() {
    for (const resource of this.disposables) resource.dispose()
    this.disposables.length = 0
    this.lineMaterials.clear()
    this.objects.clear()
    this.lines.clear()
    this.guides.clear()
  }

  private trackMaterial<T extends THREE.Material>(material: T) {
    this.disposables.push(material)
    return material
  }

  private addSprite(
    map: THREE.Texture,
    position: THREE.Vector3,
    scale: number,
    options: { opacity: number; additive?: boolean },
  ) {
    const sprite = new THREE.Sprite(this.trackMaterial(new THREE.SpriteMaterial({
      map,
      transparent: true,
      opacity: options.opacity,
      depthWrite: false,
      blending: options.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })))
    sprite.position.copy(position)
    sprite.scale.setScalar(scale)
    this.objects.add(sprite)
    return sprite
  }

  private addHitTarget(object: SkyObject, position: THREE.Vector3, radius: number) {
    const hitTarget = new THREE.Mesh(this.unitSphere, this.hitMaterial)
    hitTarget.position.copy(position)
    hitTarget.scale.setScalar(radius)
    hitTarget.userData.skyObject = object
    this.objects.add(hitTarget)
    this.clickable.push(hitTarget)
  }

  private lineMaterial(options: { color: string; linewidth: number; opacity: number; additive?: boolean }) {
    const material = new LineMaterial({
      color: new THREE.Color(options.color).getHex(),
      linewidth: options.linewidth,
      transparent: true,
      opacity: options.opacity,
      depthWrite: false,
      blending: options.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    material.resolution.copy(this.lineResolution)
    this.lineMaterials.add(material)
    this.disposables.push(material)
    return material
  }

  private cachedTexture(key: string, draw: () => HTMLCanvasElement) {
    let texture = this.textures.get(key)
    if (!texture) {
      texture = new THREE.CanvasTexture(draw())
      this.textures.set(key, texture)
    }
    return texture
  }

  protected updateFrame() {
    this.yaw += (this.targetYaw - this.yaw) * 0.1
    this.pitch += (this.targetPitch - this.pitch) * 0.1
    const direction = new THREE.Vector3(
      Math.sin(-this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(-this.yaw) * Math.cos(this.pitch),
    )
    this.camera.lookAt(this.camera.position.clone().add(direction))
    this.onHeadingChange((THREE.MathUtils.radToDeg(-this.yaw) % 360 + 360) % 360)
    if (Math.abs(this.camera.fov - this.targetFov) > 0.01) {
      this.camera.fov += (this.targetFov - this.camera.fov) * 0.14
      this.camera.updateProjectionMatrix()
    }
    this.renderer.domElement.dataset.fov = this.camera.fov.toFixed(1)
    this.renderer.domElement.dataset.pitch = this.pitch.toFixed(3)
  }

  private adjustFov(delta: number) {
    this.targetFov = THREE.MathUtils.clamp(this.targetFov + delta, 35, 105)
  }

  private pointerDistance() {
    const pointers = [...this.activePointers.values()]
    return pointers.length === 2 ? pointers[0].distanceTo(pointers[1]) : 0
  }

  private toPosition(altitude: number, azimuth: number, radius: number) {
    const altitudeRadians = THREE.MathUtils.degToRad(altitude)
    const azimuthRadians = THREE.MathUtils.degToRad(azimuth)
    const horizontal = Math.cos(altitudeRadians) * radius
    return new THREE.Vector3(Math.sin(azimuthRadians) * horizontal, Math.sin(altitudeRadians) * radius, -Math.cos(azimuthRadians) * horizontal)
  }

  private createEnvironment() {
    const grid = new THREE.PolarGridHelper(8.3, 16, 8, 64, '#2f6680', '#183143')
    const gridMaterial = grid.material as THREE.LineBasicMaterial
    gridMaterial.transparent = true
    gridMaterial.opacity = 0.34
    this.scene.add(grid)

    const horizon = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, index) => {
        const angle = index / 128 * Math.PI * 2
        return new THREE.Vector3(Math.sin(angle) * 8.35, 0.02, -Math.cos(angle) * 8.35)
      })),
      new THREE.LineBasicMaterial({ color: '#66a8bd', transparent: true, opacity: 0.7 }),
    )
    this.scene.add(horizon)

    for (const [label, azimuth] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]] as [string, number][]) {
      const sprite = this.textSprite(label)
      sprite.position.copy(this.toPosition(2, azimuth, 7.9))
      sprite.scale.set(0.65, 0.32, 1)
      this.scene.add(sprite)
    }
  }

  private createConstellations(highlightedConstellation: string | undefined, dayFactor: number) {
    const visible = new Map(this.skyObjects.filter((object) => object.kind === 'star' && object.altitude > -4).map((object) => [object.id, object]))
    const strokeColor = `#${new THREE.Color(LINE_NIGHT).lerp(new THREE.Color(LINE_DAY), dayFactor).getHexString()}`
    const highlightColor = `#${new THREE.Color(HIGHLIGHT_NIGHT).lerp(new THREE.Color(HIGHLIGHT_DAY), dayFactor).getHexString()}`
    const nightFactor = 1 - dayFactor

    for (const constellation of CONSTELLATIONS) {
      const points: number[] = []
      for (const [fromId, toId] of constellation.lines) {
        const from = visible.get(fromId)
        const to = visible.get(toId)
        if (!from || !to) continue
        points.push(...this.toPosition(from.altitude, from.azimuth, 8.36).toArray(), ...this.toPosition(to.altitude, to.azimuth, 8.36).toArray())
      }
      if (!points.length) continue
      const geometry = new LineSegmentsGeometry().setPositions(points)
      this.disposables.push(geometry)
      const isHighlighted = constellation.name === highlightedConstellation

      // A wide additive pass under a narrow opaque one reads as a glow at night.
      // In daylight it is dropped for ordinary figures, where a bloom would only
      // muddy the stroke, but kept for the selected one — there it turns into a
      // pale halo that separates the dark stroke from the blue behind it.
      const glowOpacity = isHighlighted ? 0.34 * nightFactor + 0.4 * dayFactor : 0.12 * nightFactor
      if (glowOpacity > 0.01) {
        const glow = new LineSegments2(geometry, this.lineMaterial({
          color: isHighlighted
            ? `#${new THREE.Color(HIGHLIGHT_NIGHT).lerp(new THREE.Color(HIGHLIGHT_HALO_DAY), dayFactor).getHexString()}`
            : LINE_NIGHT,
          linewidth: isHighlighted ? 11 : 8,
          opacity: glowOpacity,
          additive: true,
        }))
        glow.renderOrder = isHighlighted ? 1 : 0
        this.lines.add(glow)
      }

      const line = new LineSegments2(geometry, this.lineMaterial({
        color: isHighlighted ? highlightColor : strokeColor,
        linewidth: isHighlighted ? 2.4 : 1.4,
        opacity: isHighlighted ? 0.92 : 0.48 + dayFactor * 0.24,
      }))
      line.renderOrder = isHighlighted ? 3 : 2
      line.userData.constellationName = constellation.name
      this.lines.add(line)
      this.clickable.push(line)
    }
  }

  private createCelestialGrid(date: Date, location: ObserverLocation) {
    const material = this.trackMaterial(new THREE.LineBasicMaterial({ color: '#47758d', transparent: true, opacity: 0.25, depthWrite: false }))
    for (const declination of [-60, -30, 0, 30, 60]) {
      const coordinates = Array.from({ length: 97 }, (_, index) => ({ ra: index / 4, dec: declination }))
      this.addCoordinateSegments(coordinates, date, location, material)
    }
    for (let rightAscension = 0; rightAscension < 24; rightAscension += 2) {
      const coordinates = Array.from({ length: 65 }, (_, index) => ({ ra: rightAscension, dec: -80 + index * 2.5 }))
      this.addCoordinateSegments(coordinates, date, location, material)
    }
  }

  private createEcliptic(date: Date, location: ObserverLocation) {
    const obliquity = THREE.MathUtils.degToRad(23.4393)
    const coordinates = Array.from({ length: 145 }, (_, index) => {
      const longitude = index / 144 * Math.PI * 2
      const ra = (THREE.MathUtils.radToDeg(Math.atan2(Math.cos(obliquity) * Math.sin(longitude), Math.cos(longitude))) / 15 + 24) % 24
      const dec = THREE.MathUtils.radToDeg(Math.asin(Math.sin(obliquity) * Math.sin(longitude)))
      return { ra, dec }
    })
    const material = this.trackMaterial(new THREE.LineBasicMaterial({ color: '#e0ad4f', transparent: true, opacity: 0.82, depthWrite: false }))
    this.addCoordinateSegments(coordinates, date, location, material)
  }

  private addCoordinateSegments(
    coordinates: { ra: number; dec: number }[],
    date: Date,
    location: ObserverLocation,
    material: THREE.LineBasicMaterial,
  ) {
    const positions: number[] = []
    for (let index = 1; index < coordinates.length; index += 1) {
      const from = equatorialToHorizontal(date, location, coordinates[index - 1].ra, coordinates[index - 1].dec)
      const to = equatorialToHorizontal(date, location, coordinates[index].ra, coordinates[index].dec)
      if (from.altitude < -3 || to.altitude < -3) continue
      positions.push(...this.toPosition(from.altitude, from.azimuth, 8.28).toArray())
      positions.push(...this.toPosition(to.altitude, to.azimuth, 8.28).toArray())
    }
    if (!positions.length) return
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    this.disposables.push(geometry)
    this.guides.add(new THREE.LineSegments(geometry, material))
  }

  /**
   * Returns both the background colour and its perceived luminance. Marks drawn
   * on top pick their contrast from the luminance, so the two must be derived
   * from the same interpolation.
   */
  private skyAppearance(sunAltitude: number, naturalLight: boolean, lightPollution: boolean) {
    if (!naturalLight) {
      const hex = lightPollution ? LIGHTS_OFF_POLLUTED : LIGHTS_OFF
      return { color: new THREE.Color(hex), luminance: srgbLuminance(hex) }
    }
    const upper = SKY_STOPS.findIndex((stop) => sunAltitude <= stop.altitude)
    const high = upper <= 0 ? SKY_STOPS[0] : SKY_STOPS[upper]
    const low = upper <= 0 ? SKY_STOPS[0] : SKY_STOPS[upper - 1]
    const range = Math.max(1, high.altitude - low.altitude)
    const mix = THREE.MathUtils.clamp((sunAltitude - low.altitude) / range, 0, 1)
    const color = new THREE.Color(low.color).lerp(new THREE.Color(high.color), mix)
    let luminance = THREE.MathUtils.lerp(low.luminance, high.luminance, mix)
    if (lightPollution && sunAltitude < -6) {
      color.lerp(new THREE.Color(POLLUTION_TINT), 0.46)
      luminance = THREE.MathUtils.lerp(luminance, srgbLuminance(POLLUTION_TINT), 0.46)
    }
    return { color, luminance }
  }

  private lightLevelName(sunAltitude: number, naturalLight: boolean) {
    if (!naturalLight) return 'lights-off'
    if (sunAltitude >= 6) return 'daylight'
    if (sunAltitude >= -0.833) return 'golden-hour'
    if (sunAltitude >= -6) return 'civil-twilight'
    if (sunAltitude >= -12) return 'nautical-twilight'
    if (sunAltitude >= -18) return 'astronomical-twilight'
    return 'night'
  }

  private glowTexture(color: string) {
    return this.cachedTexture(`glow:${color}`, () => this.drawGlow(color))
  }

  private planetTexture(color: string) {
    return this.cachedTexture(`planet:${color}`, () => this.drawPlanet(color))
  }

  private deepSkyTexture(subtype: 'galaxy' | 'nebula' | 'cluster', color: string) {
    return this.cachedTexture(`deep-sky:${subtype}:${color}`, () => this.drawDeepSky(subtype, color))
  }

  private starCoreTexture(color: string) {
    return this.cachedTexture(`star-core:${color}`, () => this.drawStarCore(color))
  }

  private starHaloTexture(color: string) {
    return this.cachedTexture(`star-halo:${color}`, () => this.drawStarHalo(color))
  }

  private starContrastTexture() {
    return this.cachedTexture('star-contrast', () => this.drawStarContrast())
  }

  private selectionRingTexture() {
    return this.cachedTexture('selection-ring', () => this.drawSelectionRing())
  }

  private drawGlow(color: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, color)
    gradient.addColorStop(0.16, `${color}cc`)
    gradient.addColorStop(1, 'transparent')
    context.fillStyle = gradient
    context.fillRect(0, 0, 64, 64)
    return canvas
  }

  private drawPlanet(color: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 96
    canvas.height = 96
    const context = canvas.getContext('2d')!
    const center = 48
    const radius = 34

    context.save()
    context.beginPath()
    context.arc(center, center, radius, 0, Math.PI * 2)
    context.clip()
    context.fillStyle = '#080b10'
    context.fillRect(0, 0, 96, 96)
    const shading = context.createRadialGradient(38, 34, 2, center, center, radius * 1.15)
    shading.addColorStop(0, '#ffffff')
    shading.addColorStop(0.14, color)
    shading.addColorStop(0.5, color)
    shading.addColorStop(0.78, `${color}8a`)
    shading.addColorStop(1, '#05070a')
    context.fillStyle = shading
    context.fillRect(0, 0, 96, 96)
    const gloss = context.createRadialGradient(36, 32, 0, 36, 32, 11)
    gloss.addColorStop(0, '#ffffffb8')
    gloss.addColorStop(1, 'transparent')
    context.fillStyle = gloss
    context.fillRect(24, 20, 24, 24)
    context.restore()

    context.beginPath()
    context.arc(center, center, radius, 0, Math.PI * 2)
    context.strokeStyle = `${color}b8`
    context.lineWidth = 1.5
    context.stroke()
    return canvas
  }

  private drawDeepSky(subtype: 'galaxy' | 'nebula' | 'cluster', color: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const context = canvas.getContext('2d')!
    if (subtype === 'galaxy') {
      context.save()
      context.translate(64, 64)
      context.rotate(-0.28)
      context.scale(1, 0.38)
      const glow = context.createRadialGradient(0, 0, 1, 0, 0, 54)
      glow.addColorStop(0, '#ffffff')
      glow.addColorStop(0.1, color)
      glow.addColorStop(0.45, `${color}70`)
      glow.addColorStop(1, 'transparent')
      context.fillStyle = glow
      context.fillRect(-60, -60, 120, 120)
      context.restore()
    } else if (subtype === 'nebula') {
      const glow = context.createRadialGradient(57, 57, 2, 64, 64, 49)
      glow.addColorStop(0, '#ffffffd9')
      glow.addColorStop(0.15, `${color}c0`)
      glow.addColorStop(0.5, `${color}52`)
      glow.addColorStop(1, 'transparent')
      context.fillStyle = glow
      context.fillRect(0, 0, 128, 128)
    } else {
      let seed = 317
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
      for (let index = 0; index < 42; index += 1) {
        const angle = random() * Math.PI * 2
        const radius = Math.pow(random(), 1.7) * 45
        const x = 64 + Math.cos(angle) * radius
        const y = 64 + Math.sin(angle) * radius
        context.beginPath()
        context.arc(x, y, 0.7 + random() * 1.4, 0, Math.PI * 2)
        context.fillStyle = index < 8 ? '#ffffff' : color
        context.globalAlpha = 0.45 + random() * 0.55
        context.fill()
      }
      context.globalAlpha = 1
    }
    return canvas
  }

  private drawStarCore(color: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 17)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.62, '#ffffff')
    gradient.addColorStop(0.76, color)
    gradient.addColorStop(0.9, `${color}f2`)
    gradient.addColorStop(1, 'transparent')
    context.fillStyle = gradient
    context.fillRect(14, 14, 36, 36)
    return canvas
  }

  private drawStarHalo(color: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 28)
    gradient.addColorStop(0, `${color}a8`)
    gradient.addColorStop(0.25, `${color}45`)
    gradient.addColorStop(0.52, `${color}12`)
    gradient.addColorStop(1, 'transparent')
    context.fillStyle = gradient
    context.fillRect(0, 0, 64, 64)
    return canvas
  }

  private drawStarContrast() {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 20)
    gradient.addColorStop(0, STAR_CONTRAST_DAY)
    gradient.addColorStop(0.55, `${STAR_CONTRAST_DAY}80`)
    gradient.addColorStop(1, 'transparent')
    context.fillStyle = gradient
    context.fillRect(0, 0, 64, 64)
    return canvas
  }

  private drawSelectionRing() {
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const context = canvas.getContext('2d')!
    context.strokeStyle = '#f0bf55'
    context.lineWidth = 2
    context.beginPath()
    context.arc(32, 32, 25, 0, Math.PI * 2)
    context.stroke()
    return canvas
  }

  private textSprite(text: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 64
    const context = canvas.getContext('2d')!
    context.font = '600 32px system-ui'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillStyle = '#9dc7d5'
    context.fillText(text, 64, 32)
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }))
  }
}
