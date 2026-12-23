import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { hoverWithPointer, viewportUnits } from './scripts/deviceCss.ts'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  css: { postcss: { plugins: [viewportUnits, hoverWithPointer] } },
  // scripts/prepare-github-pages.mjs reads dist/.vite/manifest.json to preload
  // each route's page chunk from its HTML.
  build: { manifest: true },
})
