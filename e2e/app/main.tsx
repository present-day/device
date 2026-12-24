import { Device, type DeviceStatus } from '@present-day/device'
import { type ReactNode, useState } from 'react'
import { createRoot } from 'react-dom/client'

const params = new URLSearchParams(window.location.search)

const SHOT = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844"><rect width="390" height="844" fill="#2a6"/></svg>',
)}`

function Taps({ children }: { children?: ReactNode }) {
  const [taps, setTaps] = useState(0)
  return (
    <>
      <button type="button" onClick={() => setTaps((count) => count + 1)}>
        Tap
      </button>
      <output aria-label="Taps">{taps}</output>
      {children}
    </>
  )
}

function Framed() {
  const [status, setStatus] = useState<DeviceStatus[]>([])
  return (
    <>
      <output aria-label="Statuses">{status.join(' ')}</output>
      {params.has('below') && <div style={{ height: '200vh' }} />}
      <Device
        device={params.has('insets') ? 'iphone-16-pro' : 'phone'}
        safeArea={params.has('insets') ? 'expose' : undefined}
        iframe={params.get('src') ?? './frame.html'}
        title="Live demo"
        style={{ width: 288 }}
        interactive={params.has('interactive')}
        loadTimeout={Number(params.get('timeout')) || undefined}
        fallback={<p>Could not load the demo</p>}
        onStatusChange={(next) => setStatus((all) => [...all, next])}
      />
      <button type="button">After the device</button>
    </>
  )
}

const cases: Record<string, () => ReactNode> = {
  shot: () => <Device src={SHOT} alt="The map" style={{ width: 288 }} />,
  tablet: () => (
    <Device device="tablet" src={SHOT} alt="The map" style={{ width: 400 }} />
  ),
  'max-height': () => (
    <div style={{ width: 600 }}>
      <Device src={SHOT} alt="The map" maxHeight="400px" />
    </div>
  ),
  frame: () => <Framed />,
  viewport: () => (
    <Device fit="viewport" style={{ width: 195 }}>
      <div data-testid="content" style={{ height: '100%' }}>
        Laid out at the viewport
      </div>
    </Device>
  ),
  insets: () => (
    <Device device="iphone-16-pro" safeArea="expose" style={{ width: 300 }}>
      <div
        data-testid="content"
        style={{
          boxSizing: 'border-box',
          height: '100%',
          paddingTop: 'var(--pd-safe-top)',
          paddingBottom: 'var(--pd-safe-bottom)',
        }}
      >
        Under the island
      </div>
    </Device>
  ),
  reserve: () => (
    <Device device="iphone-16-pro" style={{ width: 300 }}>
      <div data-testid="content" style={{ height: '100%' }}>
        Between the bars
      </div>
    </Device>
  ),
  fixed: () => (
    <div style={{ padding: 40 }}>
      <Device style={{ width: 288 }}>
        <div style={{ height: '100%', contain: 'layout paint' }}>
          <div style={{ height: '100%', overflow: 'auto' }}>
            <div style={{ height: 2000 }}>Feed</div>
          </div>
          <div
            data-testid="sheet"
            style={{ position: 'fixed', inset: 'auto 0 0', height: 80 }}
          >
            Bottom sheet
          </div>
        </div>
      </Device>
    </div>
  ),
  taps: () => (
    <Device
      style={{ width: 288 }}
      interactive={params.has('interactive')}
      overlay={params.has('overlay') ? <Taps /> : undefined}
    >
      {params.has('overlay') ? <p>Under the overlay</p> : <Taps />}
    </Device>
  ),
}

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <>
      <h1>Device</h1>
      {cases[params.get('case') ?? 'shot']?.()}
    </>,
  )
}
