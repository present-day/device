import type { SafeArea } from './devices'

/** The query parameter a framed page reads its insets from: `top,right,bottom,left` in CSS px. */
export const SAFE_AREA_PARAM = 'pd-safe-area'

const SIDES = ['top', 'right', 'bottom', 'left'] as const
/**
 * `url` with `pd-safe-area` set to the insets, rounded to whole pixels. The
 * rest of the URL is kept exactly as given, relative or not. URLs that aren't
 * http(s) or relative, such as `data:` and `about:blank`, come back unchanged.
 */
export function withSafeArea(url: string, insets: SafeArea): string {
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(url)?.[1]?.toLowerCase()
  if (scheme && scheme !== 'http' && scheme !== 'https') return url
  const hashAt = url.indexOf('#')
  const hash = hashAt < 0 ? '' : url.slice(hashAt)
  const beforeHash = hashAt < 0 ? url : url.slice(0, hashAt)
  const queryAt = beforeHash.indexOf('?')
  const path = queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt)
  const query = queryAt < 0 ? '' : beforeHash.slice(queryAt + 1)
  const params = query
    .split('&')
    .filter((part) => part && paramName(part) !== SAFE_AREA_PARAM)
  params.push(
    `${SAFE_AREA_PARAM}=${SIDES.map((side) => Math.round(insets[side])).join(',')}`,
  )
  return `${path}?${params.join('&')}${hash}`
}

function paramName(part: string): string {
  const name = part.split('=')[0] ?? ''
  try {
    return decodeURIComponent(name.replace(/\+/g, ' '))
  } catch {
    return name
  }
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
