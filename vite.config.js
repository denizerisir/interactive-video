import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const cleanAssetsPlugin = () => ({
  name: 'clean-assets',
  buildStart() {
    const assetsDir = path.resolve(__dirname, 'dist/assets')
    if (fs.existsSync(assetsDir)) {
      try {
        const files = fs.readdirSync(assetsDir)
        for (const f of files) {
          if (f.endsWith('.js') || f.endsWith('.css') || f.endsWith('.map')) {
            fs.unlinkSync(path.join(assetsDir, f))
          }
        }
      } catch {
        // Dropbox veya sistem kilidi varsa sessizce devam et
      }
    }
  },
})

const copyRedirectsPlugin = () => ({
  name: 'copy-redirects',
  closeBundle() {
    const src = path.resolve(__dirname, 'public/_redirects')
    const dest = path.resolve(__dirname, 'dist/_redirects')
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest)
    }
  },
})

export default defineConfig({
  plugins: [react(), cleanAssetsPlugin(), copyRedirectsPlugin()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    emptyOutDir: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
        },
      },
    },
  },
})
