/// <reference types="vite/client" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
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
  },  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        ws: true,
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
})