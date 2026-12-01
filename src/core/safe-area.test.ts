import { describe, expect, it } from 'vitest'

import { applySafeArea, readSafeArea, withSafeArea } from './safe-area'

const insets = { top: 62, right: 0, bottom: 34, left: 0 }

describe('withSafeArea', () => {
  it('adds the parameter to a bare URL', () => {
    expect(withSafeArea('https://x.dev/demo/', insets)).toBe(
      'https://x.dev/demo/?pd-safe-area=62,0,34,0',
    )
  })

  it('keeps other parameters and the hash, and replaces an existing value', () => {
    expect(
      withSafeArea('https://x.dev/?story=a&pd-safe-area=1,1,1,1#top', insets),
    ).toBe('https://x.dev/?story=a&pd-safe-area=62,0,34,0#top')
  })

  it('keeps relative URLs relative', () => {
    expect(withSafeArea('/demo/?a=1', insets)).toBe(
      '/demo/?a=1&pd-safe-area=62,0,34,0',
    )
  })

  it('rounds to whole pixels', () => {
    expect(withSafeArea('/d', { ...insets, top: 61.6 })).toBe(
      '/d?pd-safe-area=62,0,34,0',
    )
  })
})

describe('readSafeArea', () => {
  it('reads the four insets', () => {
    expect(readSafeArea('?pd-safe-area=62,0,34,0')).toEqual(insets)
  })

  it.each([
    '',
    '?pd-safe-area=62,0,34',
    '?pd-safe-area=a,b,c,d',
    '?pd-safe-area=-1,0,0,0',
  ])('ignores %j', (search) => {
    expect(readSafeArea(search)).toBeNull()
  })
})

describe('applySafeArea', () => {
  it('sets the four variables on the target', () => {
    const el = document.createElement('div')
    expect(applySafeArea(el, '?pd-safe-area=62,0,34,0')).toEqual(insets)
    expect(el.style.getPropertyValue('--pd-safe-top')).toBe('62px')
    expect(el.style.getPropertyValue('--pd-safe-right')).toBe('0px')
    expect(el.style.getPropertyValue('--pd-safe-bottom')).toBe('34px')
    expect(el.style.getPropertyValue('--pd-safe-left')).toBe('0px')
  })

  it('sets nothing for a malformed value', () => {
    const el = document.createElement('div')
    expect(applySafeArea(el, '?pd-safe-area=62,0')).toBeNull()
    expect(el.getAttribute('style')).toBeNull()
  })

  it('defaults to the document and the current URL', () => {
    window.history.replaceState(null, '', '/?pd-safe-area=1,2,3,4')
    applySafeArea()
    expect(
      document.documentElement.style.getPropertyValue('--pd-safe-left'),
    ).toBe('4px')
  })
})
