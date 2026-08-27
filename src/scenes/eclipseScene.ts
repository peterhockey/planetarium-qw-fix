import * as THREE from 'three'
import * as Astronomy from 'astronomy-engine'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { BaseScene } from './baseScene'

const EARTH_RADIUS_KM = 6371
const MOON_RADIUS_RATIO = 1737.4 / EARTH_RADIUS_KM
const SUN_RADIUS_KM = 696_340
// Matches the dedicated Moon framing's limit, so approaching the Moon from the
// system view bottoms out at the same place rather than pressing into it.
const MOON_APPROACH_DISTANCE = MOON_RADIUS_RATIO * 1.3

export class EclipseScene extends BaseScene {
  private readonly earth: THREE.Mesh
  private readonly moon: THREE.Mesh
  private readonly moonMaterial: THREE.MeshStandardMaterial
  private readonly sunLight: THREE.DirectionalLight
  private readonly sun: THREE.Sprite
  private readonly orbit: THREE.Line
  private readonly eclipseShadow: THREE.Mesh
  private readonly shadowVolume: THREE.Mesh
  private readonly shadowAxis: THREE.Line
  private readonly umbraTexture: THREE.CanvasTexture
  private readonly penumbraTexture: THREE.CanvasTexture
  private readonly controls: OrbitControls
  private target = new THREE.Vector3()
  private sunDirection = new THREE.Vector3(0, 0, 1)
  private framing: 'close' | 'system' = 'system'
  private eclipseCategory: 'solar' | 'lunar' = 'solar'
  private shadowVolumeActive = false
  private systemAnchor: 'earth' | 'moon' | null = null

  constructor(container: HTMLElement) {
    super(container, new THREE.Vector3(0, 18, 70))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.scene.background = new THREE.Color('#010307')
    const loader = new THREE.TextureLoader()
    const earthMap = loader.load('/assets/earth/earth-atmosphere.jpg')
    earthMap.colorSpace = THREE.SRGBColorSpace
    this.earth = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.MeshStandardMaterial({ map: earthMap, roughness: 0.82 }),
    )
    this.earth.castShadow = true
    this.scene.add(this.earth)

    const moonMap = loader.load('/assets/earth/moon-surface.jpg')
    moonMap.colorSpace = THREE.SRGBColorSpace
    this.moonMaterial = new THREE.MeshStandardMaterial({
      map: moonMap,
      bumpMap: moonMap,
      bumpScale: 0.012,
      roughness: 1,
      emissive: '#000000',
      emissiveMap: moonMap,
      emissiveIntensity: 0,
    })
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(MOON_RADIUS_RATIO, 48, 32), this.moonMaterial)
    this.moon.receiveShadow = true
    this.scene.add(this.moon)

    this.sunLight = new THREE.DirectionalLight('#fff4d6', 5.5)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.set(2048, 2048)
    this.sunLight.shadow.camera.left = -2.25
    this.sunLight.shadow.camera.right = 2.25
    this.sunLight.shadow.camera.top = 2.25
    this.sunLight.shadow.camera.bottom = -2.25
    this.sunLight.shadow.camera.near = 0.1
    this.sunLight.shadow.camera.far = 1100
    this.sunLight.shadow.bias = -0.0002
    this.scene.add(this.sunLight)
    this.scene.add(this.sunLight.target)
    this.scene.add(new THREE.AmbientLight('#263344', 0.12))
    this.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sunTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.sun.scale.set(7, 7, 7)
    this.scene.add(this.sun)

    this.umbraTexture = this.eclipseShadowTexture(true)
    this.penumbraTexture = this.eclipseShadowTexture(false)
    this.eclipseShadow = new THREE.Mesh(
      new THREE.CircleGeometry(1, 96),
      new THREE.MeshBasicMaterial({
        map: this.umbraTexture,
        transparent: true,
        depthWrite: false,
        opacity: 1,
        side: THREE.DoubleSide,
      }),
    )
    this.eclipseShadow.visible = false
    this.eclipseShadow.renderOrder = 4
    this.scene.add(this.eclipseShadow)

    this.shadowVolume = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: '#9ab6c5', transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }),
    )
    this.shadowVolume.visible = false
    this.scene.add(this.shadowVolume)
    this.shadowAxis = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineDashedMaterial({ color: '#c9dbe3', transparent: true, opacity: 0.42, dashSize: 1.1, gapSize: 0.7, depthWrite: false }),
    )
    this.shadowAxis.visible = false
    this.scene.add(this.shadowAxis)

    this.orbit = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: '#466172', transparent: true, opacity: 0.28 }),
    )
    this.scene.add(this.orbit)
    this.createStars()

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.minDistance = 1.35
    this.controls.maxDistance = 140
    this.controls.target.copy(this.target)

    // Captured on the container so this runs before OrbitControls' own wheel
    // handler on the canvas, which dollies immediately — hit-testing afterwards
    // would measure against a camera that has already moved.
    this.container.addEventListener('wheel', (event) => {
      if (this.framing !== 'system' || event.deltaY >= 0) return
      const body = this.bodyUnderPointer(event.clientX, event.clientY)
      if (body) this.systemAnchor = body
    }, { capture: true, passive: true })
  }

  /**
   * Which body, if either, the pointer is over — generous enough to catch the
   * Moon while it is still only a few pixels across at system scale.
   */
  private bodyUnderPointer(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const pointerX = clientX - rect.left
    const pointerY = clientY - rect.top
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov) / 2

    const candidates: { body: 'earth' | 'moon'; distance: number }[] = []
    for (const [body, position, radius] of [
      ['earth', this.earth.position, 1],
      ['moon', this.moon.position, MOON_RADIUS_RATIO],
    ] as const) {
      const projected = position.clone().project(this.camera)
      if (projected.z > 1) continue
      const screenX = (projected.x * 0.5 + 0.5) * rect.width
      const screenY = (-projected.y * 0.5 + 0.5) * rect.height
      const distance = Math.hypot(screenX - pointerX, screenY - pointerY)
      const cameraDistance = this.camera.position.distanceTo(position)
      const radiusPixels = Math.atan(radius / cameraDistance) / halfFov * (rect.height / 2)
      if (distance <= Math.max(radiusPixels * 1.4, 30)) candidates.push({ body, distance })
    }
    return candidates.sort((first, second) => first.distance - second.distance)[0]?.body ?? null
  }

  protected canvasLabel() { return 'Three-dimensional eclipse simulator showing Earth, Moon, and solar illumination.' }

  updateDate(date: Date) {
    // The Sun and Moon vectors are equatorial/inertial. Rotate the textured
    // Earth beneath them by Greenwich apparent sidereal time.
    const earthRotation = Astronomy.SiderealTime(date) * Math.PI / 12
    this.earth.rotation.y = earthRotation

    const moonVector = Astronomy.GeoVector(Astronomy.Body.Moon, date, true)
    const moonDistanceKm = Math.sqrt(moonVector.x ** 2 + moonVector.y ** 2 + moonVector.z ** 2) * Astronomy.KM_PER_AU
    const distanceEarthRadii = moonDistanceKm / EARTH_RADIUS_KM
    const moonDirection = new THREE.Vector3(moonVector.x, moonVector.z, -moonVector.y).normalize()
    const nextMoonPosition = moonDirection.multiplyScalar(distanceEarthRadii)
    if (this.framing === 'close' && this.eclipseCategory === 'lunar') {
      const movement = nextMoonPosition.clone().sub(this.moon.position)
      this.camera.position.add(movement)
      this.controls.target.add(movement)
      this.target.add(movement)
    }
    this.moon.position.copy(nextMoonPosition)

    const sunVector = Astronomy.GeoVector(Astronomy.Body.Sun, date, true)
    const sunDistanceKm = Math.sqrt(sunVector.x ** 2 + sunVector.y ** 2 + sunVector.z ** 2) * Astronomy.KM_PER_AU
    this.sunDirection.set(sunVector.x, sunVector.z, -sunVector.y).normalize()
    this.sunLight.position.copy(this.sunDirection.clone().multiplyScalar(1000))
    this.sun.position.copy(this.sunDirection.clone().multiplyScalar(92))
    this.updateEclipseShadow(this.moon.position, this.sunDirection, distanceEarthRadii, sunDistanceKm)
    this.updateOrbit(distanceEarthRadii, this.moon.position.clone().normalize())
    this.renderer.domElement.dataset.moonDistance = Math.round(moonDistanceKm).toString()
    this.renderer.domElement.dataset.moonDistanceRadii = distanceEarthRadii.toFixed(1)
    this.renderer.domElement.dataset.earthRotation = THREE.MathUtils.radToDeg(earthRotation).toFixed(2)
    this.renderer.domElement.dataset.shadowsEnabled = String(this.eclipseShadow.visible)
    this.renderer.domElement.dataset.lunarShadowColor = this.moonMaterial.emissiveIntensity > 0 ? 'dark-red' : 'neutral'
  }

  focusSystem() {
    this.framing = 'system'
    this.shadowVolume.visible = this.shadowVolumeActive
    this.shadowAxis.visible = this.shadowVolumeActive
    this.target.copy(this.moon.position).multiplyScalar(0.5)
    this.controls.target.copy(this.target)
    this.camera.position.copy(this.target).add(new THREE.Vector3(0, 18, 70))
    // This view orbits the empty midpoint between the two bodies, so dollying
    // at the target only ever arrives in the void between them. Scrolling over
    // a body re-anchors the orbit on it instead; the limit drops to the lunar
    // surface so the Moon can actually be reached.
    this.systemAnchor = null
    this.controls.minDistance = MOON_APPROACH_DISTANCE
    this.setFramingDataset('system')
  }

  focusEarth() {
    this.framing = 'close'
    this.shadowVolume.visible = false
    this.shadowAxis.visible = false
    this.target.set(0, 0, 0)
    this.controls.target.copy(this.target)
    this.camera.position.copy(this.sunDirection).multiplyScalar(4.2)
    this.camera.position.y += 0.35
    this.systemAnchor = null
    this.controls.minDistance = 1.35
    this.controls.update()
    this.setFramingDataset('earth')
  }

  focusMoon() {
    this.framing = 'close'
    this.shadowVolume.visible = false
    this.shadowAxis.visible = false
    this.target.copy(this.moon.position)
    this.controls.target.copy(this.target)
    const earthFacingDirection = this.moon.position.clone().normalize().negate()
    this.camera.position.copy(this.moon.position).add(earthFacingDirection.multiplyScalar(0.9))
    this.camera.up.set(0, 1, 0)
    this.systemAnchor = null
    this.controls.minDistance = MOON_RADIUS_RATIO * 1.3
    this.controls.update()
    this.setFramingDataset('moon')
  }

  setEclipseCategory(category: 'solar' | 'lunar') {
    this.eclipseCategory = category
    const lunar = category === 'lunar'
    this.moonMaterial.emissive.set(lunar ? '#68150f' : '#000000')
    this.moonMaterial.emissiveIntensity = lunar ? 0.58 : 0
    this.renderer.toneMappingExposure = lunar ? 1.23 : 1.15
  }

  refreshFraming() {
    if (this.framing === 'system') this.focusSystem()
    else if (this.eclipseCategory === 'lunar') this.focusMoon()
    else this.focusEarth()
  }

  protected updateFrame() {
    // Glide the orbit target onto whichever body the last zoom-in was aimed at,
    // rather than snapping, so the view swings across instead of jumping.
    if (this.framing === 'system' && this.systemAnchor) {
      const anchor = this.systemAnchor === 'moon' ? this.moon.position : this.earth.position
      this.controls.target.lerp(anchor, 0.14)
      this.target.copy(this.controls.target)
    }
    this.controls.update()
    this.renderer.domElement.dataset.cameraDistance = this.camera.position.distanceTo(this.controls.target).toFixed(2)
    this.renderer.domElement.dataset.focusTrackingError = this.controls.target.distanceTo(this.moon.position).toFixed(4)
    this.renderer.domElement.dataset.shadowGuideVisible = String(this.shadowVolume.visible)
    this.renderer.domElement.dataset.moonCameraDistance = this.camera.position.distanceTo(this.moon.position).toFixed(3)
    this.renderer.domElement.dataset.systemAnchor = this.systemAnchor ?? 'none'
    // Normalised device coordinates of the lunar disc, so the pointer can be
    // aimed at it — zooming toward the cursor is only meaningful if you can
    // tell where the Moon actually is on screen.
    const projected = this.moon.position.clone().project(this.camera)
    this.renderer.domElement.dataset.moonScreen = `${projected.x.toFixed(4)},${projected.y.toFixed(4)}`
  }

  private updateOrbit(radius: number, normal: THREE.Vector3) {
    const axis = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)
    const tangent = new THREE.Vector3().crossVectors(normal, axis).normalize()
    const bitangent = new THREE.Vector3().crossVectors(normal, tangent).normalize()
    const points = Array.from({ length: 129 }, (_, index) => {
      const angle = index / 128 * Math.PI * 2
      return tangent.clone().multiplyScalar(Math.cos(angle) * radius).add(bitangent.clone().multiplyScalar(Math.sin(angle) * radius))
    })
    this.orbit.geometry.dispose()
    this.orbit.geometry = new THREE.BufferGeometry().setFromPoints(points)
  }

  private updateEclipseShadow(moonPosition: THREE.Vector3, sunDirection: THREE.Vector3, moonDistance: number, sunDistanceKm: number) {
    const rayDirection = sunDirection.clone().negate()
    const projection = moonPosition.dot(rayDirection)
    const discriminant = projection * projection - (moonPosition.lengthSq() - 1)
    if (projection >= 0) {
      this.eclipseShadow.visible = false
      this.shadowVolumeActive = false
      this.shadowVolume.visible = false
      this.shadowAxis.visible = false
      return
    }
    const closestPoint = moonPosition.clone().add(rayDirection.clone().multiplyScalar(-projection))
    const axisMissDistance = closestPoint.length()
    const sunAngularRadius = SUN_RADIUS_KM / sunDistanceKm
    const penumbraRadius = MOON_RADIUS_RATIO + moonDistance * sunAngularRadius
    if (discriminant < 0 && axisMissDistance > 1 + penumbraRadius) {
      this.eclipseShadow.visible = false
      this.shadowVolumeActive = false
      this.shadowVolume.visible = false
      this.shadowAxis.visible = false
      return
    }
    const axisIntersectsEarth = discriminant >= 0
    const impact = axisIntersectsEarth
      ? moonPosition.clone().add(rayDirection.clone().multiplyScalar(-projection - Math.sqrt(discriminant))).normalize()
      : closestPoint.normalize()
    const material = this.eclipseShadow.material as THREE.MeshBasicMaterial
    material.map = axisIntersectsEarth ? this.umbraTexture : this.penumbraTexture
    material.opacity = axisIntersectsEarth
      ? 1
      : THREE.MathUtils.clamp((1 + penumbraRadius - axisMissDistance) / (penumbraRadius * 1.35), 0.18, 0.72)
    material.needsUpdate = true
    this.eclipseShadow.position.copy(impact.clone().multiplyScalar(1.006))
    this.eclipseShadow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), impact)
    this.eclipseShadow.scale.setScalar(Math.min(0.82, penumbraRadius * (axisIntersectsEarth ? 1.35 : 1.8)))
    this.eclipseShadow.visible = true
    this.shadowVolumeActive = true
    this.updateShadowVolume(moonPosition, sunDirection, moonDistance, penumbraRadius)
    this.renderer.domElement.dataset.shadowType = axisIntersectsEarth ? 'umbra' : 'penumbra'
  }

  private updateShadowVolume(moonPosition: THREE.Vector3, sunDirection: THREE.Vector3, moonDistance: number, penumbraRadius: number) {
    const direction = sunDirection.clone().negate().normalize()
    const length = moonDistance + 4
    const endRadius = penumbraRadius + 4 * (penumbraRadius - MOON_RADIUS_RATIO) / moonDistance
    this.shadowVolume.geometry.dispose()
    this.shadowVolume.geometry = new THREE.CylinderGeometry(endRadius, MOON_RADIUS_RATIO, length, 32, 1, true)
    this.shadowVolume.position.copy(moonPosition).add(direction.clone().multiplyScalar(length / 2))
    this.shadowVolume.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction)
    this.shadowVolume.visible = this.framing === 'system'

    const axisEnd = moonPosition.clone().add(direction.multiplyScalar(length))
    this.shadowAxis.geometry.dispose()
    this.shadowAxis.geometry = new THREE.BufferGeometry().setFromPoints([moonPosition, axisEnd])
    this.shadowAxis.computeLineDistances()
    this.shadowAxis.visible = this.framing === 'system'
  }

  private setFramingDataset(target: 'earth' | 'moon' | 'system') {
    this.renderer.domElement.dataset.framing = this.framing
    this.renderer.domElement.dataset.focusObject = target
  }

  private createStars() {
    const points: number[] = []
    let seed = 551
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let index = 0; index < 1200; index += 1) {
      const radius = 130
      const theta = random() * Math.PI * 2
      const z = random() * 2 - 1
      const planar = Math.sqrt(1 - z * z)
      points.push(radius * planar * Math.cos(theta), radius * z, radius * planar * Math.sin(theta))
    }
    this.scene.add(new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)),
      new THREE.PointsMaterial({ color: '#dce8f5', size: 0.16, opacity: 0.65, transparent: true }),
    ))
  }

  private sunTexture() {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 62)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.15, '#fff3a8')
    gradient.addColorStop(0.3, '#ffc83d')
    gradient.addColorStop(0.65, '#f29b1838')
    gradient.addColorStop(1, 'transparent')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(canvas)
  }

  private eclipseShadowTexture(hasUmbra: boolean) {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 124)
    gradient.addColorStop(0, hasUmbra ? 'rgba(0, 0, 0, 1)' : 'rgba(1, 3, 7, 0.72)')
    gradient.addColorStop(0.1, hasUmbra ? 'rgba(0, 0, 0, 1)' : 'rgba(2, 4, 8, 0.66)')
    gradient.addColorStop(0.22, hasUmbra ? 'rgba(0, 1, 3, 0.88)' : 'rgba(3, 6, 11, 0.55)')
    gradient.addColorStop(0.38, hasUmbra ? 'rgba(2, 5, 10, 0.6)' : 'rgba(4, 8, 14, 0.42)')
    gradient.addColorStop(0.56, 'rgba(5, 9, 15, 0.34)')
    gradient.addColorStop(0.8, 'rgba(8, 13, 20, 0.12)')
    gradient.addColorStop(1, 'rgba(8, 13, 20, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(canvas)
  }
}
