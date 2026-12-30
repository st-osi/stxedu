import { defineConfig } from 'vitest/config';
import type { Plugin, ResolvedConfig } from 'vite';
import solid from 'vite-plugin-solid';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function listFiles(dir: string, rel = ''): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const r = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...listFiles(full, r));
    } else {
      out.push(r.split(path.sep).join('/'));
    }
  }
  return out;
}

function buildServiceWorker(version: string, precache: string[]): string {
  return `// stxmath offline service worker — generated at build time by vite.config.ts
const VERSION = ${JSON.stringify(version)};
const CACHE = "stxmath-" + VERSION;
const PRECACHE = ${JSON.stringify(precache, null, 2)};
const BASE = new URL("./", self.location.href).href;
const precacheUrls = PRECACHE.map((p) => new URL(p, BASE).href);
const SHELL = new URL("./index.html", BASE).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(precacheUrls))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("stxmath-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const fontHost = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!sameOrigin && !fontHost) return;

  // Page navigations: network first, fall back to the cached app shell offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(SHELL, copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(SHELL)
            .then((r) => r || caches.match(new URL("./", BASE).href))
            .then((r) => r || new Response("Offline", { status: 503 })),
        ),
    );
    return;
  }

  // Assets: cache first (hashed files are immutable). Cross-origin fonts use
  // stale-while-revalidate so offline loads after first visit use cached fonts.
  if (fontHost) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res && (res.ok || res.type === "opaque")) {
              const copy = res.clone();
              caches.open(CACHE).then((cache) => cache.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    }),
  );
});
`;
}

/** Generates dist/sw.js after the build, precaching every emitted file. */
function pwaServiceWorker(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'stxmath-pwa-sw',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    closeBundle() {
      const outDir = path.resolve(config.root, config.build.outDir);
      const files = listFiles(outDir).filter((f) => f !== 'sw.js');
      const precache = ['./', ...files.filter((f) => f !== 'index.html').map((f) => `./${f}`)];
      if (files.includes('index.html')) precache.push('./index.html');

      const hash = crypto.createHash('sha256');
      for (const f of [...files].sort()) {
        hash.update(f);
        hash.update(fs.readFileSync(path.join(outDir, f)));
      }
      const version = hash.digest('hex').slice(0, 12);

      fs.writeFileSync(path.join(outDir, 'sw.js'), buildServiceWorker(version, precache));
      config.logger.info(
        `PWA: wrote sw.js (cache stxmath-${version}, ${precache.length} precached URLs)`,
      );
    },
  };
}

export default defineConfig({
  plugins: [solid(), pwaServiceWorker()],
  base: './',
  server: {
    // Bind the exact address 'localhost' resolves to so port conflicts are reliably
    // detected on Windows (avoids IPv4/IPv6 wildcard mismatches) and fallback works.
    host: 'localhost',
    port: 5175,
    strictPort: false,
  },
  preview: {
    host: 'localhost',
    port: 4173,
    strictPort: false,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
