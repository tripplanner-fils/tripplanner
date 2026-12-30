import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  // host: true makes the dev server reachable from outside its container.
  server: { host: true, port: 5173, strictPort: true },
})
