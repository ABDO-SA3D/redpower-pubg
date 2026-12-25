import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: process.env.GITHUB_PAGES_BASE_PATH || '/',
    plugins: [
      react(),
      tailwindcss(),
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
      // Eliminate render-blocking CSS on initial paint: index.html renders an inline-styled
      // Red Power entrance shell immediately while the main stylesheet preloads at high priority
      // and is activated synchronously by src/main.tsx before React mounts (zero FOUC, zero inline JS).
      {
        name: 'non-blocking-app-css',
        apply: 'build',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            return html.replace(
              /<link rel="stylesheet"([^>]*href="[^"]*assets\/[^"]+\.css"[^>]*)>/g,
              (_match, attrs: string) =>
                `<link id="rp-app-css" rel="preload" as="style" fetchpriority="high"${attrs}><noscript><link rel="stylesheet"${attrs}></noscript>`,
            );
          },
        },
      },
    ],
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (/[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/.test(id) || id.includes('jsx-runtime')) {
              return 'vendor-react';
            }
            if (/[\\/]node_modules[\\/](?:@?firebase[\\/]auth|@firebase[\\/]auth)/.test(id)) {
              return 'vendor-firebase-auth';
            }
            if (/[\\/]node_modules[\\/](?:@?firebase[\\/]firestore|@firebase[\\/]firestore)/.test(id)) {
              return 'vendor-firebase-firestore';
            }
            if (/[\\/]node_modules[\\/]@?firebase[\\/]/.test(id)) {
              return 'vendor-firebase-core';
            }
            if (/[\\/]node_modules[\\/]qrcode[\\/]/.test(id)) {
              return 'vendor-qrcode';
            }
            if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) {
              return 'vendor-icons';
            }
            if (/[\\/]node_modules[\\/](?:@mui|@emotion)[\\/]/.test(id)) {
              return 'vendor-mui';
            }
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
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
