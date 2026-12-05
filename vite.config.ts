import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

/**
 * App chạy dưới đường dẫn con cavoixanhkontum.com/hanh-trinh/ (Cloudflare Worker
 * chỉ có static assets, gắn route /hanh-trinh/*). Dev: http://localhost:3000/hanh-trinh/
 */
export const APP_BASE = '/hanh-trinh/';

export default defineConfig({
  base: APP_BASE,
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
