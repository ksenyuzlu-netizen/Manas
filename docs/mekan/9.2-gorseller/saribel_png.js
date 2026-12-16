// SVG -> PNG (Playwright). Kullanım: node saribel_png.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const svg = path.join(__dirname, 'saribel-kusbakisi.svg');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1330, height: 980 } });
  await p.goto('file://' + svg);
  await p.screenshot({ path: path.join(__dirname, 'saribel-kusbakisi.png') });
  await b.close();
})();
