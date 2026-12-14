import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

const emptyShim = fileURLToPath(new URL('./src/shims/empty.ts', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
  resolve: {
    alias: {
      // jsPDFの未使用プラグイン(.html()や.addSvgAsImage())が動的importするだけで、呼び出すことはない
      html2canvas: emptyShim,
      dompurify: emptyShim,
      canvg: emptyShim,
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons.svg', 'fonts/*.ttf'],
      manifest: {
        id: '/',
        name: 'yuragi',
        short_name: 'yuragi',
        description: '更年期の症状を記録するための手帳。診断はしません。',
        lang: 'ja',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#FAF5F0',
        theme_color: '#A24B58',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,ttf}'],
        // PDFに埋め込む日本語フォント(~1MB x2)は完全オフラインでのPDF生成に必要なため
        // precacheに含める。既定の上限(2MB)だとwarningになるため引き上げておく。
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
      },
      devOptions: {
        enabled: true,
      },
    }),
  ],
})
