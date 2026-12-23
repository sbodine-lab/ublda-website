import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { hoverWithPointer, viewportUnits } from './scripts/deviceCss.ts'

/** The worker reads the speech engine from public/speech, already zipped, so
    the 15 MB copy its library adds to the build isn't needed. */
const noSecondEngine = (): Plugin => ({
  name: 'no-second-engine',
  generateBundle(_, bundle) {
    for (const name of Object.keys(bundle)) if (name.endsWith('.wasm')) delete bundle[name]
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), noSecondEngine()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  css: { postcss: { plugins: [viewportUnits, hoverWithPointer] } },
  worker: { format: 'es', plugins: () => [noSecondEngine()] },
  // scripts/prepare-github-pages.mjs reads dist/.vite/manifest.json to preload
  // each route's page chunk from its HTML.
  build: { manifest: true },
})
