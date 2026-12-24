import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The same address as in the import map of the pages.
  resolve: { alias: [{ find: /^three$/, replacement: new URL('./src/vendor/three/three.module.js', import.meta.url).pathname.replaceAll('%20', ' ') }] },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
  },
});
