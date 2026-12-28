import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the same build works locally and under the GitHub Pages
  // project sub-path (https://<user>.github.io/my-portfolio/).
  base: './',
  plugins: [react()],
})
