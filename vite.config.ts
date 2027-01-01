import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  build: { license: { fileName: 'third-party-licenses.md' } },
  plugins: [react(), tailwindcss()],
})
