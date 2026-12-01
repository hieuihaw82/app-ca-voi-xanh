import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    // three.js được tải riêng (lazy) sau khi khung giao diện hiện ra; gói này
    // nặng ~700 kB nên nâng ngưỡng cảnh báo cho đúng thực tế.
    chunkSizeWarningLimit: 800,
  },
});
