import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  // GameEngineAPI sits inside this folder; its build files are locked while it runs, so don't watch them
  server: { watch: { ignored: ['**/GameEngineAPI/**'] } },
});
