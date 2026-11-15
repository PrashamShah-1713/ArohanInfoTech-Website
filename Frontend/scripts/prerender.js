import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import process from 'node:process'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server.js'
import { createServer } from 'vite'

const projectRoot = process.cwd()
const outputDirectory = resolve(projectRoot, 'dist')
const vite = await createServer({
  configFile: resolve(projectRoot, 'vite.config.js'),
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const [{ default: App }, { AuthContext }, seoModule] = await Promise.all([
    vite.ssrLoadModule('/src/App.jsx'),
    vite.ssrLoadModule('/src/contexts/AuthContextValue.js'),
    vite.ssrLoadModule('/src/seo.js'),
  ])
  const template = await readFile(resolve(outputDirectory, 'index.html'), 'utf8')
  const routes = [
    ...seoModule.seoRouteEntries,
    { page: 'home', path: '/home' },
  ]

  for (const route of routes) {
    const app = React.createElement(
      StaticRouter,
      { location: route.path },
      React.createElement(
        AuthContext.Provider,
        {
          value: {
            user: null,
            setUser: () => {},
            authToken: null,
            logout: async () => ({ success: true }),
            deleteAccount: async () => ({ success: true }),
            updateProfile: async () => ({ success: true }),
            loadingAuth: true,
          },
        },
        React.createElement(App),
      ),
    )
    const markup = renderToString(app)
    const metadata = seoModule.seoPages[route.page]
    const canonicalUrl = seoModule.getCanonicalUrl(route.page)
    const imageUrl = `${seoModule.SITE_URL}/Arohan Logo.png`
    const robots = metadata.noindex ? 'noindex, nofollow' : 'index, follow'
    const structuredData = JSON.stringify(seoModule.getStructuredData(route.page)).replace(/</g, '\\u003c')
    const head = [
      `<title>${metadata.title}</title>`,
      `<meta name="description" content="${metadata.description}">`,
      `<meta name="robots" content="${robots}">`,
      `<link rel="canonical" href="${canonicalUrl}">`,
      `<meta property="og:title" content="${metadata.title}">`,
      `<meta property="og:description" content="${metadata.description}">`,
      `<meta property="og:url" content="${canonicalUrl}">`,
      `<meta property="og:image" content="${imageUrl}">`,
      `<meta name="twitter:title" content="${metadata.title}">`,
      `<meta name="twitter:description" content="${metadata.description}">`,
      `<meta name="twitter:image" content="${imageUrl}">`,
      '<meta name="twitter:card" content="summary_large_image">',
      `<script type="application/ld+json" id="seo-structured-data">${structuredData}</script>`,
    ].join('\n    ')
    const html = template
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta\s+[^>]*(?:name|property)=["'](?:description|robots|og:title|og:description|og:url|og:image|twitter:title|twitter:description|twitter:image|twitter:card)["'][^>]*>/gi, '')
      .replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>/gi, '')
      .replace(/<script\b(?=[^>]*id=["']seo-structured-data["'])[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace('<head>', `<head>\n    ${head}`)
      .replace('<div id="root"></div>', `<div id="root">${markup}</div>`)

    const outputPath = route.path === '/'
      ? resolve(outputDirectory, 'index.html')
      : resolve(outputDirectory, route.path.slice(1), 'index.html')
    await mkdir(resolve(outputPath, '..'), { recursive: true })
    await writeFile(outputPath, html)
  }
} finally {
  await vite.close()
}
