import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  build: {
    rolldownOptions: {input: {main:'index.html', brindis:'brindis-6d3f/index.html'}},
  },
  plugins: [react(), tailwindcss()],
})
