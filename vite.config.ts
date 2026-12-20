import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 상대 경로(base: './')라서 GitHub Pages 같은 하위 경로(/저장소명/) 배포에서도
// 자산과 폴백 데이터(/data/fallback/*.json)가 그대로 동작합니다.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
