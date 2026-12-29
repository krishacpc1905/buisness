import { defineConfig } from 'vite';
import { pages } from './tools/site.ts';

export default defineConfig({
  appType: 'custom',
  plugins: [pages()],
  server: { port: 5180, strictPort: true, watch: { ignored: ['**/data/**', '**/dist/**', '**/.vercel/**'] } },
  build: { target: 'es2022', assetsInlineLimit: 0, rolldownOptions: { input: process.env.DEMO === '1' ? ['index.html'] : ['index.html', 'host.html'] } },
});
