/// <reference types="vite/client" />
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'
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

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')
  const apiTarget = resolveApiProxyTarget(process.env.VITE_API_PROXY_TARGET || env.VITE_API_URL)

  return {
    plugins: [react(), bonkimalsDevPreviewPlugin()],
    build: {
      chunkSizeWarningLimit: 550,
      rollupOptions: {
        output: {
          manualChunks(id): string | undefined {
            if (!id.includes('node_modules')) return undefined
            if (id.includes('/@mui/icons-material/')) {
              return 'mui-icons'
            }
            if (
              id.includes('/react/')
              || id.includes('/react-dom/')
              || id.includes('/react-router')
              || id.includes('/@mui/')
              || id.includes('/@emotion/')
            ) {
              return 'ui-vendor'
            }
            if (id.includes('/@tanstack/')) {
              return 'query-vendor'
            }
            if (id.includes('/axios/')) {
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
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          ws: true,
        },
        '/v1': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 3000,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          ws: true,
        },
        '/v1': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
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