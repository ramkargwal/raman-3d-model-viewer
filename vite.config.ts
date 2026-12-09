import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

function formatModelTitle(fileName: string): string {
  const base = fileName.replace(/\.(glb|gltf)$/i, '');
  return base
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) =>
      /^(dem|glb|gltf|3d|gis|qgis|asl)$/i.test(word)
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}

function syncAndBuildModelsManifest(rootDir: string) {
  const rootModelsDir = path.resolve(rootDir, 'models');
  const publicModelsDir = path.resolve(rootDir, 'public/models');
  fs.mkdirSync(rootModelsDir, {recursive: true});
  fs.mkdirSync(publicModelsDir, {recursive: true});

  // Sync any .glb / .gltf files placed in root /models into /public/models
  if (fs.existsSync(rootModelsDir)) {
    for (const entry of fs.readdirSync(rootModelsDir)) {
      if (/\.(glb|gltf)$/i.test(entry)) {
        const srcPath = path.join(rootModelsDir, entry);
        const destPath = path.join(publicModelsDir, entry);
        const srcStat = fs.statSync(srcPath);
        if (
          srcStat.isFile() &&
          (!fs.existsSync(destPath) ||
            fs.statSync(destPath).size !== srcStat.size ||
            fs.statSync(destPath).mtimeMs < srcStat.mtimeMs)
        ) {
          fs.copyFileSync(srcPath, destPath);
        }
      }
    }
  }

  // Also ensure any .glb / .gltf files in /public/models exist in root /models
  if (fs.existsSync(publicModelsDir)) {
    for (const entry of fs.readdirSync(publicModelsDir)) {
      if (/\.(glb|gltf)$/i.test(entry)) {
        const srcPath = path.join(publicModelsDir, entry);
        const destPath = path.join(rootModelsDir, entry);
        const srcStat = fs.statSync(srcPath);
        if (srcStat.isFile() && !fs.existsSync(destPath)) {
          fs.copyFileSync(srcPath, destPath);
        }
      }
    }
  }

  const fileMap = new Map<
    string,
    {fileName: string; name: string; url: string; sizeBytes: number}
  >();

  for (const dir of [rootModelsDir, publicModelsDir]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      if (!/\.(glb|gltf)$/i.test(entry)) continue;
      const fullPath = path.join(dir, entry);
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) continue;
      fileMap.set(entry, {
        fileName: entry,
        name: formatModelTitle(entry),
        url: `./models/${encodeURIComponent(entry)}`,
        sizeBytes: stat.size,
      });
    }
  }

  const models = Array.from(fileMap.values()).sort((a, b) =>
    a.fileName.localeCompare(b.fileName)
  );
  const manifest = {
    folder: 'models',
    models,
  };
  const json = JSON.stringify(manifest, null, 2);
  fs.writeFileSync(path.join(publicModelsDir, 'manifest.json'), json, 'utf8');
  fs.writeFileSync(path.join(rootModelsDir, 'manifest.json'), json, 'utf8');
  return manifest;
}

export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: [
          'favicon.ico',
          'favicon.svg',
          'icon.svg',
          'favicon-16x16.png',
          'favicon-32x32.png',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-192x192.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: '3D Model Viewer',
          short_name: '3D Viewer',
          description:
            'Real-time WebGL 3D model viewer for .glb and .gltf topographic models with elevation color bands, water level simulation, and Z-axis exaggeration.',
          theme_color: '#0f172a',
          background_color: '#090d16',
          display: 'standalone',
          orientation: 'any',
          start_url: './',
          scope: './',
          icons: [
            {
              src: './favicon-16x16.png',
              sizes: '16x16',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './favicon-32x32.png',
              sizes: '32x32',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './apple-touch-icon.png',
              sizes: '180x180',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: './icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      {
        name: 'repository-models-manifest',
        buildStart(): void {
          syncAndBuildModelsManifest(rootDir);
        },
        configureServer(server): void {
          server.middlewares.use((req, res, next) => {
            if (req.url && req.url.split('?')[0].endsWith('/models/manifest.json')) {
              const manifest = syncAndBuildModelsManifest(rootDir);
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.end(JSON.stringify(manifest, null, 2));
              return;
            }
            next();
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const manifest = syncAndBuildModelsManifest(rootDir);
          const distModelsDir = path.resolve(rootDir, 'dist/models');
          const publicModelsDir = path.resolve(rootDir, 'public/models');
          if (fs.existsSync(path.resolve(rootDir, 'dist'))) {
            fs.mkdirSync(distModelsDir, {recursive: true});
            if (fs.existsSync(publicModelsDir)) {
              fs.cpSync(publicModelsDir, distModelsDir, {
                recursive: true,
                force: true,
              });
            }
            fs.writeFileSync(
              path.join(distModelsDir, 'manifest.json'),
              JSON.stringify(manifest, null, 2),
              'utf8'
            );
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
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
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
