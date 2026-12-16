import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icon-180.png'],
    manifest: { name: 'Vaktrac', short_name: 'Vaktrac', lang: 'es', start_url: './', scope: './',
      display: 'standalone', theme_color: '#ffffff', background_color: '#ffffff',
      icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) }
  })]
})
