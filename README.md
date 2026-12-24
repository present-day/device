# @present-day/device

Phone and tablet frames for screenshots, embedded pages and live content. Every frame is drawn in CSS from one set of proportions in [`src/core/devices.ts`](src/core/devices.ts), so a change there reaches every site that uses the package.

The frame takes its shape from the content: the phone screen is 390 × 844 CSS pixels (an iPhone 12 to 14), so a screenshot or a page laid out at that size fills it exactly. The real-phone presets also draw the status bar and tell the content where the cutout is, the way a phone's safe area does.

<table>
  <tr>
    <td align="center"><img src="https://raw.githubusercontent.com/present-day/device/main/.github/readme/phone.webp" alt="The phone preset showing a screenshot" width="160"><br><code>phone</code></td>
    <td align="center"><img src="https://raw.githubusercontent.com/present-day/device/main/.github/readme/iphone-16-pro.webp" alt="The iPhone 16 Pro preset with its Dynamic Island and status bar" width="160"><br><code>iphone-16-pro</code></td>
    <td align="center"><img src="https://raw.githubusercontent.com/present-day/device/main/.github/readme/pixel-9.webp" alt="The Pixel 9 preset with its punch-hole camera" width="160"><br><code>pixel-9</code></td>
    <td align="center"><img src="https://raw.githubusercontent.com/present-day/device/main/.github/readme/tablet.webp" alt="The tablet preset showing a screenshot" width="320"><br><code>tablet</code></td>
  </tr>
</table>

```sh
npm i @present-day/device
```

## React

```tsx
import { Device } from '@present-day/device'

// A screenshot
<Device src="/shots/map.webp" alt="The map" className="w-72" />

// A live page, laid out at 390 × 844 and scaled to fit
<Device iframe="https://example.com/demo" title="Live demo" className="w-72" />

// Anything else
<Device className="w-72">
  <MessageThread />
</Device>
```

The stylesheet is imported for you. Give the device a width, or a `maxHeight` (any CSS length); its height follows from the shape.

| Prop                             | Default         |                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `device`                         | `'phone'`       | A preset (below) or your own `DeviceSpec`                                                                                                                                                                                                                                                                                                       |
| `cutout`                         | the device's    | `'island'`, `'none'`, or a shape: `{ type: 'island', width, height, top }` or `{ type: 'hole', diameter, top, x }`. Lengths are viewport px; a hole's `x` is its center as a fraction of the screen width (default `0.5`). On `phone` it defaults to `'none'` over an iframe. `'none'` hides the drawing; the insets still come from the device |
| `safeArea`                       | see below       | `'expose'`, `'reserve'` or `'none'`, on presets with a safe area                                                                                                                                                                                                                                                                                |
| `statusBarStyle`                 | `'dark'`        | `'dark'` text for light content, `'light'` for dark                                                                                                                                                                                                                                                                                             |
| `maxHeight`                      |                 | Any CSS length; the width shrinks to keep the whole device in it                                                                                                                                                                                                                                                                                |
| `src`, `alt`, `imgProps`         |                 | A screenshot, drawn at the screen's size                                                                                                                                                                                                                                                                                                        |
| `iframe`, `title`, `iframeProps` |                 | A page laid out at the viewport and scaled to the screen. Wins over `src` and `children`                                                                                                                                                                                                                                                        |
| `children`, `fit`                | `fit: 'screen'` | Any content. `fit: 'viewport'` lays it out at the viewport and scales it like an iframe                                                                                                                                                                                                                                                         |
| `interactive`                    | `false`         | Lets pointer events reach the screen. Off, an iframe also leaves the tab order, so it never traps a scroll                                                                                                                                                                                                                                      |
| `overlay`                        |                 | Drawn over the screen and stays interactive, e.g. a poster until the page has drawn                                                                                                                                                                                                                                                             |
| `fallback`                       |                 | Replaces the iframe, laid out at the viewport, once it has failed                                                                                                                                                                                                                                                                               |
| `loadTimeout`                    |                 | Milliseconds the iframe gets after it first scrolls into view before it counts as failed                                                                                                                                                                                                                                                        |
| `ready`, `failed`                |                 | Outside signals, e.g. from `postMessage`, since `load` can fire before hydration                                                                                                                                                                                                                                                                |
| `onStatusChange`                 |                 | `'loading'`, `'ready'` or `'failed'`                                                                                                                                                                                                                                                                                                            |

Children are clipped to the screen but don't scroll on their own. To scroll, give your content its own `overflow: auto` element. With `fit: 'screen'`, a `position: fixed` element inside sticks to the browser window, not the phone's screen. To keep it on the screen, add `contain: layout paint` to a wrapper outside the scrolling element; on the scrolling element itself, the fixed element would scroll away with the content. With `fit: 'viewport'` it already stays on the screen.

```tsx
const demo = (
  <Device device="iphone-16-pro" safeArea="expose">
    <div style={{ height: '100%', contain: 'layout paint' }}>
      <div style={{ height: '100%', overflow: 'auto' }}>
        <Feed />
      </div>
      <BottomSheet /> {/* position: fixed, pinned to the phone's screen */}
    </div>
  </Device>
)
```

## Presets

| `device`        | Viewport   | Cutout                            | Safe area (top, bottom) |
| --------------- | ---------- | --------------------------------- | ----------------------- |
| `phone`         | 390 × 844  | Dynamic Island                    | none                    |
| `tablet`        | 1180 × 820 | none                              | none                    |
| `iphone-16-pro` | 402 × 874  | Dynamic Island, 125 × 36.67       | 62, 34                  |
| `pixel-9`       | 412 × 923  | Punch hole, 30.5 across, centered | 50, 24                  |

The iPhone 16 Pro numbers come from the iOS Simulator; the Pixel 9's from the Android emulator's device definition and skin. The Pixel's insets are approximate, since its status bar height isn't published.

## The safe area

On a preset with a safe area, `safeArea` decides how the content meets the cutout:

| Mode      | Default for             | What happens                                                                                                    |
| --------- | ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `reserve` | `iframe` and `children` | Solid status bar and home bands; the content gets the screen between them. Works with any content               |
| `expose`  |                         | Content runs edge to edge under a transparent status bar and gets the insets, so it can clear the cutout itself |
| `none`    | `src`                   | No status bar or insets; a screenshot carries its own                                                           |

<table>
  <tr>
    <td align="center"><img src="https://raw.githubusercontent.com/present-day/device/main/.github/readme/safe-area-reserve.webp" alt="Reserve: solid status bar and home bands around the content" width="180"><br><code>reserve</code></td>
    <td align="center"><img src="https://raw.githubusercontent.com/present-day/device/main/.github/readme/iphone-16-pro.webp" alt="Expose: content runs edge to edge and clears the Dynamic Island itself" width="180"><br><code>expose</code></td>
    <td align="center"><img src="https://raw.githubusercontent.com/present-day/device/main/.github/readme/safe-area-none.webp" alt="None: no status bar or insets, so the header sits under the Dynamic Island" width="180"><br><code>none</code></td>
  </tr>
</table>

In `expose`, content reads four CSS variables, `--pd-safe-top`, `--pd-safe-right`, `--pd-safe-bottom` and `--pd-safe-left`. Fall back to `env()` and the same CSS works on a real phone:

```css
padding-top: var(--pd-safe-top, env(safe-area-inset-top, 0px));
```

React children get the variables on their wrapper. An iframe gets them through its URL: the frame adds `pd-safe-area=top,right,bottom,left` (CSS px), and the page applies it once at startup:

```ts
import { applySafeArea } from '@present-day/device/core'

applySafeArea() // sets --pd-safe-* on <html>; does nothing without the parameter
```

`withSafeArea(url, insets)` builds the same URL yourself. Changing the device or mode changes the URL, which reloads the iframe.

## Without React

`deviceHTML()` returns the same frame as an HTML string, for Markdown output or other server-rendered pages. It uses only `<span>` and `<img>`, so it can sit inside a `<button>` or `<figure>`. Load `@present-day/device/styles.css` on the page.

```ts
import { deviceHTML } from '@present-day/device/core'

deviceHTML({ src: '/shots/map.webp', alt: 'The map', width: 390, height: 844 })
```

`@present-day/device/core` has no React, no stylesheet import and no `"use client"`, so it is safe in build scripts and React Native. `deviceGeometry(device, width)` gives every measurement in your own units for renderers that can't use the stylesheet.

## Theming

| Custom property            | Default                                                                     |
| -------------------------- | --------------------------------------------------------------------------- |
| `--pd-device-color`        | `#1c1c1e` (body and buttons)                                                |
| `--pd-device-screen-color` | `#000` (behind content while it loads)                                      |
| `--pd-device-edge`         | `hsl(0 0% 50% / 0.25)` (hairline that keeps the body visible on dark pages) |
| `--pd-device-shadow`       | `0 24px 48px -24px rgb(0 0 0 / 0.45)`                                       |
| `--pd-device-status-color` | `#fff`, or `#000` with `statusBarStyle="light"` (the bands in `reserve`)    |

## Development

```sh
bun install
bun run storybook
bun run test
bun run build
bunx playwright install --with-deps   # once, for the e2e browsers
bun run test:e2e    # Chromium, Firefox and WebKit, against the build
bun run test:size   # gzipped size against the budget in scripts/size.mjs
```

## Publishing (maintainers)

Commits on `main` that start with `fix:` or `feat:` keep a release pull request open, with the next version and `CHANGELOG.md`. Merging it tags the release and publishes it from the same `publish-npm.yml` run, through npm trusted publishing (OIDC, no token). The release pull request is opened by GitHub Actions, so CI does not run on it; `main` has already passed. A `vX.Y.Z` tag pushed by hand still publishes.

## Made by Present Day

[Present Day](https://present.day) is a small New York studio that designs and builds apps that ship. See what else we've made, or hire us to build yours, at [present.day](https://present.day).
