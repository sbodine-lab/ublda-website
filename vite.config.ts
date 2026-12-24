import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { clipOrHide, hoverWithPointer, viewportUnits } from './scripts/deviceCss.ts'

/** The worker reads the speech engine from public/speech, already zipped, so
    the 15 MB copy its library adds to the build isn't needed. */
const noSecondEngine = (): Plugin => ({
  name: 'no-second-engine',
  generateBundle(_, bundle) {
    for (const name of Object.keys(bundle)) if (name.endsWith('.wasm')) delete bundle[name]
  },
})

/** What fetchRest in pageLoading.ts brings ahead waits behind everything the
    page on screen still needs. */
const quietAhead = (): Plugin => ({
  name: 'quiet-ahead',
  apply: 'build',
  transform(code, id) {
    if (!id.includes('vite/preload-helper')) return
    const quiet = code.replace('document.head.appendChild(link)', 'if (window.ahead) link.fetchPriority = "low"; $&')
    if (quiet === code) this.warn('Vite loads files another way now. Update quietAhead in vite.config.ts.')
    return quiet
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), noSecondEngine(), quietAhead()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  css: { postcss: { plugins: [viewportUnits, clipOrHide, hoverWithPointer] } },
  worker: { format: 'es', plugins: () => [noSecondEngine()] },
  // scripts/prepare-github-pages.mjs reads dist/.vite/manifest.json to preload
  // each route's page chunk from its HTML.
  build: {
    manifest: true,
    // An iPad from 2014 stops at Safari 15.8, Samsung Internet 18 is Chrome 99 and
    // Windows 7 has Firefox 115. src/lib/olderBrowsers.ts adds what they lack.
    target: ['chrome99', 'edge99', 'firefox104', 'safari15.4'],
    // These change once in a while and the site changes every week, so in files of
    // their own they stay on the device (src/lib/keepFiles.ts) through an update.
    rollupOptions: {
      output: {
        manualChunks: (id) => (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id) ? 'react' : /node_modules\/gsap\//.test(id) ? 'gsap' : undefined),
      },
    },
  },
})
