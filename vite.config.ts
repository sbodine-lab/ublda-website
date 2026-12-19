import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { housingApiPayloadForRoute } from './server/housingApi.ts'
import { sendContactInquiry } from './server/contactService.ts'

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

    server.middlewares.use('/api', async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      const url = new URL(req.url || '/', 'http://localhost')
      const housingPath = url.pathname
      const isHousingApi = [
        /^\/facilities(?:\/|$)/,
        /^\/map\/layers(?:\/|$)/,
        /^\/analytics\/geographies(?:\/|$)/,
        /^\/provider\/claim-facility$/,
        /^\/submissions\/facility-correction$/,
        /^\/referrals$/,
        /^\/admin\/review-queue$/,
        /^\/housing(?:\/|$)/,
      ].some((pattern) => pattern.test(housingPath))

      if (!isHousingApi) {
        next()
        return
      }

      const body = req.method && ['GET', 'HEAD'].includes(req.method) ? undefined : await readJsonBody(req)
      const query = Object.fromEntries(url.searchParams.entries())
      const payload = housingApiPayloadForRoute(req.method, housingPath, {
        query,
        body,
        headers: req.headers as Record<string, string | string[] | undefined>,
      })

      sendJson(res, payload.status, payload)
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
  // scripts/prepare-github-pages.mjs reads dist/.vite/manifest.json to preload
  // each route's page chunk from its HTML.
  build: { manifest: true },
})
