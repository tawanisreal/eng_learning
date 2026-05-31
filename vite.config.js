import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/eng_learning/', // กำหนดชื่อ repository ของ GitHub เพื่อให้รันบน GitHub Pages ได้ถูกต้อง
})
