import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const from = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: from('./app'),
  // Test what gets published, not the source.
  resolve: {
    alias: [
      {
        find: '@present-day/device/core',
        replacement: from('../dist/core.mjs'),
      },
      { find: '@present-day/device', replacement: from('../dist/index.mjs') },
    ],
  },
  build: {
    outDir: from('../node_modules/.e2e'),
    emptyOutDir: true,
    target: 'esnext',
    rollupOptions: {
      input: {
        main: from('./app/index.html'),
        frame: from('./app/frame.html'),
      },
    },
  },
})
