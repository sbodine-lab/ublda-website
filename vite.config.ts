import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { sendContactInquiry } from './server/contactService.ts'
import { hoverWithPointer, viewportUnits } from './scripts/deviceCss.ts'

const readJsonBody = (req: IncomingMessage) =>
  new Promise<Record<string, unknown>>((resolve) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) as Record<string, unknown> : {})
      } catch {
        resolve({})
      }
    })
  })

const sendJson = (res: ServerResponse, statusCode: number, payload: unknown) => {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store, max-age=0')
  // setApiSecurityHeaders sets this in production; dev has to match or a header-sniffing bug
  // only shows up after deploy.
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.end(JSON.stringify(payload))
}

const devApiPlugin = () => ({
  name: 'ublda-dev-api',
  configureServer(server: import('vite').ViteDevServer) {
    server.middlewares.use('/api/contact', async (req: IncomingMessage, res: ServerResponse) => {
      if (req.method !== 'POST') { sendJson(res, 405, { error: 'Method not allowed' }); return }
      const result = await sendContactInquiry(await readJsonBody(req), req.socket.remoteAddress || 'local')
      sendJson(res, result.status, result.body)
    })


  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), devApiPlugin()],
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
