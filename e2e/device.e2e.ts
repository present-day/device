import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page, test } from '@playwright/test'

const open = async (page: Page, query: string) => {
  await page.goto(`/?case=${query}`)
  await expect(page.locator('.pd-device')).toBeVisible()
}

const box = async (target: Locator) => {
  const found = await target.boundingBox()
  if (!found) throw new Error('not laid out')
  return found
}

const screen = (page: Page) => page.locator('.pd-device-screen')
const device = (page: Page) => page.locator('.pd-device')

/** Asserts `inner` lies within `outer`, to the pixel. */
function expectInside(
  inner: { x: number; y: number; width: number; height: number },
  outer: { x: number; y: number; width: number; height: number },
) {
  expect(inner.x).toBeGreaterThanOrEqual(outer.x - 1)
  expect(inner.y).toBeGreaterThanOrEqual(outer.y - 1)
  expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 1)
  expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height + 1)
}

test('the phone takes its width and its screen keeps the 390 by 844 shape', async ({
  page,
}) => {
  await open(page, 'shot')
  const frame = await box(device(page))
  const shown = await box(screen(page))
  expect(frame.width).toBeCloseTo(288, 0)
  expect(shown.height / shown.width).toBeCloseTo(844 / 390, 2)
  expectInside(shown, frame)
  const shot = await box(page.getByRole('img', { name: 'The map' }))
  expect(shot.width).toBeCloseTo(shown.width, 0)
  expect(shot.height).toBeCloseTo(shown.height, 0)
})

test('the tablet screen keeps the 1180 by 820 shape', async ({ page }) => {
  await open(page, 'tablet')
  const shown = await box(screen(page))
  expect(shown.width / shown.height).toBeCloseTo(1180 / 820, 2)
})

test('maxHeight narrows the device until the whole of it fits', async ({
  page,
}) => {
  await open(page, 'max-height')
  const frame = await box(device(page))
  expect(frame.height).toBeLessThanOrEqual(400.5)
  expect(frame.height).toBeGreaterThan(390)
  expect(frame.width).toBeLessThan(300)
})

test('an embedded page is laid out at 390 by 844 and scaled to the screen', async ({
  page,
}) => {
  await open(page, 'frame')
  const framed = page.frameLocator('iframe[title="Live demo"]')
  await expect(framed.getByLabel('Viewport')).toHaveText('390 x 844')
  const shown = await box(screen(page))
  const frame = await box(page.locator('iframe'))
  // To a tenth of a pixel: a rounded scale leaves a line of the screen's
  // background showing beside and under the page.
  expect(frame.width).toBeCloseTo(shown.width, 1)
  expect(frame.height).toBeCloseTo(shown.height, 1)
  await expect(device(page)).toHaveAttribute('data-status', 'ready')
  await expect(page.getByLabel('Statuses')).toHaveText('loading ready')
})

test('an embedded page reads the safe area the device passes it', async ({
  page,
}) => {
  await open(page, 'frame&insets')
  const framed = page.frameLocator('iframe[title="Live demo"]')
  await expect(framed.getByLabel('Viewport')).toHaveText('402 x 874')
  await expect(framed.locator('body')).toHaveCSS('padding-top', '62px')
})

test('content with fit viewport is laid out at 390 wide and scaled', async ({
  page,
}) => {
  await open(page, 'viewport')
  const content = page.getByTestId('content')
  expect(await content.evaluate((element) => element.clientWidth)).toBe(390)
  expect(await content.evaluate((element) => element.clientHeight)).toBe(844)
  const shown = await box(screen(page))
  expect((await box(content)).width).toBeCloseTo(shown.width, 0)
})

test('safeArea expose gives content the insets, scaled to the screen', async ({
  page,
}) => {
  await open(page, 'insets')
  const shown = await box(screen(page))
  const content = page.getByTestId('content')
  const padding = await content.evaluate((element) => {
    const style = getComputedStyle(element)
    return [parseFloat(style.paddingTop), parseFloat(style.paddingBottom)]
  })
  expect(padding[0]).toBeCloseTo((62 / 402) * shown.width, 0)
  expect(padding[1]).toBeCloseTo((34 / 402) * shown.width, 0)
  // The content runs under the status bar and the island.
  expect((await box(content)).y).toBeCloseTo(shown.y, 0)
})

test('safeArea reserve keeps content between the status bar and the home band', async ({
  page,
}) => {
  await open(page, 'reserve')
  const shown = await box(screen(page))
  const content = await box(page.getByTestId('content'))
  const scale = shown.width / 402
  expect(content.y - shown.y).toBeCloseTo(62 * scale, 0)
  expect(content.height).toBeCloseTo(shown.height - (62 + 34) * scale, 0)
})

test('a fixed element inside a contained wrapper stays on the screen', async ({
  page,
}) => {
  await open(page, 'fixed')
  const shown = await box(screen(page))
  const sheet = await box(page.getByTestId('sheet'))
  expectInside(sheet, shown)
  expect(sheet.y + sheet.height).toBeCloseTo(shown.y + shown.height, 0)
  expect(sheet.width).toBeCloseTo(shown.width, 0)
})

test('content ignores the pointer until the device is interactive', async ({
  page,
}) => {
  await open(page, 'taps')
  const center = await box(page.getByRole('button', { name: 'Tap' }))
  await page.mouse.click(
    center.x + center.width / 2,
    center.y + center.height / 2,
  )
  await expect(page.getByLabel('Taps')).toHaveText('0')

  await open(page, 'taps&interactive')
  await page.getByRole('button', { name: 'Tap' }).click()
  await expect(page.getByLabel('Taps')).toHaveText('1')
})

test('an overlay takes taps even when the device is not interactive', async ({
  page,
}) => {
  await open(page, 'taps&overlay')
  await page.getByRole('button', { name: 'Tap' }).click()
  await expect(page.getByLabel('Taps')).toHaveText('1')
})

test('Tab skips an embedded page unless the device is interactive', async ({
  page,
}) => {
  await open(page, 'frame')
  await expect(device(page)).toHaveAttribute('data-status', 'ready')
  await page.getByRole('heading').click()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', { name: 'After the device' }),
  ).toBeFocused()

  await open(page, 'frame&interactive')
  await expect(device(page)).toHaveAttribute('data-status', 'ready')
  await page.getByRole('heading').click()
  await page.keyboard.press('Tab')
  await expect(
    page
      .frameLocator('iframe[title="Live demo"]')
      .getByRole('button', { name: 'Framed button' }),
  ).toBeFocused()
  await expect(
    page.getByRole('button', { name: 'After the device' }),
  ).not.toBeFocused()
})

test('a page that never loads gives way to the fallback after loadTimeout', async ({
  page,
}) => {
  await page.route('**/never.html', () => {})
  await open(page, 'frame&src=/never.html&timeout=400')
  await expect(page.getByText('Could not load the demo')).toBeVisible()
  await expect(device(page)).toHaveAttribute('data-status', 'failed')
  await expect(page.getByLabel('Statuses')).toHaveText('loading failed')
  await expect(page.locator('iframe')).toHaveCount(0)
})

test('the load clock starts only once the device scrolls into view', async ({
  page,
}) => {
  await page.route('**/never.html', () => {})
  await open(page, 'frame&src=/never.html&timeout=300&below')
  await page.waitForTimeout(900)
  await expect(device(page)).toHaveAttribute('data-status', 'loading')
  await device(page).scrollIntoViewIfNeeded()
  await expect(device(page)).toHaveAttribute('data-status', 'failed')
})

for (const name of ['shot', 'insets', 'frame&interactive']) {
  test(`${name}: no accessibility violations`, async ({ page }) => {
    await open(page, name)
    if (name.startsWith('frame')) {
      await expect(device(page)).toHaveAttribute('data-status', 'ready')
    }
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations).toEqual([])
  })
}
