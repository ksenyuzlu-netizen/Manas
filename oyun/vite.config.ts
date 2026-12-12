import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// Göreli yol: site hangi alt adreste olursa olsun dosyalar bulunur.
function surum(): string {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'yerel';
  }
}

export default defineConfig({
  base: './',
  define: {
    __SURUM__: JSON.stringify(surum()),
    __TARIH__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')),
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 800 }, // three.js tek başına ~540 kB
});
