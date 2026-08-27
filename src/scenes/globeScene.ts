import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { BaseScene } from './baseScene'
import type { ObserverLocation } from '../types'
import { globePointToLocation, locationToGlobePoint } from '../globeCoordinates'
import { sublunarLocation, subsolarLocation } from '../astronomy'

export class GlobeScene extends BaseScene {
  private readonly globe: THREE.Mesh
  private readonly marker: THREE.Group
  private readonly controls: OrbitControls
  private readonly sunLight: THREE.DirectionalLight
  private readonly sunDisc: THREE.Sprite
  private readonly moon: THREE.Mesh
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private pointerDown = new THREE.Vector2()
  private targetCamera: THREE.Vector3 | null = null

  constructor(container: HTMLElement, location: ObserverLocation, onSelect: (location: ObserverLocation) => void) {
    super(container, new THREE.Vector3(0, 0.25, 3.15))
    this.scene.background = new THREE.Color('#02050a')

    const textureLoader = new THREE.TextureLoader()
    const earthTexture = textureLoader.load('/assets/earth/earth-atmosphere.jpg')
    earthTexture.colorSpace = THREE.SRGBColorSpace
    const normalMap = textureLoader.load('/assets/earth/earth-normal.jpg')
    this.globe = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 64),
      new THREE.MeshStandardMaterial({ map: earthTexture, normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.78, metalness: 0 }),
    )
    this.root.add(this.globe)

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.025, 64, 48),
      new THREE.MeshBasicMaterial({ color: '#6bb7ff', transparent: true, opacity: 0.09, side: THREE.BackSide }),
    )
    this.root.add(atmosphere)

    this.marker = this.createMarker()
    this.root.add(this.marker)
    this.updateLocation(location)

    this.scene.add(new THREE.HemisphereLight('#66809a', '#020306', 0.42))
    this.sunLight = new THREE.DirectionalLight('#fff4da', 5.2)
    this.scene.add(this.sunLight)
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sunTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.sunDisc.scale.set(0.42, 0.42, 0.42)
    this.scene.add(this.sunDisc)
    const moonTexture = textureLoader.load('/assets/earth/moon-surface.jpg')
    moonTexture.colorSpace = THREE.SRGBColorSpace
    this.moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 48, 32),
      new THREE.MeshStandardMaterial({
        map: moonTexture,
        bumpMap: moonTexture,
        bumpScale: 0.012,
        roughness: 1,
        metalness: 0,
      }),
    )
    this.scene.add(this.moon)
    this.updateDate(new Date())

    const stars = new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.starField(), 3)),
      new THREE.PointsMaterial({ color: '#e7f0ff', size: 0.019, transparent: true, opacity: 0.82, sizeAttenuation: true }),
    )
    this.scene.add(stars)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.enablePan = false
    this.controls.minDistance = 1.65
    this.controls.maxDistance = 4.4

    this.renderer.domElement.addEventListener('pointerdown', (event) => this.pointerDown.set(event.clientX, event.clientY))
    this.renderer.domElement.addEventListener('pointerup', (event) => {
      if (this.pointerDown.distanceTo(new THREE.Vector2(event.clientX, event.clientY)) > 5) return
      const rect = this.renderer.domElement.getBoundingClientRect()
      this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      this.raycaster.setFromCamera(this.pointer, this.camera)
      const hit = this.raycaster.intersectObject(this.globe)[0]
      if (!hit) return
      const point = this.globe.worldToLocal(hit.point.clone()).normalize()
      const selected = globePointToLocation(point)
      this.updateLocation(selected)
      onSelect(selected)
    })
  }

  protected canvasLabel() { return 'Interactive Earth globe. Drag to rotate and select a location.' }

  updateLocation(location: ObserverLocation) {
    const normal = locationToGlobePoint(location)
    this.marker.position.copy(normal.clone().multiplyScalar(1.035))
    this.marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)
  }

  updateDate(date: Date) {
    const solarLocation = subsolarLocation(date)
    const sunDirection = locationToGlobePoint(solarLocation).normalize()
    this.sunLight.position.copy(sunDirection.clone().multiplyScalar(5))
    // Keep the visual proxy inside the camera orbit. At astronomical scale the
    // camera would sit between this scene's Earth and Sun, hiding the sprite.
    this.sunDisc.position.copy(sunDirection.multiplyScalar(2.35))

    const lunarLocation = sublunarLocation(date)
    const moonDirection = locationToGlobePoint(lunarLocation).normalize()
    this.moon.position.copy(moonDirection.multiplyScalar(1.72))
    this.renderer.domElement.dataset.subsolarLongitude = solarLocation.longitude.toFixed(2)
    this.renderer.domElement.dataset.sublunarLongitude = lunarLocation.longitude.toFixed(2)
  }

  focusLocation() {
    const direction = this.marker.position.clone().normalize()
    this.targetCamera = direction.multiplyScalar(1.82)
  }

  protected updateFrame() {
    this.controls.update()
    if (this.targetCamera) {
      this.camera.position.lerp(this.targetCamera, 0.075)
      this.controls.target.lerp(this.marker.position.clone().multiplyScalar(0.18), 0.075)
      if (this.camera.position.distanceTo(this.targetCamera) < 0.025) this.targetCamera = null
    }
  }

  private createMarker() {
    const marker = new THREE.Group()
    marker.add(new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 16), new THREE.MeshBasicMaterial({ color: '#ffca58' })))
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 12, 32), new THREE.MeshBasicMaterial({ color: '#fff2c2' }))
    ring.rotation.x = Math.PI / 2
    marker.add(ring)
    return marker
  }

  private starField() {
    const points: number[] = []
    let seed = 8421
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let index = 0; index < 900; index += 1) {
      const radius = 10 + random() * 22
      const theta = random() * Math.PI * 2
      const phi = Math.acos(2 * random() - 1)
      points.push(radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta))
    }
    return points
  }

  private sunTexture() {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const context = canvas.getContext('2d')!
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 62)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.16, '#fff7c2')
    gradient.addColorStop(0.28, '#ffd65a')
    gradient.addColorStop(0.48, '#ffb21a66')
    gradient.addColorStop(1, 'transparent')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(canvas)
  }
}
