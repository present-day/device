import type { Meta, StoryObj } from '@storybook/react-vite'

import { Device, deviceHTML } from '../src'
import { SafeAreaSheet } from './SafeAreaSheet'
import { PHONE_PAGE, PHONE_SCREEN, TABLET_SCREEN } from './screens'

const meta = {
  title: 'Device',
  component: Device,
  args: { device: 'phone', interactive: false },
  argTypes: {
    device: {
      control: 'inline-radio',
      options: ['phone', 'tablet', 'iphone-16-pro', 'pixel-9'],
    },
    cutout: { control: 'inline-radio', options: [undefined, 'island', 'none'] },
    safeArea: {
      control: 'inline-radio',
      options: [undefined, 'expose', 'reserve', 'none'],
    },
    statusBarStyle: { control: 'inline-radio', options: ['dark', 'light'] },
  },
  parameters: { width: 320 },
  decorators: [
    (Story, context) => (
      <div
        style={{
          width: context.parameters.width,
          maxWidth: '100%',
          margin: '0 auto',
        }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Device>

export default meta
type Story = StoryObj<typeof meta>

export const Screenshot: Story = {
  args: { src: PHONE_SCREEN, alt: 'A list of nearby places' },
}

export const EmbeddedPage: Story = {
  args: { iframe: PHONE_PAGE, title: 'An embedded page', interactive: true },
}

export const Fallback: Story = {
  args: {
    iframe: 'about:blank',
    title: 'A page that failed to load',
    failed: true,
    fallback: (
      <div
        style={{
          display: 'grid',
          placeItems: 'center',
          height: '100%',
          color: '#fff',
          font: '600 24px system-ui',
        }}
      >
        The live demo is taking a break.
      </div>
    ),
  },
}

export const Children: Story = {
  args: {
    children: (
      <div
        style={{
          display: 'grid',
          placeItems: 'center',
          height: '100%',
          background: 'linear-gradient(#34c76f, #0f1512)',
          color: '#fff',
          font: '800 28px system-ui',
        }}
      >
        Any content
      </div>
    ),
  },
}

export const Tablet: Story = {
  args: { device: 'tablet', src: TABLET_SCREEN, alt: 'A countdown at 3' },
  parameters: { width: 640 },
}

export const MaxHeight: Story = {
  name: 'Max height (40vh)',
  args: {
    src: PHONE_SCREEN,
    alt: 'A list of nearby places',
    maxHeight: '40vh',
  },
}

/** The same frame from `deviceHTML`, for pages rendered without React. */
export const StaticHTML: Story = {
  render: () => (
    <div
      // biome-ignore lint/security/noDangerouslySetInnerHtml: deviceHTML escapes its input
      dangerouslySetInnerHTML={{
        __html: deviceHTML({
          src: PHONE_SCREEN,
          alt: 'A list of nearby places',
        }),
      }}
    />
  ),
}

const SHEET_PAGE = 'iframe.html?id=device--sheet-page&viewMode=story'

/** The inset-aware sheet on its own, as the page the iframe stories embed. It reads `pd-safe-area` from its URL. */
export const SheetPage: Story = {
  render: () => <SafeAreaSheet applyFromUrl />,
  parameters: { width: '100%' },
  tags: ['!autodocs'],
}

const presets = ['iphone-16-pro', 'pixel-9'] as const
const modes = ['expose', 'reserve', 'none'] as const

/** Each preset in each mode, as React children. Only `expose` runs the sheet edge to edge and clears the cutout itself. */
export const SafeAreaModes: Story = {
  render: (args) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: 24,
      }}
    >
      {presets.flatMap((device) =>
        modes.map((mode) => (
          <figure
            key={`${device}-${mode}`}
            data-shot={`${device}-${mode}`}
            style={{ margin: 0 }}
          >
            <Device {...args} device={device} safeArea={mode}>
              <SafeAreaSheet />
            </Device>
            <figcaption style={{ font: '13px system-ui', marginTop: 8 }}>
              {device} · {mode}
            </figcaption>
          </figure>
        )),
      )}
    </div>
  ),
  parameters: { width: 900 },
}

export const IPhoneExpose: Story = {
  args: {
    device: 'iphone-16-pro',
    safeArea: 'expose',
    children: <SafeAreaSheet />,
  },
}

export const IPhoneReserve: Story = {
  args: {
    device: 'iphone-16-pro',
    safeArea: 'reserve',
    children: <SafeAreaSheet />,
  },
}

export const IPhoneLightStatusBar: Story = {
  args: {
    device: 'iphone-16-pro',
    safeArea: 'reserve',
    statusBarStyle: 'light',
    children: <SafeAreaSheet />,
  },
}

export const PixelExpose: Story = {
  args: { device: 'pixel-9', safeArea: 'expose', children: <SafeAreaSheet /> },
}

export const PixelReserve: Story = {
  args: { device: 'pixel-9', safeArea: 'reserve', children: <SafeAreaSheet /> },
}

/** An embedded page that reads `pd-safe-area` with `applySafeArea()`. */
export const IPhoneIframeExpose: Story = {
  args: {
    device: 'iphone-16-pro',
    safeArea: 'expose',
    iframe: SHEET_PAGE,
    title: 'An inset-aware page',
    interactive: true,
  },
}

export const PixelIframeExpose: Story = {
  args: {
    device: 'pixel-9',
    safeArea: 'expose',
    iframe: SHEET_PAGE,
    title: 'An inset-aware page',
    interactive: true,
  },
}

export const PixelScreenshot: Story = {
  args: {
    device: 'pixel-9',
    src: PHONE_SCREEN,
    alt: 'A list of nearby places',
  },
}
