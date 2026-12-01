/** A cutout's shape and place, in viewport CSS px. */
export type CutoutSpec =
  | { type: 'island'; width: number; height: number; top: number }
  | {
      type: 'hole'
      diameter: number
      /** Distance from the screen's top edge to the hole's top. */
      top: number
      /** The hole's center as a fraction of the screen width. Defaults to 0.5. */
      x?: number
    }

/** `'island'` is the Dynamic Island in proportion to the screen width. */
export type Cutout = 'island' | 'none' | CutoutSpec

/** Insets from each screen edge that content should clear, in viewport CSS px, portrait. */
export interface SafeArea {
  top: number
  right: number
  bottom: number
  left: number
}

export interface DeviceButton {
  side: 'left' | 'right' | 'top'
  /** Where the button starts, as a fraction of that side's length. */
  start: number
  /** Button length, as a fraction of that side's length. */
  length: number
}

export interface DeviceSpec {
  /**
   * The CSS-pixel viewport the screen shows. A screenshot or page laid out at
   * this size fills the screen exactly; the frame takes its shape from it.
   */
  viewport: { width: number; height: number }
  /** Bezel thickness, as a fraction of the device's outer width. */
  bezel: number
  /** Screen corner radius, as a fraction of the screen width. */
  screenRadius: number
  cutout: Cutout
  buttons: readonly DeviceButton[]
  /** Hardware insets content should clear. Without it the device draws no status bar. */
  safeArea?: SafeArea
  statusBar?: StatusBarSpec
  homeIndicator?: HomeIndicatorSpec
}

/** Where the status bar sits, in viewport CSS px. */
export interface StatusBarSpec {
  /** The time's center, from the screen's left edge. */
  time: number
  /** The icons' center, from the screen's right edge. */
  icons: number
  /** The text's vertical center, from the screen's top edge. */
  center: number
  fontSize: number
}

/** The home indicator or gesture bar, in viewport CSS px. */
export interface HomeIndicatorSpec {
  width: number
  height: number
  /** Gap between the bar and the screen's bottom edge. */
  bottom: number
}

/**
 * Proportions follow the screen, not a particular model: the phone is a
 * 390 × 844 iPhone-class screen (iPhone 12 to 14), the size most app
 * screenshots and phone demos are laid out at; the tablet is an 1180 × 820
 * iPad Air in landscape.
 */
export const DEVICES = {
  phone: {
    viewport: { width: 390, height: 844 },
    bezel: 0.036,
    // Apple's 47.33 pt display corner radius on a 390 pt screen.
    screenRadius: 47.33 / 390,
    cutout: 'island',
    buttons: [
      { side: 'left', start: 0.175, length: 0.045 },
      { side: 'left', start: 0.255, length: 0.085 },
      { side: 'left', start: 0.36, length: 0.085 },
      { side: 'right', start: 0.29, length: 0.14 },
    ],
  },
  tablet: {
    viewport: { width: 1180, height: 820 },
    bezel: 0.032,
    // 18 pt display corners on a 1180 pt screen.
    screenRadius: 18 / 1180,
    cutout: 'none',
    buttons: [{ side: 'top', start: 0.84, length: 0.06 }],
  },
  // iOS 26.5 Simulator, iPhone 16 Pro: UIKit safeAreaInsets, the screen's
  // exclusion area and display corner radius, and measured status bar
  // placement. The home indicator is approximate.
  'iphone-16-pro': {
    viewport: { width: 402, height: 874 },
    bezel: 0.034,
    screenRadius: 62 / 402,
    cutout: { type: 'island', width: 125, height: 36.67, top: 14 },
    safeArea: { top: 62, right: 0, bottom: 34, left: 0 },
    statusBar: { time: 74, icons: 63, center: 33, fontSize: 17 },
    homeIndicator: { width: 134, height: 5, bottom: 8 },
    buttons: [
      { side: 'left', start: 0.175, length: 0.045 },
      { side: 'left', start: 0.255, length: 0.085 },
      { side: 'left', start: 0.36, length: 0.085 },
      { side: 'right', start: 0.29, length: 0.14 },
      { side: 'right', start: 0.6, length: 0.07 },
    ],
  },
  // Android emulator pixel_9 definition: size from nexus.xml (1080 × 2424 at
  // 420 dpi), hole and corners measured from the skin's mask. No public
  // status bar height: the top inset is the Pixel 8 overlay's, and the bottom
  // is the gesture bar; both approximate.
  'pixel-9': {
    viewport: { width: 412, height: 923 },
    bezel: 0.034,
    screenRadius: 54.5 / 412,
    cutout: { type: 'hole', diameter: 30.5, top: 17.5, x: 0.5 },
    safeArea: { top: 50, right: 0, bottom: 24, left: 0 },
    statusBar: { time: 42, icons: 50, center: 26, fontSize: 14 },
    homeIndicator: { width: 108, height: 4, bottom: 10 },
    buttons: [
      { side: 'right', start: 0.22, length: 0.07 },
      { side: 'right', start: 0.33, length: 0.14 },
    ],
  },
} as const satisfies Record<string, DeviceSpec>

export type DeviceName = keyof typeof DEVICES

/** The Dynamic Island, as fractions of the screen width (126 × 37 pt, 11 pt down, on a 393 pt screen). */
const ISLAND = { width: 126 / 393, height: 37 / 393, top: 11 / 393 }

/** How far the side buttons stand out from the body, as a fraction of the device width. */
const BUTTON_DEPTH = 0.008

export function resolveDevice(
  device: DeviceName | DeviceSpec = 'phone',
): DeviceSpec {
  return typeof device === 'string' ? DEVICES[device] : device
}

export interface DeviceGeometry {
  width: number
  height: number
  bezel: number
  radius: number
  screen: { width: number; height: number; radius: number }
  island?: { width: number; height: number; top: number }
  /** `x` is the hole's center as a fraction of the screen width. */
  hole?: { diameter: number; top: number; x: number }
  /** Present when the spec has one, whatever the cutout. */
  safeArea?: SafeArea
  buttonDepth: number
  /** Multiply the viewport by this to fit it to the screen. */
  scale: number
}

/**
 * Every measurement of a device drawn `width` units wide, in the same units.
 * For renderers that can't use the stylesheet, such as React Native.
 */
export function deviceGeometry(
  device: DeviceName | DeviceSpec,
  width: number,
  cutout?: Cutout,
): DeviceGeometry {
  const spec = resolveDevice(device)
  const bezel = spec.bezel * width
  const screenWidth = width - bezel * 2
  const screenHeight =
    (screenWidth * spec.viewport.height) / spec.viewport.width
  const screenRadius = spec.screenRadius * screenWidth
  const scale = screenWidth / spec.viewport.width
  const shape = cutout ?? spec.cutout
  const island =
    shape === 'island'
      ? {
          width: ISLAND.width * screenWidth,
          height: ISLAND.height * screenWidth,
          top: ISLAND.top * screenWidth,
        }
      : typeof shape === 'object' && shape.type === 'island'
        ? {
            width: shape.width * scale,
            height: shape.height * scale,
            top: shape.top * scale,
          }
        : undefined
  const hole =
    typeof shape === 'object' && shape.type === 'hole'
      ? {
          diameter: shape.diameter * scale,
          top: shape.top * scale,
          x: shape.x ?? 0.5,
        }
      : undefined
  const safeArea = spec.safeArea && {
    top: spec.safeArea.top * scale,
    right: spec.safeArea.right * scale,
    bottom: spec.safeArea.bottom * scale,
    left: spec.safeArea.left * scale,
  }
  return {
    width,
    height: screenHeight + bezel * 2,
    bezel,
    radius: screenRadius + bezel,
    screen: { width: screenWidth, height: screenHeight, radius: screenRadius },
    island,
    hole,
    safeArea,
    buttonDepth: BUTTON_DEPTH * width,
    scale,
  }
}

const round = (n: number) => Math.round(n * 1e4) / 1e4

/**
 * The custom properties `styles.css` draws a device from. Lengths are in
 * percent of the device's width and become `cqi` in the stylesheet.
 * `maxHeight` is any CSS length; the width shrinks to keep the shape.
 */
export function deviceVars(
  device: DeviceName | DeviceSpec = 'phone',
  options: { cutout?: Cutout; maxHeight?: string } = {},
): Record<`--pd-device-${string}`, string> {
  const spec = resolveDevice(device)
  const g = deviceGeometry(spec, 100, options.cutout)
  const vars: Record<`--pd-device-${string}`, string> = {
    '--pd-device-aspect': `${spec.viewport.width} / ${spec.viewport.height}`,
    '--pd-device-bezel': `${round(g.bezel)}`,
    '--pd-device-radius': `${round(g.radius)}`,
    '--pd-device-screen-radius': `${round(g.screen.radius)}`,
    '--pd-device-button-depth': `${round(g.buttonDepth)}`,
  }
  if (g.island) {
    vars['--pd-device-island-width'] = `${round(g.island.width)}`
    vars['--pd-device-island-height'] = `${round(g.island.height)}`
    vars['--pd-device-island-top'] = `${round(g.island.top)}`
  }
  if (g.hole) {
    vars['--pd-device-hole-size'] = `${round(g.hole.diameter)}`
    vars['--pd-device-hole-top'] = `${round(g.hole.top)}`
    vars['--pd-device-hole-x'] = `${round(g.bezel + g.hole.x * g.screen.width)}`
  }
  if (g.safeArea) {
    vars['--pd-device-safe-top'] = `${round(g.safeArea.top)}`
    vars['--pd-device-safe-bottom'] = `${round(g.safeArea.bottom)}`
  }
  if (spec.statusBar) {
    vars['--pd-device-status-time'] = `${round(spec.statusBar.time * g.scale)}`
    vars['--pd-device-status-icons'] =
      `${round(spec.statusBar.icons * g.scale)}`
    vars['--pd-device-status-center'] =
      `${round(spec.statusBar.center * g.scale)}`
    vars['--pd-device-status-font'] =
      `${round(spec.statusBar.fontSize * g.scale)}`
  }
  if (spec.homeIndicator) {
    vars['--pd-device-home-width'] =
      `${round(spec.homeIndicator.width * g.scale)}`
    vars['--pd-device-home-height'] =
      `${round(spec.homeIndicator.height * g.scale)}`
    vars['--pd-device-home-bottom'] =
      `${round(spec.homeIndicator.bottom * g.scale)}`
  }
  if (options.maxHeight)
    vars['--pd-device-max-width'] =
      `calc(${options.maxHeight} * ${round(g.width / g.height)})`
  return vars
}
