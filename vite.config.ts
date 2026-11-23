/// <reference types="vite/client" />
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'path'

function bonkimalsDevPreviewPlugin(): Plugin {
  const previewPath = resolve(import.meta.dirname, 'scripts/blender/bonkimals-preview.html')
  return {
    name: 'bonkimals-dev-preview',
    configureServer(server) {
      server.middlewares.use('/bonkimals-preview.html', (_req, res, next) => {
        if (!existsSync(previewPath)) {
          next()
          return
        }
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(readFileSync(previewPath, 'utf-8'))
      })
    },
  }
}

function resolveApiProxyTarget(configuredApiUrl: string | undefined): string {
  const value = configuredApiUrl?.trim()
  if (!value || value.startsWith('/')) return 'http://localhost:8000'

  const url = new URL(value)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('VITE_API_URL must use HTTP or HTTPS')
  }
  return url.origin
}

function sendProxyJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

function handleOfflineApiFallback(req: IncomingMessage, res: ServerResponse): boolean {
  if (!('headersSent' in res) || res.headersSent) return true
  const url = (req.url || '').split('?')[0]
  const method = req.method || 'GET'

  if (method === 'GET' && url === '/api/health') {
    sendProxyJson(res, 200, { status: 'ok', offline: true })
    return true
  }
  if (
    url === '/api/auth/refresh'
    || url === '/api/auth/me'
    || url === '/api/ai-hub/auth/me'
  ) {
    sendProxyJson(res, 401, { detail: 'Backend offline' })
    return true
  }
  if (
    method === 'GET'
    && (url === '/api/accounts/save' || url === '/api/anima/accounts/save')
  ) {
    sendProxyJson(res, 200, { revision: 0, snapshot: null })
    return true
  }
  if (
    method === 'GET'
    && (url === '/api/versions' || url.startsWith('/api/versions/latest'))
  ) {
    sendProxyJson(res, 200, [])
    return true
  }
  if (url.startsWith('/api/') || url.startsWith('/v1/')) {
    sendProxyJson(res, 503, { detail: 'Backend offline' })
    return true
  }
  return false
}

function offlinePreviewApiPlugin(enabled: boolean): Plugin {
  return {
    name: 'offline-preview-api-fallback',
    configurePreviewServer(server) {
      if (!enabled) return
      server.middlewares.use((req, res, next) => {
        if (handleOfflineApiFallback(req, res)) return
        next()
      })
    },
  }
}

function buildProxyConfig(apiTarget: string): ProxyOptions {
  return {
    target: apiTarget,
    changeOrigin: true,
    ws: true,
    configure(proxy, _options) {
      void _options
      proxy.on('error', (_err, req, res) => {
        handleOfflineApiFallback(req, res as ServerResponse)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')
  const apiTarget = resolveApiProxyTarget(process.env.VITE_API_PROXY_TARGET || env.VITE_API_URL)
  const useOfflinePreviewApi = process.env.PW_PREVIEW === '1' && !process.env.VITE_API_PROXY_TARGET

  return {
    plugins: [react(), bonkimalsDevPreviewPlugin(), offlinePreviewApiPlugin(useOfflinePreviewApi)],
    build: {
      chunkSizeWarningLimit: 550,
      rollupOptions: {
        output: {
          manualChunks(id): string | undefined {
            const normalizedId = id.replace(/\\/g, '/')
            if (!normalizedId.includes('node_modules')) return undefined
            if (normalizedId.includes('/three/examples/')) {
              return 'three-addons'
            }
            if (normalizedId.includes('/three/')) {
              return 'three-core'
            }
            if (normalizedId.includes('/phaser/')) {
              return 'phaser-vendor'
            }
            if (normalizedId.includes('/@mui/icons-material/')) {
              return 'mui-icons'
            }
            if (
              normalizedId.includes('/react/')
              || normalizedId.includes('/react-dom/')
              || normalizedId.includes('/react-router')
              || normalizedId.includes('/@mui/')
              || normalizedId.includes('/@emotion/')
            ) {
              return 'ui-vendor'
            }
            if (normalizedId.includes('/@tanstack/')) {
              return 'query-vendor'
            }
            if (normalizedId.includes('/axios/')) {
              return 'network-vendor'
            }
            return undefined
          },
        },
      },
    },
    server: {
      port: 3000,
      proxy: {
        '/api': buildProxyConfig(apiTarget),
        '/v1': buildProxyConfig(apiTarget),
      },
    },
    preview: {
      port: 3000,
      ...(useOfflinePreviewApi
        ? {}
        : {
            proxy: {
              '/api': buildProxyConfig(apiTarget),
              '/v1': buildProxyConfig(apiTarget),
            },
          }),
    },
    resolve: {
      alias: {
        '@': resolve(import.meta.dirname, 'src'),
        '@components': resolve(import.meta.dirname, 'src/components'),
        '@pages': resolve(import.meta.dirname, 'src/pages'),
        '@hooks': resolve(import.meta.dirname, 'src/hooks'),
        '@stores': resolve(import.meta.dirname, 'src/stores'),
        '@types': resolve(import.meta.dirname, 'src/types'),
        '@utils': resolve(import.meta.dirname, 'src/utils'),
        '@services': resolve(import.meta.dirname, 'src/services'),
      },
    },
  }
})