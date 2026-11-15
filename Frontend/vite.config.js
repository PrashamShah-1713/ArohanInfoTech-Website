import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { seoRouteEntries } from './src/seo.js'

const prerenderedRoutes = new Map([
  ...seoRouteEntries.map(({ path }) => [path, path === '/' ? 'index.html' : `${path.slice(1)}/index.html`]),
  ['/home', 'home/index.html'],
])

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      {
        name: 'serve-prerendered-seo-routes',
        configurePreviewServer(server) {
          server.middlewares.use((request, response, next) => {
            if (request.method !== 'GET' && request.method !== 'HEAD') {
              next()
              return
            }

            const pathname = new URL(request.url || '/', 'http://localhost').pathname
            const routePath = pathname.length > 1 && pathname.endsWith('/')
              ? pathname.slice(0, -1)
              : pathname
            const routeFile = prerenderedRoutes.get(routePath)

            if (!routeFile) {
              next()
              return
            }

            readFile(resolve(process.cwd(), 'dist', routeFile))
              .then((html) => {
                response.statusCode = 200
                response.setHeader('Content-Type', 'text/html; charset=utf-8')
                response.end(request.method === 'HEAD' ? undefined : html)
              })
              .catch(next)
          })
        },
      },
    ],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_URL || 'http://localhost:3000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  }
})
