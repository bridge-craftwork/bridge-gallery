// The plain-JS vendoring build: one ES module with no dependencies, plus the CSS.
// Repos without a build step copy dist/bridge-components.{js,css} and note the tag.
import { defineConfig } from 'vite'
import { copyFileSync, mkdirSync } from 'node:fs'

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: { entry: 'src/js/index.js', formats: ['es'], fileName: () => 'bridge-components.js' },
    minify: false,
  },
  plugins: [{
    name: 'copy-css',
    closeBundle() { mkdirSync('dist', { recursive: true }); copyFileSync('src/css/bridge.css', 'dist/bridge-components.css') },
  }],
})
