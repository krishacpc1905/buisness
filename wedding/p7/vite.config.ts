import { defineConfig } from 'vite';
import { pages } from './tools/site.ts';

export default defineConfig({
  appType: 'custom',
  plugins: [pages()],
  server: { port: 5179, strictPort: true, watch: { ignored: ['**/data/**', '**/dist/**', '**/.vercel/**'] } },
  build: { target: 'es2022', assetsInlineLimit: 0, rolldownOptions: { input: ['index.html', 'host.html'] } },
});
