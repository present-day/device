import clsx from 'clsx'
import {
  type CSSProperties,
  type IframeHTMLAttributes,
  type ImgHTMLAttributes,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import {
  type Cutout,
  type DeviceName,
  type DeviceSpec,
  deviceGeometry,
  deviceVars,
  resolveDevice,
  type SafeArea,
} from '../core/devices'
import { withSafeArea } from '../core/safe-area'

export type DeviceStatus = 'loading' | 'ready' | 'failed'

export type SafeAreaMode = 'expose' | 'reserve' | 'none'

export interface DeviceProps {
  /** A preset or your own spec. Defaults to `phone`. */
  device?: DeviceName | DeviceSpec
  /** Defaults to the device's own cutout. On a device without a safe area
   * (`phone`) it's hidden over an iframe, which would have no way to clear it.
   * `none` hides the drawing; the insets still come from the device. */
  cutout?: Cutout
  /**
   * How content meets the cutout, on devices with a safe area:
   * `expose` runs content edge to edge and gives it the insets as
   * `--pd-safe-*` (children) or a `pd-safe-area` URL parameter (iframes);
   * `reserve` draws solid bars and lays content out between them;
   * `none` draws no status bar. Defaults to `reserve` for iframes and
   * children and `none` for screenshots.
   */
  safeArea?: SafeAreaMode
  /** `dark` (default) draws dark text for light content. */
  statusBarStyle?: 'dark' | 'light'
  /** Any CSS length. The width shrinks so the whole device fits. */
  maxHeight?: string
  className?: string
  style?: CSSProperties

  /** A screenshot, drawn at the screen's size. */
  src?: string
  alt?: string
  imgProps?: ImgHTMLAttributes<HTMLImageElement>

  /** A page, laid out at the device's viewport and scaled to the screen. Takes
   * precedence over `src` and `children`. */
  iframe?: string
  /** Required with `iframe`; the frame's accessible name. */
  title?: string
  iframeProps?: IframeHTMLAttributes<HTMLIFrameElement>

  /** Anything else on the screen. */
  children?: ReactNode
  /** `screen` (default) draws children at the screen's size; `viewport` lays
   * them out at the device's viewport and scales them, like an iframe. */
  fit?: 'screen' | 'viewport'

  /** Lets pointer events reach the screen content. Off by default, so an
   * embedded page never traps a scroll gesture; an off iframe also leaves
   * the tab order. */
  interactive?: boolean
  /** Drawn over the screen at the screen's size, e.g. a poster until the
   * embedded page has drawn. Stays interactive. */
  overlay?: ReactNode

  /** Replaces the iframe, laid out at the viewport, once it has failed. */
  fallback?: ReactNode
  /** Milliseconds the iframe gets to load after it first scrolls into view
   * before it counts as failed. No timeout when omitted. */
  loadTimeout?: number
  /** Marks the iframe loaded, for pages that report it themselves (say with
   * `postMessage`) because `load` can fire before hydration. */
  ready?: boolean
  /** Marks the iframe failed and shows `fallback`. */
  failed?: boolean
  onStatusChange?: (status: DeviceStatus) => void
}

const useIsoLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * A device frame around a screenshot, an embedded page or any content, drawn
 * in CSS from the proportions in `DEVICES`. Give it a width (or `maxHeight`);
 * the height follows from the device's shape.
 */
export function Device({
  device = 'phone',
  cutout,
  safeArea,
  statusBarStyle = 'dark',
  maxHeight,
  className,
  style,
  src,
  alt = '',
  imgProps,
  iframe,
  title,
  iframeProps,
  children,
  fit = 'screen',
  interactive = false,
  overlay,
  fallback,
  loadTimeout,
  ready,
  failed,
  onStatusChange,
}: DeviceProps) {
  const spec = resolveDevice(device)
  const insets = spec.safeArea
  const mode: SafeAreaMode = !insets
    ? 'none'
    : (safeArea ?? (iframe || (!src && children != null) ? 'reserve' : 'none'))
  const shownCutout = cutout ?? (iframe && !insets ? 'none' : spec.cutout)
  const geometry = deviceGeometry(spec, 100, shownCutout)
  const rootRef = useRef<HTMLDivElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const iframeSrc =
    iframe && mode === 'expose' && insets
      ? withSafeArea(iframe, insets)
      : iframe
  const status = useLoadStatus({
    page: iframeSrc,
    rootRef,
    loadTimeout,
    ready,
    failed,
    onStatusChange,
  })
  const scaled = !!iframe || fit === 'viewport'

  useIsoLayoutEffect(() => {
    const screen = screenRef.current
    if (!scaled || !screen) return
    // The laid-out width, fractions included: clientWidth is rounded, which
    // left a hairline of the screen's background beside and under the content.
    const measure = () => {
      const width =
        parseFloat(getComputedStyle(screen).width) || screen.clientWidth
      if (!width) return
      screen.style.setProperty(
        '--pd-device-scale',
        String(width / spec.viewport.width),
      )
      screen.dataset.scaled = ''
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(screen)
    return () => observer.disconnect()
  }, [scaled, spec.viewport.width])

  const reserved = mode === 'reserve' && insets
  const viewportStyle = {
    width: spec.viewport.width,
    height: reserved
      ? spec.viewport.height - insets.top - insets.bottom
      : spec.viewport.height,
  }
  const contentVars =
    mode === 'none' || !insets
      ? undefined
      : safeAreaVars(
          mode === 'expose' ? insets : ZERO,
          fit === 'viewport' ? undefined : geometry.safeArea,
        )

  let content: ReactNode
  if (iframe && status.value === 'failed') {
    content = fallback ? (
      <div className="pd-device-viewport" style={viewportStyle}>
        {fallback}
      </div>
    ) : null
  } else if (iframe) {
    const { onLoad, ...rest } = iframeProps ?? {}
    content = (
      <iframe
        src={iframeSrc}
        title={title}
        loading="lazy"
        tabIndex={interactive ? undefined : -1}
        {...rest}
        onLoad={(event) => {
          status.markLoaded()
          onLoad?.(event)
        }}
        className={clsx('pd-device-viewport pd-device-content', rest.className)}
        style={{ ...viewportStyle, ...rest.style }}
      />
    )
  } else if (src) {
    content = (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        {...imgProps}
        className={clsx('pd-device-fill', imgProps?.className)}
      />
    )
  } else if (children != null) {
    content =
      fit === 'viewport' ? (
        <div
          className="pd-device-viewport pd-device-content"
          style={{ ...viewportStyle, ...contentVars }}
        >
          {children}
        </div>
      ) : (
        <div className="pd-device-fill pd-device-content" style={contentVars}>
          {children}
        </div>
      )
  }

  return (
    <div
      ref={rootRef}
      className={clsx('pd-device', className)}
      data-interactive={interactive}
      data-status={iframe ? status.value : undefined}
      style={
        {
          ...deviceVars(spec, { cutout: shownCutout, maxHeight }),
          ...style,
        } as CSSProperties
      }
    >
      <div className="pd-device-body">
        {spec.buttons.map((button) => (
          <span
            key={`${button.side}-${button.start}`}
            className="pd-device-button"
            data-side={button.side}
            style={
              {
                '--pd-device-button-start': `${button.start * 100}%`,
                '--pd-device-button-length': `${button.length * 100}%`,
              } as CSSProperties
            }
          />
        ))}
        <div
          ref={screenRef}
          className="pd-device-screen"
          data-safe-area={mode === 'none' ? undefined : mode}
        >
          {content}
          {overlay != null ? (
            <div className="pd-device-fill">{overlay}</div>
          ) : null}
          {mode !== 'none' ? (
            <>
              <StatusBar
                mode={mode}
                barStyle={statusBarStyle}
                drawn={!!spec.statusBar}
              />
              {spec.homeIndicator ? (
                <span
                  className="pd-device-home"
                  data-mode={mode}
                  data-style={statusBarStyle}
                  aria-hidden="true"
                />
              ) : null}
            </>
          ) : null}
          {geometry.island ? (
            <span className="pd-device-island" aria-hidden="true" />
          ) : null}
          {geometry.hole ? (
            <span className="pd-device-hole" aria-hidden="true" />
          ) : null}
        </div>
      </div>
    </div>
  )
}

const ZERO: SafeArea = { top: 0, right: 0, bottom: 0, left: 0 }

/** `--pd-safe-*` in viewport px, or in `cqi` of the device when drawn at the screen's size. */
function safeAreaVars(insets: SafeArea, screen?: SafeArea): CSSProperties {
  const value = (side: keyof SafeArea) =>
    screen && insets[side]
      ? `calc(${Math.round(screen[side] * 1e4) / 1e4} * 1cqi)`
      : `${insets[side]}px`
  return {
    '--pd-safe-top': value('top'),
    '--pd-safe-right': value('right'),
    '--pd-safe-bottom': value('bottom'),
    '--pd-safe-left': value('left'),
  } as CSSProperties
}

function StatusBar({
  mode,
  barStyle,
  drawn,
}: {
  mode: SafeAreaMode
  barStyle: 'dark' | 'light'
  drawn: boolean
}) {
  if (!drawn)
    return (
      <span
        className="pd-device-status"
        data-mode={mode}
        data-style={barStyle}
        aria-hidden="true"
      />
    )
  return (
    <span
      className="pd-device-status"
      data-mode={mode}
      data-style={barStyle}
      aria-hidden="true"
    >
      <span className="pd-device-status-time">9:41</span>
      <span className="pd-device-status-icons">
        <span className="pd-device-status-signal" />
        <span className="pd-device-status-wifi" />
        <span className="pd-device-status-battery" />
      </span>
    </span>
  )
}

/**
 * `loading` until the iframe fires `load` (or `ready` is passed), `failed` if
 * `loadTimeout` runs out first. Once ready it never regresses: a slow
 * navigation inside the page is not an outage. A new URL starts over. The clock starts when the
 * device first scrolls into view, since the iframe loads lazily.
 */
function useLoadStatus({
  page,
  rootRef,
  loadTimeout,
  ready,
  failed,
  onStatusChange,
}: {
  page: string | undefined
  rootRef: RefObject<HTMLDivElement | null>
  loadTimeout?: number
  ready?: boolean
  failed?: boolean
  onStatusChange?: (status: DeviceStatus) => void
}) {
  const active = !!page
  // A change of hash alone loads nothing, so no `load` would follow it.
  const url = page?.split('#')[0]
  const [ownUrl, setOwnUrl] = useState(url)
  const [own, setOwn] = useState<DeviceStatus>('loading')
  if (url !== ownUrl) {
    setOwnUrl(url)
    setOwn('loading')
  }
  const value: DeviceStatus = failed
    ? 'failed'
    : ready || own === 'ready'
      ? 'ready'
      : own

  const onChangeRef = useRef(onStatusChange)
  useEffect(() => {
    onChangeRef.current = onStatusChange
  })
  // StrictMode runs this twice on mount, with the one status.
  const reportedRef = useRef<DeviceStatus | null>(null)
  useEffect(() => {
    if (!active) reportedRef.current = null
    else if (reportedRef.current !== value) {
      reportedRef.current = value
      onChangeRef.current?.(value)
    }
  }, [active, value])

  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  })

  useEffect(() => {
    const root = rootRef.current
    if (!active || !loadTimeout || !root) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        timer = setTimeout(() => {
          if (valueRef.current === 'loading') setOwn('failed')
        }, loadTimeout)
      },
      { threshold: 0.1 },
    )
    observer.observe(root)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [active, url, loadTimeout, rootRef])

  return {
    value,
    markLoaded: () => setOwn((s) => (s === 'loading' ? 'ready' : s)),
  }
}
