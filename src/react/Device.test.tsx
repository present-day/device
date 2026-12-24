import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { act, fireEvent, render, screen } from '@testing-library/react'
import { version } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEVICES } from '../core/devices'
import { intersectionObservers } from '../test/setup'
import { Device } from './Device'

describe('Device', () => {
  it('draws a screenshot at the screen size with the island', () => {
    const { container } = render(<Device src="/shot.webp" alt="The map" />)
    const img = screen.getByAltText('The map')
    expect(img).toHaveClass('pd-device-fill')
    expect(container.querySelector('.pd-device-island')).not.toBeNull()
    expect(container.firstElementChild).toHaveStyle({
      '--pd-device-aspect': '390 / 844',
    })
  })

  it('lays an iframe out at the viewport, out of the tab order, without the island', () => {
    const { container } = render(
      <Device iframe="https://example.com" title="Demo" />,
    )
    const frame = screen.getByTitle('Demo')
    expect(frame).toHaveStyle({ width: '390px', height: '844px' })
    expect(frame).toHaveAttribute('tabindex', '-1')
    expect(frame).toHaveAttribute('loading', 'lazy')
    expect(container.querySelector('.pd-device-island')).toBeNull()
    expect(container.firstElementChild).toHaveAttribute(
      'data-interactive',
      'false',
    )
  })

  it('keeps an interactive iframe in the tab order', () => {
    render(<Device iframe="https://example.com" title="Demo" interactive />)
    expect(screen.getByTitle('Demo')).not.toHaveAttribute('tabindex')
  })

  it('scales viewport content to the measured screen', () => {
    const width = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(195)
    const { container } = render(
      <Device iframe="https://example.com" title="Demo" />,
    )
    const screenEl = container.querySelector<HTMLElement>('.pd-device-screen')
    expect(screenEl?.style.getPropertyValue('--pd-device-scale')).toBe('0.5')
    expect(screenEl).toHaveAttribute('data-scaled')
    width.mockRestore()
  })

  it('renders children at the screen size by default and at the viewport on request', () => {
    const { rerender, container } = render(
      <Device>
        <p>Hello</p>
      </Device>,
    )
    expect(
      container.querySelector('.pd-device-fill.pd-device-content'),
    ).not.toBeNull()
    rerender(
      <Device fit="viewport">
        <p>Hello</p>
      </Device>,
    )
    expect(container.querySelector('.pd-device-viewport')).toHaveStyle({
      width: '390px',
    })
  })

  it('passes the iframe load through and reports ready', () => {
    const onLoad = vi.fn()
    const onStatusChange = vi.fn()
    render(
      <Device
        iframe="https://example.com"
        title="Demo"
        iframeProps={{ onLoad }}
        onStatusChange={onStatusChange}
      />,
    )
    fireEvent.load(screen.getByTitle('Demo'))
    expect(onLoad).toHaveBeenCalledOnce()
    expect(onStatusChange).toHaveBeenLastCalledWith('ready')
  })

  it('shows the fallback when told the page failed', () => {
    render(
      <Device
        iframe="https://example.com"
        title="Demo"
        failed
        fallback={<p>Taking a break</p>}
      />,
    )
    expect(screen.queryByTitle('Demo')).toBeNull()
    expect(screen.getByText('Taking a break')).toBeInTheDocument()
  })

  describe('loadTimeout', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('stays ready when a URL change leaves the loaded page as it is', () => {
      const onStatusChange = vi.fn()
      const tree = (iframe: string) => (
        <Device
          device="iphone-16-pro"
          safeArea="expose"
          iframe={iframe}
          title="Demo"
          onStatusChange={onStatusChange}
        />
      )
      const { rerender } = render(tree('https://x.dev/?pd-safe-area=1'))
      fireEvent.load(screen.getByTitle('Demo'))
      rerender(tree('https://x.dev/?pd-safe-area=2'))
      rerender(tree('https://x.dev/?pd-safe-area=2#part'))
      expect(onStatusChange.mock.calls.flat()).toEqual(['loading', 'ready'])
    })

    it('gives a new page its own chance to load', () => {
      const onStatusChange = vi.fn()
      const tree = (iframe: string) => (
        <Device
          iframe={iframe}
          title="Demo"
          loadTimeout={1000}
          fallback={<p>Taking a break</p>}
          onStatusChange={onStatusChange}
        />
      )
      const { rerender } = render(tree('https://example.com/a'))
      const timeOut = () =>
        act(() => {
          for (const observer of intersectionObservers) observer.enter()
          vi.advanceTimersByTime(1000)
        })
      timeOut()
      expect(screen.getByText('Taking a break')).toBeInTheDocument()

      rerender(tree('https://example.com/b'))
      fireEvent.load(screen.getByTitle('Demo'))
      expect(screen.queryByText('Taking a break')).toBeNull()

      rerender(tree('https://example.com/c'))
      timeOut()
      expect(screen.getByText('Taking a break')).toBeInTheDocument()
      expect(onStatusChange.mock.calls.flat()).toEqual([
        'loading',
        'failed',
        'loading',
        'ready',
        'loading',
        'failed',
      ])
    })

    const renderTimed = (props: { ready?: boolean } = {}) =>
      render(
        <Device
          iframe="https://example.com"
          title="Demo"
          loadTimeout={1000}
          fallback={<p>Taking a break</p>}
          {...props}
        />,
      )

    it('starts the clock when the device scrolls into view', () => {
      renderTimed()
      act(() => vi.advanceTimersByTime(5000))
      expect(screen.getByTitle('Demo')).toBeInTheDocument()
      act(() => {
        for (const observer of intersectionObservers) observer.enter()
      })
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByText('Taking a break')).toBeInTheDocument()
    })

    it('never fails once the page has loaded', () => {
      renderTimed()
      act(() => {
        for (const observer of intersectionObservers) observer.enter()
      })
      fireEvent.load(screen.getByTitle('Demo'))
      act(() => vi.advanceTimersByTime(5000))
      expect(screen.getByTitle('Demo')).toBeInTheDocument()
    })

    it('counts an outside ready signal as loaded', () => {
      renderTimed({ ready: true })
      act(() => {
        for (const observer of intersectionObservers) observer.enter()
      })
      act(() => vi.advanceTimersByTime(5000))
      expect(screen.getByTitle('Demo')).toBeInTheDocument()
    })
  })
})

describe('Device on the phone', () => {
  // React 18 writes the attributes in another order.
  it.skipIf(version.startsWith('18'))('renders as before', () => {
    const shot = render(<Device src="/a.webp" alt="A" />)
    expect(shot.container.innerHTML).toMatchInlineSnapshot(
      `"<div class="pd-device" data-interactive="false" style="--pd-device-aspect: 390 / 844; --pd-device-bezel: 3.6; --pd-device-radius: 14.8621; --pd-device-screen-radius: 11.2621; --pd-device-button-depth: 0.8; --pd-device-island-width: 29.7527; --pd-device-island-height: 8.7369; --pd-device-island-top: 2.5975;"><div class="pd-device-body"><span class="pd-device-button" data-side="left" style="--pd-device-button-start: 17.5%; --pd-device-button-length: 4.5%;"></span><span class="pd-device-button" data-side="left" style="--pd-device-button-start: 25.5%; --pd-device-button-length: 8.5%;"></span><span class="pd-device-button" data-side="left" style="--pd-device-button-start: 36%; --pd-device-button-length: 8.5%;"></span><span class="pd-device-button" data-side="right" style="--pd-device-button-start: 28.999999999999996%; --pd-device-button-length: 14.000000000000002%;"></span><div class="pd-device-screen"><img alt="A" loading="lazy" decoding="async" class="pd-device-fill" src="/a.webp"><span class="pd-device-island" aria-hidden="true"></span></div></div></div>"`,
    )
    shot.unmount()
    const page = render(<Device iframe="https://x.dev/" title="Demo" />)
    expect(page.container.innerHTML).toMatchInlineSnapshot(
      `"<div class="pd-device" data-interactive="false" data-status="loading" style="--pd-device-aspect: 390 / 844; --pd-device-bezel: 3.6; --pd-device-radius: 14.8621; --pd-device-screen-radius: 11.2621; --pd-device-button-depth: 0.8;"><div class="pd-device-body"><span class="pd-device-button" data-side="left" style="--pd-device-button-start: 17.5%; --pd-device-button-length: 4.5%;"></span><span class="pd-device-button" data-side="left" style="--pd-device-button-start: 25.5%; --pd-device-button-length: 8.5%;"></span><span class="pd-device-button" data-side="left" style="--pd-device-button-start: 36%; --pd-device-button-length: 8.5%;"></span><span class="pd-device-button" data-side="right" style="--pd-device-button-start: 28.999999999999996%; --pd-device-button-length: 14.000000000000002%;"></span><div class="pd-device-screen"><iframe src="https://x.dev/" title="Demo" loading="lazy" tabindex="-1" class="pd-device-viewport pd-device-content" style="width: 390px; height: 844px;"></iframe></div></div></div>"`,
    )
  })
})

describe('safe area', () => {
  const css = readFileSync(resolve('src/core/styles.css'), 'utf8')

  it('reserves the bands by default for an iframe on a preset with a safe area', () => {
    const { container } = render(
      <Device device="iphone-16-pro" iframe="https://x.dev/" title="Demo" />,
    )
    const frame = screen.getByTitle('Demo')
    expect(frame.getAttribute('src')).toBe('https://x.dev/')
    expect(frame).toHaveStyle({ width: '402px', height: `${874 - 62 - 34}px` })
    expect(
      container.querySelector('.pd-device-status[data-mode="reserve"]'),
    ).not.toBeNull()
    expect(container.querySelector('.pd-device-island')).not.toBeNull()
  })

  it('passes the insets to an iframe in expose', () => {
    render(
      <Device
        device="iphone-16-pro"
        safeArea="expose"
        iframe="https://x.dev/?a=1"
        title="Demo"
      />,
    )
    const frame = screen.getByTitle('Demo')
    expect(frame.getAttribute('src')).toBe(
      'https://x.dev/?a=1&pd-safe-area=62,0,34,0',
    )
    expect(frame).toHaveStyle({ height: '874px' })
  })

  it('sets the variables on children in expose and zeros them in reserve', () => {
    const { container, rerender } = render(
      <Device device="iphone-16-pro" safeArea="expose" fit="viewport">
        <p>Hi</p>
      </Device>,
    )
    const content = () =>
      container.querySelector<HTMLElement>('.pd-device-content')
    expect(content()?.style.getPropertyValue('--pd-safe-top')).toBe('62px')
    expect(content()?.style.getPropertyValue('--pd-safe-bottom')).toBe('34px')
    rerender(
      <Device device="iphone-16-pro" fit="viewport">
        <p>Hi</p>
      </Device>,
    )
    expect(content()?.style.getPropertyValue('--pd-safe-top')).toBe('0px')
    expect(content()).toHaveStyle({ height: `${874 - 62 - 34}px` })
  })

  it('scales the children variables to the screen with fit screen', () => {
    const { container } = render(
      <Device device="iphone-16-pro" safeArea="expose">
        <p>Hi</p>
      </Device>,
    )
    const value = container
      .querySelector<HTMLElement>('.pd-device-content')
      ?.style.getPropertyValue('--pd-safe-top')
    expect(value).toMatch(/^calc\([\d.]+ \* 1cqi\)$/)
  })

  it('leaves a screenshot alone by default', () => {
    const { container } = render(
      <Device device="iphone-16-pro" src="/a.webp" alt="A" />,
    )
    expect(container.querySelector('.pd-device-status')).toBeNull()
    expect(container.querySelector('.pd-device-island')).not.toBeNull()
  })

  it('draws no cutout for cutout none but keeps the insets', () => {
    const { container } = render(
      <Device
        device="iphone-16-pro"
        cutout="none"
        safeArea="expose"
        iframe="https://x.dev/"
        title="Demo"
      />,
    )
    expect(container.querySelector('.pd-device-island')).toBeNull()
    expect(screen.getByTitle('Demo').getAttribute('src')).toContain(
      'pd-safe-area=62,0,34,0',
    )
  })

  it('draws the time and follows the status bar style', () => {
    const { container } = render(
      <Device
        device="iphone-16-pro"
        statusBarStyle="light"
        iframe="https://x.dev/"
        title="Demo"
      />,
    )
    const bar = container.querySelector('.pd-device-status')
    expect(bar).toHaveTextContent('9:41')
    expect(bar).toHaveAttribute('data-style', 'light')
  })

  it('updates when the device or mode changes', () => {
    const { container, rerender } = render(
      <Device
        device="iphone-16-pro"
        safeArea="expose"
        iframe="https://x.dev/"
        title="Demo"
      />,
    )
    rerender(
      <Device
        device="pixel-9"
        safeArea="expose"
        iframe="https://x.dev/"
        title="Demo"
      />,
    )
    expect(screen.getByTitle('Demo').getAttribute('src')).toBe(
      'https://x.dev/?pd-safe-area=50,0,24,0',
    )
    expect(container.querySelector('.pd-device-island')).toBeNull()
    rerender(
      <Device
        device="pixel-9"
        safeArea="reserve"
        iframe="https://x.dev/"
        title="Demo"
      />,
    )
    expect(screen.getByTitle('Demo').getAttribute('src')).toBe('https://x.dev/')
    expect(screen.getByTitle('Demo')).toHaveStyle({
      height: `${923 - 50 - 24}px`,
    })
    rerender(
      <Device device="pixel-9" safeArea="expose" fit="viewport">
        <p>Hi</p>
      </Device>,
    )
    expect(
      container
        .querySelector<HTMLElement>('.pd-device-content')
        ?.style.getPropertyValue('--pd-safe-top'),
    ).toBe('50px')
  })

  it('draws a hole on pixel-9 and an island on iphone-16-pro', () => {
    const pixel = render(<Device device="pixel-9" src="/a.webp" alt="A" />)
    expect(pixel.container.querySelector('.pd-device-hole')).not.toBeNull()
    expect(pixel.container.querySelector('.pd-device-island')).toBeNull()
    pixel.rerender(
      <Device device="pixel-9" cutout="none" src="/a.webp" alt="A" />,
    )
    expect(pixel.container.querySelector('.pd-device-hole')).toBeNull()
  })

  it('draws no time or icons for a spec without a status bar', () => {
    const { container } = render(
      <Device
        device={{ ...DEVICES['iphone-16-pro'], statusBar: undefined }}
        iframe="https://x.dev/"
        title="Demo"
      />,
    )
    expect(container.querySelector('.pd-device-status-time')).toBeNull()
    expect(container.querySelector('.pd-device-status-icons')).toBeNull()
  })

  it('keeps content below the status bar and cutout in the stacking order', () => {
    expect(css).toMatch(/\.pd-device-content\s*\{[^}]*isolation: isolate/)
  })

  it('stretches a reserved screenshot between the bands', () => {
    expect(css.replace(/\s+/g, '')).toMatch(
      /img\.pd-device-fill\{[^}]*height:calc\(100%-\(var\(--pd-device-safe-top\)\+var\(--pd-device-safe-bottom\)\)\*1cqi\)/,
    )
  })

  it('never blocks taps on the content', () => {
    const { container } = render(
      <Device device="iphone-16-pro" safeArea="expose">
        <p>Hi</p>
      </Device>,
    )
    for (const selector of [
      '.pd-device-status',
      '.pd-device-island',
      '.pd-device-home',
    ])
      expect(container.querySelector(selector)).toHaveAttribute(
        'aria-hidden',
        'true',
      )
    for (const selector of [
      '.pd-device-status',
      '.pd-device-island',
      '.pd-device-hole',
      '.pd-device-home',
    ])
      expect(css).toMatch(
        new RegExp(
          `${selector.replace('.', '\\.')}(\\s*,[^{]*)?\\s*\\{[^}]*pointer-events: none`,
        ),
      )
  })
})
