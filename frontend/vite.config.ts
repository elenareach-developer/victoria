/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // В разработке фронт ходит на FastAPI через прокси — без CORS.
    proxy: { '/api': 'http://localhost:8000' },
  },
  build: {
    // Основной чанк — React + MUI (~185 КБ gzip); страницы и Recharts вынесены в ленивые чанки.
    chunkSizeWarningLimit: 650,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
