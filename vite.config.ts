/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, type Plugin } from 'vite'

// Mirrors api/src/dev.ts; loaded through Vite because the API is bundler-resolved.
type DevApi = { middleware: (request: IncomingMessage, response: ServerResponse, next: () => void) => void; summary: string } | null

/** Serves /api (and simulated sign-in) from api/src/dev.ts during `npm run dev`. */
function devApi(): Plugin {
  return {
    name: 'santa-dev-api',
    apply: 'serve',
    configureServer(server) {
      const ready = server
        .ssrLoadModule('/api/src/dev.ts')
        .then((module) => (module.createDevApi as (root: string) => Promise<DevApi>)(server.config.root))
        .then((api) => {
          if (api) server.config.logger.info(`  Dev API: ${api.summary}`)
          return api
        })
      server.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith('/api/') && !request.url?.startsWith('/.auth/')) return next()
        ready.then((api) => (api ? api.middleware(request, response, next) : next()), next)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs so the build works under any sub-path.
  base: './',
  plugins: [react(), tailwindcss(), devApi()],
  build: {
    chunkSizeWarningLimit: 1600,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'api/**/*.test.ts'],
  },
})
