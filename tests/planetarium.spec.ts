import { expect, test, type Locator } from '@playwright/test'

async function expectCanvasPixels(canvas: Locator) {
  await expect(canvas).toBeVisible()
  await expect.poll(async () => canvas.evaluate((element) => {
    const target = element as HTMLCanvasElement
    const context = target.getContext('webgl2') ?? target.getContext('webgl')
    if (!context) return 0
    const pixels = new Uint8Array(target.width * target.height * 4)
    context.readPixels(0, 0, target.width, target.height, context.RGBA, context.UNSIGNED_BYTE, pixels)
    let colored = 0
    for (let index = 0; index < pixels.length; index += 64) {
      if (pixels[index] || pixels[index + 1] || pixels[index + 2]) colored += 1
    }
    return colored
  })).toBeGreaterThan(100)
}

test('supports the core observer and sky workflow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Choose your horizon' })).toBeVisible()
  await expect(page.locator('.display-section')).toBeHidden()
  await expect(page.locator('.visible-section')).toBeHidden()
  await expectCanvasPixels(page.locator('#earth-scene canvas'))
  await expect(page.locator('#earth-scene canvas')).toHaveAttribute('data-subsolar-longitude', /-?\d+/)
  const initialSubsolarLongitude = await page.locator('#earth-scene canvas').getAttribute('data-subsolar-longitude')
  await page.locator('#datetime').fill('2026-01-15T21:00')
  await expect(page.locator('#earth-scene canvas')).not.toHaveAttribute('data-subsolar-longitude', initialSubsolarLongitude ?? '')
  await expect(page.locator('#timeline-anchor')).not.toHaveText('Now')
  await expect(page.locator('#ephemeris-status')).toHaveText('Simulated ephemeris')
  await expect(page.locator('#ephemeris-dot')).toHaveClass(/is-simulated/)

  await page.locator('#latitude').fill('51.5074')
  await page.locator('#longitude').fill('-0.1278')
  await page.getByRole('button', { name: 'Set position' }).click()
  await expect(page.locator('#coordinate-label')).toContainText('51.51° N')

  await page.getByRole('tab', { name: 'Sky' }).click()
  await expect(page.locator('.display-section')).toBeVisible()
  await expect(page.locator('.visible-section')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The sky above you' })).toBeVisible()
  await expectCanvasPixels(page.locator('#sky-scene canvas'))

  const firstObject = page.locator('.object-row').first()
  await expect(firstObject).toBeVisible()
  await firstObject.click()
  await expect(page.locator('#object-card')).toHaveClass(/is-visible/)
  await expect(page.locator('.planner')).toBeVisible()
  await expect(page.locator('#event-transit')).not.toHaveText('—')

  const initialTime = await page.locator('#time-display').textContent()
  await page.locator('#play-time').click()
  await page.waitForTimeout(1_200)
  await expect(page.locator('#time-display')).not.toHaveText(initialTime ?? '')

  await page.screenshot({ path: 'screenshots/product-home.png', fullPage: true })
})

test('fits the mobile viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expectCanvasPixels(page.locator('#earth-scene canvas'))
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  await page.getByRole('tab', { name: 'Sky' }).click()
  const skyCanvas = page.locator('#sky-scene canvas')
  await expectCanvasPixels(skyCanvas)
  await expect(skyCanvas).toHaveCSS('touch-action', 'none')
  const canvasBox = await skyCanvas.boundingBox()
  const initialPitch = await skyCanvas.getAttribute('data-pitch')
  if (canvasBox) {
    const x = canvasBox.x + canvasBox.width * 0.72
    const startY = canvasBox.y + canvasBox.height * 0.35
    await skyCanvas.dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: startY, isPrimary: true, buttons: 1 })
    await skyCanvas.dispatchEvent('pointermove', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: startY + 100, isPrimary: true, buttons: 1 })
    await skyCanvas.dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: startY + 100, isPrimary: true })
  }
  await expect(skyCanvas).not.toHaveAttribute('data-pitch', initialPitch ?? '')
  const panel = page.locator('.control-panel')
  const expandedHeight = (await panel.boundingBox())?.height ?? 0
  await page.getByRole('button', { name: 'Collapse observer controls' }).click()
  await expect(panel).toHaveClass(/is-collapsed/)
  await expect(page.getByRole('button', { name: 'Expand observer controls' })).toHaveAttribute('aria-expanded', 'false')
  await expect.poll(async () => (await panel.boundingBox())?.height ?? 0).toBeLessThan(50)
  expect(expandedHeight).toBeGreaterThan(200)
  await page.getByRole('button', { name: 'Expand observer controls' }).click()
  await expect(panel).not.toHaveClass(/is-collapsed/)
  await page.getByRole('tab', { name: 'Eclipses' }).click()
  const eclipsePanel = page.locator('#eclipse-browser')
  await expect(eclipsePanel).toBeVisible()
  await page.getByRole('button', { name: 'Collapse eclipse controls' }).click()
  await expect(eclipsePanel).toHaveClass(/is-collapsed/)
  await expect(page.getByRole('button', { name: 'Expand eclipse controls' })).toHaveAttribute('aria-expanded', 'false')
  await expect.poll(async () => (await eclipsePanel.boundingBox())?.height ?? 0).toBeLessThan(50)
  await page.getByRole('button', { name: 'Expand eclipse controls' }).click()
  await expect(eclipsePanel).not.toHaveClass(/is-collapsed/)
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true })
})

test('interprets entered time in the selected observer timezone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#latitude').fill('29.50')
  await page.locator('#longitude').fill('9.07')
  await page.getByRole('button', { name: 'Set position' }).click()
  await expect(page.locator('#timezone-label')).toHaveText('Africa / Algiers')

  await page.locator('#datetime').fill('2026-07-21T12:23')
  await page.locator('#datetime').dispatchEvent('change')
  await page.getByRole('tab', { name: 'Sky' }).click()
  await page.locator('.object-row', { hasText: 'Sun' }).click()

  const altitude = Number((await page.locator('#object-altitude').textContent())?.replace('°', ''))
  expect(altitude).toBeGreaterThan(75)
  expect(altitude).toBeLessThan(90)
  await expect(page.locator('#object-azimuth')).not.toContainText('W')
})

test('widens the sky field of view when zooming out', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Sky' }).click()
  const canvas = page.locator('#sky-scene canvas')
  await expect(canvas).toHaveAttribute('data-fov', /55/)
  await canvas.hover()
  await page.mouse.wheel(0, 900)
  await expect.poll(async () => Number(await canvas.getAttribute('data-fov'))).toBeGreaterThan(75)
  await page.getByRole('button', { name: 'Reset field of view' }).click()
  await expect.poll(async () => Number(await canvas.getAttribute('data-fov'))).toBeLessThan(60)
})

test('highlights a selected star constellation and navigates its members', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#datetime').fill('2026-01-15T21:00')
  await page.locator('#datetime').dispatchEvent('change')
  await page.getByRole('tab', { name: 'Sky' }).click()

  await page.locator('.object-row', { hasText: 'Betelgeuse' }).click()
  await expect(page.locator('#constellation-card')).toHaveClass(/is-visible/)
  await expect(page.locator('#constellation-name')).toHaveText('Orion')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-highlighted-constellation', 'Orion')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-selected-object', 'betelgeuse')

  await page.locator('.constellation-member', { hasText: 'Rigel' }).click()
  await expect(page.locator('#object-name')).toHaveText('Rigel')
  await expect(page.locator('.constellation-member.is-selected')).toContainText('Rigel')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-selected-object', 'rigel')
})

test('finds constellations and individual stars', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#datetime').fill('2026-01-15T21:00')
  await page.locator('#datetime').dispatchEvent('change')

  const search = page.getByRole('searchbox', { name: 'Find a star or constellation' })
  await search.fill('gemini')
  await page.getByRole('option', { name: /Gemini/ }).click()
  await expect(page.locator('#constellation-name')).toHaveText('Gemini')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-highlighted-constellation', 'Gemini')
  await expect(page.locator('.constellation-member.is-selected')).toHaveCount(1)

  await search.fill('Alnitak')
  await page.getByRole('option', { name: /Alnitak/ }).click()
  await expect(page.locator('#object-name')).toHaveText('Alnitak')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-selected-object', 'alnitak')

  await search.fill('Moon')
  await page.getByRole('option', { name: /Moon/ }).click()
  await expect(page.locator('#object-name')).toHaveText('Moon')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-selected-object', 'moon')
  await expect(page.locator('#phase-stat')).toHaveClass(/is-visible/)
  await expect(page.locator('#object-phase')).toContainText('%')

  await search.fill('Sun')
  await page.getByRole('option', { name: /Sun/ }).click()
  await expect(page.locator('#object-name')).toHaveText('Sun')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-selected-object', 'sun')
})

test('preserves an explicitly selected asterism when its star belongs to a constellation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#datetime').fill('2026-01-15T21:00')
  await page.locator('#datetime').dispatchEvent('change')
  const search = page.getByRole('searchbox', { name: 'Find a star or constellation' })
  await search.fill('Winter Triangle')
  await page.getByRole('option', { name: /Winter Triangle/ }).click()

  await expect(page.locator('#object-name')).toHaveText('Sirius')
  await expect(page.locator('#constellation-name')).toHaveText('Winter Triangle')
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-highlighted-constellation', 'Winter Triangle')
})

test('finds and plans deep-sky objects by catalog identifier', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#datetime').fill('2026-10-15T22:00')
  const search = page.getByRole('searchbox', { name: 'Find a star or constellation' })
  await search.fill('M31')
  await page.getByRole('option', { name: /Andromeda Galaxy/ }).click()

  await expect(page.locator('#object-name')).toHaveText('Andromeda Galaxy')
  await expect(page.locator('#object-kind')).toHaveText('deep-sky')
  await expect(page.locator('#object-constellation')).toContainText('M31')
  await expect(page.locator('#event-transit')).not.toHaveText('—')
  await expect(page.locator('#constellation-card')).not.toHaveClass(/is-visible/)
  await expect(page.locator('#sky-scene canvas')).toHaveAttribute('data-highlighted-constellation', '')
})

test('toggles the ecliptic and celestial coordinate grid independently', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Sky' }).click()
  const canvas = page.locator('#sky-scene canvas')
  await expect(canvas).toHaveAttribute('data-ecliptic-visible', 'false')
  await expect(canvas).toHaveAttribute('data-celestial-grid-visible', 'false')

  await page.getByText('Ecliptic', { exact: true }).click()
  await expect(canvas).toHaveAttribute('data-ecliptic-visible', 'true')
  await expect(canvas).toHaveAttribute('data-celestial-grid-visible', 'false')

  await page.getByText('Celestial grid', { exact: true }).click()
  await expect(canvas).toHaveAttribute('data-celestial-grid-visible', 'true')
})

test('updates the sky compass while dragging the view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Sky' }).click()
  await expect(page.locator('#compass-degrees')).toHaveText('0°')
  const canvas = page.locator('#sky-scene canvas')
  const box = await canvas.boundingBox()
  expect(box).not.toBeNull()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width / 2 - 220, box!.y + box!.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(page.locator('#compass-degrees')).not.toHaveText('0°')
})

test('models daylight, twilight, night, and artificial sky glow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#latitude').fill('0')
  await page.locator('#longitude').fill('0')
  await page.getByRole('button', { name: 'Set position' }).click()
  await page.getByRole('tab', { name: 'Sky' }).click()
  const canvas = page.locator('#sky-scene canvas')

  await page.locator('#datetime').fill('2026-03-20T12:00')
  await expect(canvas).toHaveAttribute('data-light-level', 'daylight')
  await page.locator('#datetime').fill('2026-03-20T00:00')
  await expect(canvas).toHaveAttribute('data-light-level', 'night')

  await page.getByText('Light pollution', { exact: true }).click()
  await expect(canvas).toHaveAttribute('data-light-pollution', 'true')
  await expect(page.locator('#constellations')).toBeChecked()

  await page.getByText('Natural light', { exact: true }).click()
  await expect(canvas).toHaveAttribute('data-light-level', 'lights-off')
})

test('simulates past and upcoming solar and lunar eclipses at true Earth-Moon scale', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#latitude').fill('31.76')
  await page.locator('#longitude').fill('-100')
  await page.getByRole('button', { name: 'Set position' }).click()
  await page.getByRole('tab', { name: 'Eclipses' }).click()
  await expect(page.getByRole('heading', { name: 'Eclipse simulator' })).toBeVisible()
  const canvas = page.locator('#eclipse-scene canvas')
  await expectCanvasPixels(canvas)
  await expect(canvas).toHaveAttribute('data-moon-distance-radii', /\d+\.\d/)
  await expect(page.locator('#eclipse-timezone')).toHaveText('America / Chicago')
  await expect(page.locator('.eclipse-event small').first()).toContainText(/CST|CDT/)
  await expect(page.locator('#time-speed option')).toHaveText(['Real time', '30 sec/s', '1 min/s', '2 min/s', '5 min/s'])
  await expect(page.locator('#time-speed')).toHaveValue(String(1 / 120))
  await expect(page.locator('.eclipse-event.is-selected')).toHaveCount(1)
  await expect(canvas).toHaveAttribute('data-framing', 'close')
  const initialEarthRotation = await canvas.getAttribute('data-earth-rotation')
  await expect(page.locator('.eclipse-list-section', { hasText: 'Upcoming' })).toBeVisible()
  await expect(page.locator('.eclipse-list-section', { hasText: 'Past' })).toBeVisible()

  await page.getByRole('button', { name: 'Solar', exact: true }).click()
  await expect(page.locator('.eclipse-event .solar').first()).toBeVisible()
  await page.locator('.eclipse-event').first().click()
  await expect(page.locator('.eclipse-event').first()).toHaveClass(/is-selected/)
  await expect(canvas).toHaveAttribute('data-shadows-enabled', 'true')
  await expect(canvas).toHaveAttribute('data-focus-object', 'earth')
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-distance'))).toBeLessThan(5)

  const partialSolar = page.locator('.eclipse-event', { hasText: 'partial solar eclipse' }).first()
  await expect(partialSolar).toBeVisible()
  await partialSolar.click()
  await expect(canvas).toHaveAttribute('data-shadow-type', 'penumbra')
  await expect(canvas).toHaveAttribute('data-shadow-guide-visible', 'false')

  await page.getByRole('button', { name: 'Lunar', exact: true }).click()
  await expect(page.locator('.eclipse-event .lunar').first()).toBeVisible()

  await page.locator('#focus-close').click()
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-distance'))).toBeLessThan(5)
  await page.getByRole('button', { name: 'Lunar', exact: true }).click()
  await page.locator('.eclipse-event').first().click()
  await expect(page.locator('#focus-close')).toHaveText('Moon')
  await expect(canvas).toHaveAttribute('data-focus-object', 'moon')
  await expect(canvas).toHaveAttribute('data-framing', 'close')
  await expect(canvas).toHaveAttribute('data-lunar-shadow-color', 'dark-red')
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-distance'))).toBeLessThan(1)
  await expect.poll(async () => Number(await canvas.getAttribute('data-focus-tracking-error'))).toBeLessThan(0.001)
  await page.locator('#time-slider').fill('1')
  await expect.poll(async () => Number(await canvas.getAttribute('data-focus-tracking-error'))).toBeLessThan(0.001)
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-distance'))).toBeLessThan(1)
  await page.locator('#focus-system').click()
  await expect(canvas).toHaveAttribute('data-focus-object', 'system')
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-distance'))).toBeGreaterThan(60)

  await page.getByRole('button', { name: 'Solar', exact: true }).click()
  await page.locator('.eclipse-event').first().click()
  await expect(page.locator('#focus-close')).toHaveText('Earth')
  await expect(canvas).toHaveAttribute('data-focus-object', 'earth')
  await expect(canvas).toHaveAttribute('data-lunar-shadow-color', 'neutral')
  await expect.poll(async () => Number(await canvas.getAttribute('data-camera-distance'))).toBeLessThan(5)

  await page.locator('#time-slider').fill('6')
  await expect(canvas).not.toHaveAttribute('data-earth-rotation', initialEarthRotation ?? '')
})

test('zooms from the full-system view all the way onto the Moon', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Eclipses' }).click()
  const canvas = page.locator('#eclipse-scene canvas')
  await page.locator('#focus-system').click()
  await expect(canvas).toHaveAttribute('data-framing', 'system')
  const box = (await canvas.boundingBox())!

  const moonNdc = async () => (await canvas.getAttribute('data-moon-screen'))!.split(',').map(Number)
  const moonDistance = async () => Number(await canvas.getAttribute('data-moon-camera-distance'))

  // Which eclipse is current depends on today's date, so the Moon is not always
  // framed to begin with. Orbit until it is before aiming the pointer at it.
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const [x, y] = await moonNdc()
    if (Math.abs(x) < 0.8 && Math.abs(y) < 0.8) break
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 - 140, box.y + box.height / 2, { steps: 4 })
    await page.mouse.up()
    await page.waitForTimeout(200)
  }
  const [visibleX, visibleY] = await moonNdc()
  expect(Math.abs(visibleX)).toBeLessThan(0.8)
  expect(Math.abs(visibleY)).toBeLessThan(0.8)
  expect(await moonDistance()).toBeGreaterThan(40)

  for (let step = 0; step < 45; step += 1) {
    const [x, y] = await moonNdc()
    await page.mouse.move(box.x + (x * 0.5 + 0.5) * box.width, box.y + (-y * 0.5 + 0.5) * box.height)
    for (let notch = 0; notch < 3; notch += 1) await page.mouse.wheel(0, -240)
    if (await moonDistance() <= 1) break
  }
  // Close enough that the lunar disc fills the frame — it is 0.273 radii across.
  await expect.poll(moonDistance).toBeLessThan(1)
  await expect(canvas).toHaveAttribute('data-system-anchor', 'moon')

  await page.locator('#focus-system').click()
  await expect(canvas).toHaveAttribute('data-system-anchor', 'none')
  await expect.poll(moonDistance).toBeGreaterThan(40)
})
