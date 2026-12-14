import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Keep Chart.js out of the entry chunk; only the KPI detail page needs it.
        manualChunks: (id) => (id.includes('node_modules/chart.js') || id.includes('vue-chartjs') ? 'charts' : undefined),
      },
    },
  },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
})
