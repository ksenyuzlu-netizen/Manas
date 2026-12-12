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

const SURUM = surum();

export default defineConfig({
  base: './',
  plugins: [
    {
      // Sürüm kontrolü için: oyun açılınca bu dosyayı önbelleksiz okur.
      name: 'surum-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'surum.json', source: JSON.stringify({ surum: SURUM }) });
      },
    },
  ],
  define: {
    __SURUM__: JSON.stringify(SURUM),
    __TARIH__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')),
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 800 }, // three.js tek başına ~540 kB
});
