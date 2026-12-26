import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {PUBLIC_BASE_URL} from './src/config/site.config.ts';

const PUBLIC_BASE_URL_TOKEN = '__PUBLIC_BASE_URL__';
const SEO_PUBLIC_FILES = new Map<string, string>([
  ['/robots.txt', 'text/plain; charset=utf-8'],
  ['/sitemap.xml', 'application/xml; charset=utf-8'],
]);

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Keeps index.html, robots.txt, and sitemap.xml synchronized with
      // the single PUBLIC_BASE_URL value in src/config/site.config.ts.
      {
        name: 'inject-public-base-url',
        transformIndexHtml(html: string): string {
          return html.replaceAll(PUBLIC_BASE_URL_TOKEN, PUBLIC_BASE_URL);
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            const contentType = SEO_PUBLIC_FILES.get(urlPath);
            if (!contentType) {
              return next();
            }
            const filePath = path.resolve(import.meta.dirname, 'public', urlPath.slice(1));
            if (!fs.existsSync(filePath)) {
              return next();
            }
            const content = fs.readFileSync(filePath, 'utf8').replaceAll(PUBLIC_BASE_URL_TOKEN, PUBLIC_BASE_URL);
            res.statusCode = 200;
            res.setHeader('Content-Type', contentType);
            res.end(content);
          });
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          for (const relPath of SEO_PUBLIC_FILES.keys()) {
            const outPath = path.resolve(distDir, relPath.slice(1));
            if (fs.existsSync(outPath)) {
              const content = fs.readFileSync(outPath, 'utf8');
              if (content.includes(PUBLIC_BASE_URL_TOKEN)) {
                fs.writeFileSync(outPath, content.replaceAll(PUBLIC_BASE_URL_TOKEN, PUBLIC_BASE_URL), 'utf8');
              }
            }
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
