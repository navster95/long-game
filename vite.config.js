import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { api } from './api.js'

// The SQLite API runs inside Vite, so both `npm run dev` and `npm start` (preview) have it.
const sqliteApi = {
  name: 'mission-api',
  configureServer: (s) => { s.middlewares.use('/api', api) },
  configurePreviewServer: (s) => { s.middlewares.use('/api', api) },
}

export default defineConfig({ plugins: [react(), sqliteApi] })
