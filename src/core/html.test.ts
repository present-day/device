import { describe, expect, it } from 'vitest'

import { deviceHTML } from './html'

describe('deviceHTML', () => {
  it('frames a screenshot with the phone defaults', () => {
    const html = deviceHTML({
      src: '/shot.webp',
      alt: 'The map',
      width: 390,
      height: 844,
    })
    expect(html).toContain('class="pd-device"')
    expect(html).toContain('--pd-device-aspect:390 / 844')
    expect(html).toContain(
      '<img class="pd-device-fill" src="/shot.webp" alt="The map" width="390" height="844" loading="lazy"',
    )
    expect(html).toContain('pd-device-island')
    expect(html.match(/class="pd-device-button"/g)).toHaveLength(4)
  })

  it('escapes what it is given', () => {
    const html = deviceHTML({ src: '/a.webp?x=1&y="2"', alt: '<b>"hi"</b>' })
    expect(html).toContain('src="/a.webp?x=1&amp;y=&quot;2&quot;"')
    expect(html).toContain('alt="&lt;b&gt;&quot;hi&quot;&lt;/b&gt;"')
  })

  it('uses only phrasing elements, so it can sit inside a button', () => {
    const html = deviceHTML({ src: '/a.webp', alt: '' })
    expect(html).not.toMatch(/<(div|figure|p)\b/)
  })

  it('drops the island for cutout none and on the tablet', () => {
    expect(
      deviceHTML({ src: '/a.webp', alt: '', cutout: 'none' }),
    ).not.toContain('pd-device-island')
    expect(
      deviceHTML({ src: '/a.webp', alt: '', device: 'tablet' }),
    ).not.toContain('pd-device-island')
  })
})

describe('deviceHTML on the phone', () => {
  it('renders as before', () => {
    expect(deviceHTML({ src: '/a.webp', alt: 'A' })).toMatchInlineSnapshot(
      `"<span class="pd-device" style="--pd-device-aspect:390 / 844;--pd-device-bezel:3.6;--pd-device-radius:14.8621;--pd-device-screen-radius:11.2621;--pd-device-button-depth:0.8;--pd-device-island-width:29.7527;--pd-device-island-height:8.7369;--pd-device-island-top:2.5975"><span class="pd-device-body"><span class="pd-device-button" data-side="left" style="--pd-device-button-start:17.5%;--pd-device-button-length:4.5%"></span><span class="pd-device-button" data-side="left" style="--pd-device-button-start:25.5%;--pd-device-button-length:8.5%"></span><span class="pd-device-button" data-side="left" style="--pd-device-button-start:36%;--pd-device-button-length:8.5%"></span><span class="pd-device-button" data-side="right" style="--pd-device-button-start:28.999999999999996%;--pd-device-button-length:14.000000000000002%"></span><span class="pd-device-screen"><img class="pd-device-fill" src="/a.webp" alt="A" loading="lazy" decoding="async"><span class="pd-device-island"></span></span></span></span>"`,
    )
  })
})

describe('deviceHTML cutout shapes', () => {
  it('draws the hole on pixel-9 and the island on iphone-16-pro', () => {
    const pixel = deviceHTML({ device: 'pixel-9', src: '/a.webp', alt: '' })
    expect(pixel).toContain('<span class="pd-device-hole"></span>')
    expect(pixel).not.toContain('pd-device-island')
    expect(
      deviceHTML({ device: 'iphone-16-pro', src: '/a.webp', alt: '' }),
    ).toContain('<span class="pd-device-island"></span>')
  })

  it('draws no status bar', () => {
    for (const device of ['iphone-16-pro', 'pixel-9'] as const)
      expect(deviceHTML({ device, src: '/a.webp', alt: '' })).not.toMatch(
        /class="pd-device-(status|home)/,
      )
  })
})
