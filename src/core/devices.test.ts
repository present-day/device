import { describe, expect, it } from 'vitest'

import { DEVICES, deviceGeometry, deviceVars } from './devices'

describe('deviceGeometry', () => {
  it.each(Object.keys(DEVICES) as (keyof typeof DEVICES)[])(
    'gives the %s screen the viewport shape',
    (name) => {
      const { viewport } = DEVICES[name]
      const g = deviceGeometry(name, 300)
      expect(g.screen.width / g.screen.height).toBeCloseTo(
        viewport.width / viewport.height,
        6,
      )
      expect(g.width).toBe(300)
      expect(g.height).toBeCloseTo(g.screen.height + g.bezel * 2, 6)
      expect(g.scale * viewport.width).toBeCloseTo(g.screen.width, 6)
    },
  )

  it('rounds the body around the screen with the bezel', () => {
    const g = deviceGeometry('phone', 400)
    expect(g.radius).toBeCloseTo(g.screen.radius + g.bezel, 6)
  })

  it('draws the island only when the cutout is island', () => {
    expect(deviceGeometry('phone', 300).island).toBeDefined()
    expect(deviceGeometry('phone', 300, 'none').island).toBeUndefined()
    expect(deviceGeometry('tablet', 300).island).toBeUndefined()
  })
})

describe('deviceVars', () => {
  it('sets the screen aspect from the viewport', () => {
    expect(deviceVars('phone')['--pd-device-aspect']).toBe('390 / 844')
  })

  it('narrows the device so a max height fits the whole frame', () => {
    const vars = deviceVars('phone', { maxHeight: '80vh' })
    const g = deviceGeometry('phone', 100)
    const ratio = Number(
      vars['--pd-device-max-width']?.match(/\* ([\d.]+)\)/)?.[1],
    )
    expect(ratio).toBeCloseTo(g.width / g.height, 3)
  })

  it('leaves out the island when there is none', () => {
    expect(deviceVars('phone', { cutout: 'none' })).not.toHaveProperty(
      '--pd-device-island-width',
    )
  })
})

describe('existing presets', () => {
  it('keeps phone and tablet vars unchanged', () => {
    expect(deviceVars('phone')).toMatchInlineSnapshot(`
      {
        "--pd-device-aspect": "390 / 844",
        "--pd-device-bezel": "3.6",
        "--pd-device-button-depth": "0.8",
        "--pd-device-island-height": "8.7369",
        "--pd-device-island-top": "2.5975",
        "--pd-device-island-width": "29.7527",
        "--pd-device-radius": "14.8621",
        "--pd-device-screen-radius": "11.2621",
      }
    `)
    expect(deviceVars('tablet')).toMatchInlineSnapshot(`
      {
        "--pd-device-aspect": "1180 / 820",
        "--pd-device-bezel": "3.2",
        "--pd-device-button-depth": "0.8",
        "--pd-device-radius": "4.6278",
        "--pd-device-screen-radius": "1.4278",
      }
    `)
  })
})

describe('real presets', () => {
  const width = (name: 'iphone-16-pro' | 'pixel-9') => {
    const spec = DEVICES[name]
    return spec.viewport.width / (1 - spec.bezel * 2)
  }

  it('gives iphone-16-pro an island and its safe area', () => {
    const g = deviceGeometry('iphone-16-pro', width('iphone-16-pro'))
    expect(g.scale).toBeCloseTo(1, 6)
    expect(g.island?.width).toBeCloseTo(125, 0)
    expect(g.island?.height).toBeCloseTo(36.67, 1)
    expect(g.island?.top).toBeCloseTo(14, 0)
    expect(g.hole).toBeUndefined()
    expect(g.safeArea).toEqual({ top: 62, right: 0, bottom: 34, left: 0 })
  })

  it('scales the safe area to the caller units', () => {
    const g = deviceGeometry('iphone-16-pro', 200)
    expect(g.safeArea?.top).toBeCloseTo(62 * g.scale, 6)
    expect(g.safeArea?.bottom).toBeCloseTo(34 * g.scale, 6)
  })

  it('takes a cutout override object and keeps the safe area', () => {
    const moved = deviceGeometry('iphone-16-pro', 300, {
      type: 'hole',
      diameter: 20,
      top: 10,
      x: 0.2,
    })
    expect(moved.hole?.x).toBe(0.2)
    expect(moved.island).toBeUndefined()
    const none = deviceGeometry('iphone-16-pro', 300, 'none')
    expect(none.island).toBeUndefined()
    expect(none.safeArea).toEqual(deviceGeometry('iphone-16-pro', 300).safeArea)
  })

  it('emits hole vars in percent of the device width', () => {
    const vars = deviceVars('phone', {
      cutout: { type: 'hole', diameter: 39, top: 19.5, x: 0.5 },
    })
    const g = deviceGeometry('phone', 100)
    expect(Number(vars['--pd-device-hole-size'])).toBeCloseTo(39 * g.scale, 3)
    expect(Number(vars['--pd-device-hole-top'])).toBeCloseTo(19.5 * g.scale, 3)
    expect(Number(vars['--pd-device-hole-x'])).toBeCloseTo(50, 3)
    expect(vars).not.toHaveProperty('--pd-device-island-width')
  })
})

describe('pixel-9', () => {
  it('gives pixel-9 a centered hole', () => {
    const spec = DEVICES['pixel-9']
    const g = deviceGeometry(
      'pixel-9',
      spec.viewport.width / (1 - spec.bezel * 2),
    )
    expect(g.hole?.x).toBe(0.5)
    expect(g.hole?.diameter).toBeCloseTo(30.5, 0)
    expect(g.hole?.top).toBeCloseTo(17.5, 0)
    expect(g.island).toBeUndefined()
    expect(g.safeArea).toEqual({ top: 50, right: 0, bottom: 24, left: 0 })
  })
})
