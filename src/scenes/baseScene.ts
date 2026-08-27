import * as THREE from 'three'

export abstract class BaseScene {
  protected readonly container: HTMLElement
  protected readonly scene = new THREE.Scene()
  protected readonly camera: THREE.PerspectiveCamera
  protected readonly renderer: THREE.WebGLRenderer
  protected readonly root = new THREE.Group()
  private resizeObserver: ResizeObserver
  private frame = 0

  constructor(container: HTMLElement, cameraPosition: THREE.Vector3) {
    this.container = container
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.01, 100)
    this.camera.position.copy(cameraPosition)
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.renderer.domElement.setAttribute('aria-label', this.canvasLabel())
    this.container.append(this.renderer.domElement)
    this.scene.add(this.root)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.resize()
    requestAnimationFrame(this.animate)
  }

  protected abstract canvasLabel(): string
  protected abstract updateFrame(delta: number): void

  protected resize() {
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private animate = () => {
    const now = performance.now()
    const delta = this.frame ? Math.min((now - this.frame) / 1000, 0.1) : 0
    this.frame = now
    // Frame state still advances for every scene so the readouts each one
    // publishes stay current, but only the scene on screen is drawn — three
    // simultaneous WebGL contexts otherwise compete for the same GPU budget.
    this.updateFrame(delta)
    if (this.container.classList.contains('is-active')) this.renderer.render(this.scene, this.camera)
    requestAnimationFrame(this.animate)
  }
}
