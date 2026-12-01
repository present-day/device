import type { SafeArea } from './devices'

/** The query parameter a framed page reads its insets from: `top,right,bottom,left` in CSS px. */
export const SAFE_AREA_PARAM = 'pd-safe-area'

const SIDES = ['top', 'right', 'bottom', 'left'] as const
const BASE = 'http://pd.invalid'

/** `url` with `pd-safe-area` set to the insets, rounded to whole pixels. Keeps other parameters, the hash, and relative URLs relative. */
export function withSafeArea(url: string, insets: SafeArea): string {
  const absolute = /^[a-z][a-z\d+.-]*:/i.test(url)
  const parsed = new URL(url, BASE)
  parsed.searchParams.set(
    SAFE_AREA_PARAM,
    SIDES.map((side) => Math.round(insets[side])).join(','),
  )
  const out = parsed.toString().replace(/%2C/gi, ',')
  return absolute ? out : out.slice(BASE.length)
}

/** The insets in a query string, or null when the parameter is absent or malformed. */
export function readSafeArea(search: string): SafeArea | null {
  const value = new URLSearchParams(search).get(SAFE_AREA_PARAM)
  if (!value) return null
  const parts = value.split(',')
  if (parts.length !== 4) return null
  const numbers = parts.map((part) =>
    /^\d+(\.\d+)?$/.test(part) ? Number(part) : Number.NaN,
  )
  if (numbers.some(Number.isNaN)) return null
  const [top, right, bottom, left] = numbers as [number, number, number, number]
  return { top, right, bottom, left }
}

/**
 * Sets `--pd-safe-top`, `--pd-safe-right`, `--pd-safe-bottom` and
 * `--pd-safe-left` on `target` from the page URL's `pd-safe-area`. Does
 * nothing when it's absent, so CSS falls back to `env(safe-area-inset-*)`.
 */
export function applySafeArea(
  target: HTMLElement = document.documentElement,
  search: string = location.search,
): SafeArea | null {
  const insets = readSafeArea(search)
  if (!insets) return null
  for (const side of SIDES)
    target.style.setProperty(`--pd-safe-${side}`, `${insets[side]}px`)
  return insets
}
