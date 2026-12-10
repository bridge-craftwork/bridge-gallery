import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'node:path'

export default defineConfig({
  root: __dirname,
  base: './',
  plugins: [vue()],
  server: { fs: { allow: [resolve(__dirname, '..')] } },
  build: {
    rollupOptions: { input: { index: resolve(__dirname, 'index.html'), parity: resolve(__dirname, 'parity.html'), view: resolve(__dirname, 'view.html') } },
  },
})
