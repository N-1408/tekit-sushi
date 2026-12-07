import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  server: { allowedHosts: true, host: true, proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } }, plugins: [react()], build: { outDir: 'dist' } })
