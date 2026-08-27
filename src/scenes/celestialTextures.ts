import * as THREE from 'three'

// The terminator is rasterised pixel by pixel, which is far too costly to redo
// on every sky update while the time scrubber is being dragged. Phase angles are
// bucketed to 4°, which is imperceptible on a sprite this small and bounds the
// cache at 90 textures.
const PHASE_BUCKET_DEGREES = 4
const phaseTextures = new Map<number, THREE.CanvasTexture>()

export function moonPhaseTexture(phaseAngle: number) {
  const bucket = Math.round((((phaseAngle % 360) + 360) % 360) / PHASE_BUCKET_DEGREES) * PHASE_BUCKET_DEGREES
  let texture = phaseTextures.get(bucket)
  if (!texture) {
    texture = renderMoonPhase(bucket)
    phaseTextures.set(bucket, texture)
  }
  return texture
}

function renderMoonPhase(phaseAngle: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')!
  const radius = 46
  const center = 64
  const image = context.createImageData(canvas.width, canvas.height)
  const angle = phaseAngle * Math.PI / 180
  const sunX = Math.sin(angle)
  const sunZ = -Math.cos(angle)
  for (let y = -radius; y <= radius; y += 1) {
    for (let x = -radius; x <= radius; x += 1) {
      const nx = x / radius
      const ny = -y / radius
      const radial = nx * nx + ny * ny
      if (radial > 1) continue
      const nz = Math.sqrt(1 - radial)
      const light = Math.max(0, nx * sunX + nz * sunZ)
      const limb = Math.pow(nz, 0.22)
      const brightness = 20 + light * limb * 235
      const index = ((center + y) * canvas.width + center + x) * 4
      image.data[index] = brightness
      image.data[index + 1] = brightness * 0.98
      image.data[index + 2] = brightness * 0.91
      image.data[index + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  context.beginPath()
  context.arc(center, center, radius, 0, Math.PI * 2)
  context.strokeStyle = '#f5f1e455'
  context.lineWidth = 2
  context.stroke()
  return new THREE.CanvasTexture(canvas)
}
