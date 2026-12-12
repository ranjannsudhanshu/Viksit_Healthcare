import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Keep the frontend on one predictable local URL.
// If 5173 is occupied, Vite reports the conflict instead of silently
// switching to 5174, 5175, etc.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
})
