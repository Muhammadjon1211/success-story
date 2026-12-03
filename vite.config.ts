import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const api = `http://localhost:${process.env.API_PORT ?? 3201}`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3200,
    proxy: { '/api': api, '/uploads': api },
  },
})
