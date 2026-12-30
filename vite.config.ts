import { defineConfig } from 'vitest/config';
import solid from 'vite-plugin-solid';

export default defineConfig({
  plugins: [solid()],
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
