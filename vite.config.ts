import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { defineConfig } from 'vite'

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
  plugins: [react(), copyRedirectsPlugin()],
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
