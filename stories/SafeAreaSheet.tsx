import { useLayoutEffect } from 'react'

import { applySafeArea } from '../src/core'

/** A full-height app screen that clears the cutout the way a real page would: the frame's variable first, the browser's `env()` second. */
export function SafeAreaSheet({
  applyFromUrl = false,
}: {
  applyFromUrl?: boolean
}) {
  useLayoutEffect(() => {
    if (applyFromUrl) applySafeArea()
  }, [applyFromUrl])

  return (
    <div
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        ...(applyFromUrl
          ? { position: 'fixed', inset: 0, zIndex: 1 }
          : { height: '100%' }),
        background: 'linear-gradient(#34c76f, #0f1512 45%)',
        color: '#fff',
        font: '16px system-ui, sans-serif',
        paddingTop: 'var(--pd-safe-top, env(safe-area-inset-top, 0px))',
        paddingBottom:
          'var(--pd-safe-bottom, env(safe-area-inset-bottom, 0px))',
      }}
    >
      <header
        style={{
          padding: '12px 20px',
          font: '800 28px system-ui, sans-serif',
          borderBottom: '1px solid rgb(255 255 255 / 0.25)',
        }}
      >
        Nearby
      </header>
      <div style={{ flex: 1 }} />
      <footer
        style={{
          margin: '0 12px 12px',
          padding: '16px 20px',
          borderRadius: 20,
          background: '#fff',
          color: '#0f1512',
          fontWeight: 600,
        }}
      >
        The sheet stops above the home bar
      </footer>
    </div>
  )
}
