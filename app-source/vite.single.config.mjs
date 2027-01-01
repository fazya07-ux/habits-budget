// Builds ../index.html, the single inlined file GitHub Pages serves (and the APK loads).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'fs';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'no-pwa',
      resolveId: (id) => (id === 'virtual:pwa-register' ? '\0pwa' : null),
      load: (id) => (id === '\0pwa' ? 'export const registerSW = () => async () => {}' : null),
    },
    viteSingleFile(),
    {
      name: 'write-root',
      closeBundle() {
        const html = fs
          .readFileSync('dist-single/index.html', 'utf8')
          .replace(/href="\/(apple-touch-icon|icon)\.png"/g, 'href="./icon.png"');
        fs.writeFileSync('../index.html', html);
      },
    },
  ],
  build: { outDir: 'dist-single' },
});
