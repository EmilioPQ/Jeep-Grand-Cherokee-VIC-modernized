import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Keep the Jeep model inside the JS bundle so the encrypted page can
    // decrypt it with the rest of the screen, instead of fetching it raw.
    assetsInlineLimit: 3 * 1024 * 1024,
    chunkSizeWarningLimit: 3200,
  },
});
