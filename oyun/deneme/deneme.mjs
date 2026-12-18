// Kökcal deneme seti (Kart 01, Kural F.6): tek komutla oyundaki her sistemi dener.
// Kullanım: cd oyun && npm run deneme      (bir madde düşerse çıkış kodu 1)
// Yöntem: kendi geliştirme sunucusunu açar; Playwright, swiftshader, 874×402, dokunmatik taklit (tap / CDP dokunuş).
// Rastgelelik: Math.random sabit tohumla (mulberry32) değiştirilir, her temiz başlangıçta yeniden tohumlanır.
// Zaman (Kart 08): sayfanın saati sanaldır, kareleri deneme sürer (bkz. "sayfa yardımcıları"); sonuç makine hızından bağımsız.
// Yavaş makine denemesi: DENEME_YAVAS=4 npm run deneme (CPU kısma) ya da taskset -c 0 npm run deneme.
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OYUN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.DENEME_PORT ?? 5199);
const ADRES = `http://localhost:${PORT}/`;
const TOHUM = 20261215;
const BUTCE = { cagri: 1000, ucgen: 750_000 }; // Kural E.1
// Kart 11 eşikleri (savaş tasarımcısı): en hızlı tür kurt 360°/sn; duruştan koşuya ≥0,3 sn; titreme 'önce'den ≥%70 az
// (önce, tam set içinde: yağmacı 0,16/sn, kurt 0,25/sn → ≤%30'u); uyarı→vuruş Kart 11 öncesiyle aynı (yağmacı 0,600 sn,
// kurt en az 0,633 sn; ±1 kare).
const HAREKET = { donus: 360, cikis: 0.3, titreme: { 'yağmacı': 0.048, kurt: 0.075 }, uyari: { 'yağmacı': 0.6, kurt: 0.633 } };
const UYARI_SURE = 0.7; // dengeli zorluk (zorluk.ts)
const SAVUSTUR_PENCERE = 0.25; // dengeli zorluk (zorluk.ts): darbeden bu kadar önceye dek basış savuşturur
const DT = 1 / Number(process.env.DENEME_KARE ?? 30); // sanal kare süresi (oyun sn); Kart 09: DENEME_KARE=60 ile 1/60
const CIZ_ARALIK = Number(process.env.DENEME_CIZ ?? 30); // her N karede bir gerçekten çizilir (oyun mantığı her kare)
const basla = Date.now();
// Geliştirirken yalnız bazı maddeler: DENEME_SADECE=3,7 npm run deneme
const YAVAS = Number(process.env.DENEME_YAVAS ?? 1);
// Kart 23: harfli maddeler (ör. 77a) de seçilebilir; harfli maddeler parmak izine girmez (no > 2 sayısal değil).
const SADECE = process.env.DENEME_SADECE ? process.env.DENEME_SADECE.split(',').map((x) => (Number.isNaN(Number(x)) ? x : Number(x))) : null;
const sonuclar = []; // { no, ad, gecti, not }

function yaz(no, ad, gecti, not = '') {
  sonuclar.push({ no, ad, gecti, not });
  console.log(`${gecti ? '✅' : '❌'} ${no}. ${ad}${not ? ' · ' + not : ''}`);
}
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- 1. Derleme
function derleme() {
  try {
    // Kart 22: CI derlemeyi (npm run build = tsc + vite) önceden yapar ve DENEME_DERLENDI=1 verir; çift derleme olmaz.
    // Dist üzerindeki "window.oyun yok" kontrolü her durumda koşar.
    if (process.env.DENEME_DERLENDI !== '1') {
      execSync('npx tsc --noEmit', { cwd: OYUN, stdio: 'pipe' });
      execSync('npx vite build', { cwd: OYUN, stdio: 'pipe' });
    }
    const klasor = path.join(OYUN, 'dist', 'assets');
    let say = 0;
    for (const f of readdirSync(klasor)) if (f.endsWith('.js')) say += (readFileSync(path.join(klasor, f), 'utf8').match(/window\.oyun/g) ?? []).length;
    yaz(1, 'Derleme (tsc + vite build, üretimde window.oyun yok)', say === 0, say ? `üretim derlemesinde ${say} kez window.oyun var` : '');
  } catch (e) {
    yaz(1, 'Derleme (tsc + vite build, üretimde window.oyun yok)', false, `derleme hatası: ${String(e.stdout ?? e).split('\n').find((l) => l.trim()) ?? e}`);
  }
}

// ---------------------------------------------------------------- sunucu
async function sunucuAc() {
  const s = spawn(process.execPath, [path.join(OYUN, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'], { cwd: OYUN, stdio: 'pipe', detached: true });
  await new Promise((tamam, red) => {
    const zaman = setTimeout(() => red(new Error('geliştirme sunucusu 30 sn içinde açılmadı')), 30000);
    s.stdout.on('data', (d) => { if (String(d).includes(String(PORT))) { clearTimeout(zaman); tamam(); } });
    s.on('exit', (k) => red(new Error(`geliştirme sunucusu kapandı (${k})`)));
  });
  return s;
}
function sunucuKapat(s) { try { process.kill(-s.pid, 'SIGTERM'); } catch { /* zaten kapalı */ } }

// ---------------------------------------------------------------- sayfa yardımcıları
// Kart 08: SANAL SAAT. Sayfada performance.now, requestAnimationFrame ve olay damgası (event.timeStamp) denemenin
// elindedir: her kare tam DT oyun saniyesi ilerler ve kareleri deneme kendisi sürer (__adim). Dokunuşlar kareler
// arasında gönderilir, oyuna ulaştığı (pointerdown/up sayacı) görülmeden sonraki kare çalışmaz. Böylece makine ne kadar
// yavaş olursa olsun oyunun gördüğü zaman ve girdi sırası aynıdır; yavaşlık yalnız duvar saatini uzatır.
let p, cdp;
const hatalar = [];
const ev = (f, a) => p.evaluate(f, a);
const PARCA = 15; // bir evaluate'te en çok bu kadar kare (arada sayfanın kendi işleri, yükleme sözleri çalışsın)
/** Koşul gerçekleşene dek kare kare ilerler (en çok oyunSn oyun saniyesi). Koşul ilk karede de denenir. */
async function bekle(kosul, arg, oyunSn) {
  let kalan = Math.ceil(oyunSn / DT - 1e-9);
  for (;;) {
    const r = await ev(({ k, a, m }) => {
      const f = new Function('o', 'd', 'a', `return (${k})`);
      for (let i = 0; ; i++) {
        if (f(window.oyun, window.__d, a)) return -1;
        if (i >= m) return i;
        window.__adim(1);
      }
    }, { k: kosul, a: arg, m: Math.min(kalan, PARCA) });
    if (r === -1) return true;
    if (kalan <= 0) return false;
    kalan -= r;
  }
}
/** Yalnız bekler: oyunSn oyun saniyesi kadar kare. */
async function sn(oyunSn) {
  let kalan = Math.round(oyunSn / DT);
  while (kalan > 0) { const m = Math.min(kalan, PARCA); await ev((m) => window.__adim(m), m); kalan -= m; }
}
/** Gönderilen dokunuş olayları sayfaya ulaşana dek (oyun karesi ilerlemeden) bekler. */
async function girdiBekle(hedef) {
  await p.waitForFunction((h) => window.__girdi >= h, hedef, { polling: 5, timeout: 10000 });
}
/** Dokunuş (CDP dokunmatik olayı): basış ve bırakış aynı oyun anında (kısa dokunuş). */
const kutular = new Map();
async function kutu(secici) {
  let k = kutular.get(secici);
  if (!k) { k = await p.locator(secici).boundingBox(); if (secici.startsWith('.tus-')) kutular.set(secici, k); }
  return { x: k.x + k.width / 2, y: k.y + k.height / 2 };
}
async function dokun(secici) {
  const { x, y } = await kutu(secici);
  const g = await ev(() => window.__girdi);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 3 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await girdiBekle(g + 2);
}
/** Basılı tut (CDP dokunuşu) oyunSn oyun saniyesi: ağır vuruş, Güç. */
async function basiliTut(secici, oyunSn) {
  const { x, y } = await kutu(secici);
  const g = await ev(() => window.__girdi);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 7 }] });
  await girdiBekle(g + 1);
  await sn(oyunSn);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await girdiBekle(g + 2);
}
/** Gösterge panelindeki bir düğme (main.ts panel eylemleri). Tıklama olayı dokunuştan sonra gelir: sayacı beklenir. */
async function tikla(secici, yazi) {
  const t = await ev(() => window.__tik);
  await (yazi ? p.locator(secici, { hasText: yazi }).first() : p.locator(secici)).tap();
  await p.waitForFunction((h) => window.__tik > h, t, { polling: 5, timeout: 10000 });
}
async function panel(yazi) {
  if (await ev(() => document.getElementById('panel').hidden)) await tikla('#bilgi');
  await tikla('#panel [data-sekme="sahne"]', 'Sahne'); // Kart 23: deneme düğmeleri Sahne sekmesinde
  await tikla('#panel button', yazi);
  await tikla('#bilgi');
}
/** Temiz başlangıç: Yeni oyundaki gibi, düşmanlar başta; saldıran kukla kapalı, can korunur; rastgelelik yeniden tohumlanır. */
async function temiz(kukla = false) {
  await ev(({ k, t }) => { window.__tohumla(t); const o = window.oyun; o.yenidenBasla(); o.savunma.acik = k; o.savas.hedef = null; window.__d.koru = true; }, { k: kukla, t: TOHUM });
  await sn(0.3);
}
const konum = (x, z, yon = 0) => ev(({ x, z, yon }) => window.oyun.konumKoy({ x, z, yon }), { x, z, yon });

// ---------------------------------------------------------------- izleyici (her kare)
function izleyiciKur() {
  return ev(() => {
    const o = window.oyun;
    const d = (window.__d = { saat: 0, koru: true, enCokSaldiran: 0, enCokHak: 0, enCokCagri: 0, enCokUcgen: 0, adimlar: [], turler: [], yuvarlandi: false, yagmaciSavurdu: false, kutEnCok: 0, sonAn: performance.now() });
    // Kart 18: bölümün ek kurt sürüleri de sayılır (deneme alanında boş: önceki maddeler aynı).
    const ek = () => (o.ekSuruler ?? []).flatMap((s) => s.kurtlar);
    const yakinlar = () => [...o.yagmacilar, ...o.suru.kurtlar, ...ek(), ...o.kalkanlilar, ...o.uzakcilar];
    const hepsi = () => [...o.yagmacilar, ...o.suru.kurtlar, ...ek(), ...o.kalkanlilar, ...o.uzakcilar, ...o.gozculer];
    const THREE_ = { v: null };
    const f = () => {
      const simdi = performance.now();
      d.saat += Math.min((simdi - d.sonAn) / 1000, 0.1); // oyunun dt'si gibi (main.ts)
      d.sonAn = simdi;
      if (d.koru && o.savunma.can < 60) o.savunma.yenile();
      // E.3: saldıran = uyarısı ya da darbesi süren yakın dövüşçü, gerenen okçu, nişan alan tüfekçi.
      const saldiran = yakinlar().filter((y) => ['uyari', 'savur', 'atil', 'saldir', 'ger', 'nisan'].includes(y.durum)).length;
      d.enCokSaldiran = Math.max(d.enCokSaldiran, saldiran);
      // E.3: ekranda en çok 6 düşman (canlı, kameranın görüş alanında, 40 m içinde).
      const k = o.kamera;
      if (!THREE_.v) THREE_.v = k.position.clone(); // Vector3 (three.js sayfada modül içinde)
      const ekranda = hepsi().filter((y) => {
        if (!y.canli || y.konum.distanceTo(o.govde.position) > 40) return false;
        const v = THREE_.v.copy(y.konum).setY(y.konum.y + 1).project(k);
        return v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
      }).length;
      d.enCokEkranda = Math.max(d.enCokEkranda ?? 0, ekranda);
      d.enCokHak = Math.max(d.enCokHak, o.hak.sahipler.size);
      if (o.yagmacilar.some((y) => y.durum === 'savur')) d.yagmaciSavurdu = true;
      const s = o.savas.saldiriDurumu;
      const iz = s ? `${s.tur}${s.adim}` : null;
      if (iz !== d.sonIz) { if (s) { d.adimlar.push(s.adim); d.turler.push(s.tur); } d.sonIz = iz; }
      if (o.yuvarlaniyor && o.kacinSure > 0) d.yuvarlandi = true;
      const r = window.cizer.info.render;
      d.enCokCagri = Math.max(d.enCokCagri, r.calls);
      d.enCokUcgen = Math.max(d.enCokUcgen, r.triangles);
      d.kutEnCok = Math.max(d.kutEnCok, o.savas.kut);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}

/** Beyaz uyarıyı savuştur: darbeden bir kare önce dokun. durumIfadesi: {durum,t,kirmizi,sure} döndüren ifade. */
async function savusturDene(ifade, deneme, oyunSn) {
  for (let i = 0; i < deneme; i++) {
    // Darbeden ~0,1 oyun sn önce dokun (savuşturma penceresi 0,25 sn).
    const geldi = await bekle(`(() => { const s = ${ifade}; return s.durum === 'uyari' && !s.kirmizi && s.sure - s.t <= 0.1; })()`, null, oyunSn);
    if (!geldi) { if (process.env.DENEME_AYRINTI) console.log('  savuşturma: uyarı gelmedi'); return false; }
    await dokun('.tus-savustur');
    await sn(0.4);
    if (process.env.DENEME_AYRINTI) console.log('  savuşturma:', await ev(() => window.oyun.savunma.son));
    if (await ev(() => window.oyun.savunma.sayac['savuşturdun'] > window.__d.savBas)) return true;
  }
  return false;
}

// ---------------------------------------------------------------- 2. Açılış
async function acilis() {
  const t0 = Date.now();
  await p.goto(ADRES);
  // Yükleme gerçek saatle sürer; bu arada kareler elle ilerletilir (sanal saat).
  let hazir = false;
  while (!hazir && Date.now() - t0 < 120000) {
    hazir = await ev(() => { if (window.__adim) window.__adim(1); return window.oyun?.model?.hazir === true; }).catch(() => false);
    if (!hazir) await uyu(20);
  }
  const bilgi = hazir ? await ev(() => ({ klip: window.oyun.model.eylem.size, adlar: [...window.oyun.model.eylem.keys()] })) : { klip: 0 };
  await izleyiciKur().catch(() => {});
  await ev((dt) => { window.__d.kare = dt; }, DT).catch(() => {});
  if (hazir) await sn(1.5);
  const ok = hazir && bilgi.klip === 15 && hatalar.length === 0;
  yaz(2, 'Açılış (hatasız yükleme, Manas modeli ve 15 klip)', ok,
    !hazir ? 'Manas modeli 120 sn içinde yüklenmedi' : bilgi.klip !== 15 ? `klip sayısı ${bilgi.klip}/15` : hatalar.length ? `konsol hatası: ${hatalar[0]}` : `${((Date.now() - t0) / 1000).toFixed(1)} sn`);
  return hazir;
}

// ---------------------------------------------------------------- 3. Manas
async function manas() {
  const notlar = [];
  // a) Hafif zincir: kukla 1'in (0, 7) önünde üç dokunuş; 1-2-3 sırayla. Sanal saatle tek deneme yeter (Kart 08).
  let z, zincirOk = false;
  {
    await temiz();
    await konum(0, 5.6, 0);
    await ev(() => { const d = window.__d; d.adimlar = []; d.turler = []; window.__isabet0 = window.oyun.savas.isabet; });
    for (let i = 1; i <= 3; i++) {
      await dokun('.tus-vurus');
      // Sonraki dokunuş iptal anından hemen önce (zincir penceresi).
      await bekle(`(() => { const s = o.savas.saldiri; return s && s.tur === 'hafif' && s.adim === ${i} && s.t >= s.z.vurus && s.t + (d.kare ?? 0.1) >= s.z.iptal; })()`, null, 3);
    }
    await sn(1.2);
    z = await ev(() => ({ adim: window.__d.adimlar.join('-'), isabet: window.oyun.savas.isabet - window.__isabet0 }));
    zincirOk = z.adim === '1-2-3' && z.isabet >= 3;
  }
  if (!zincirOk) notlar.push(`zincir ${z.adim || 'yok'}, isabet ${z.isabet}`);

  // b) Bir düşmana hasar: yağmacı 1 (-11, 2) önünde hafif vuruş.
  await temiz();
  await konum(-9.4, 2, -Math.PI / 2);
  await ev(() => { const o = window.oyun; o.savas.hedef = o.yagmacilar[0]; window.__can0 = o.yagmacilar[0].can; });
  await dokun('.tus-vurus');
  await sn(1.2);
  const hasar = await ev(() => window.__can0 - window.oyun.yagmacilar[0].can);
  if (!(hasar > 0)) notlar.push('yağmacıya hasar yok');

  // c) Ağır vuruş: Vuruş'a 450 ms basılı tut.
  await temiz();
  await konum(0, 5.6, 0);
  await ev(() => { window.__d.turler = []; });
  await basiliTut('.tus-vurus', 0.45);
  await sn(1.5);
  const agir = await ev(() => window.__d.turler.includes('agir'));
  if (!agir) notlar.push('ağır vuruş başlamadı');

  // d) Yuvarlanma: Kaçın'a çift dokunuş, aralarında 0,1 oyun sn (çift dokunma aralığı 0,3 sn).
  await ev(() => { window.__d.yuvarlandi = false; });
  await dokun('.tus-kacin');
  await sn(0.1);
  await dokun('.tus-kacin');
  await sn(0.8);
  const yuv = await ev(() => window.__d.yuvarlandi);
  if (!yuv) notlar.push('yuvarlanma olmadı');

  // e) Savuşturma: saldıran kuklanın (-5, 6.5) beyaz uyarısına.
  // Oyuncu kuklanın evinin (-5, 6.5) doğusunda: yağmacılar (x ≈ -11) fark etme menzili (10 m) dışında kalır.
  await temiz(true);
  // Deneme kısayolu: yakındaki yağmacı ve kurtlar kendi vurul() yoluyla düşürülür; kuklanın saldırısına karışmasınlar.
  await ev(() => { const o = window.oyun; for (const y of o.yagmacilar.slice(0, 3)) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); for (const k of o.suru.kurtlar) k.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await konum(-1.6, 7.6, -Math.PI / 2);
  await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; });
  const sav = await savusturDene(`{ durum: o.savunma.durum, t: o.savunma.t, kirmizi: o.savunma.kirmizi, sure: ${UYARI_SURE} }`, 8, 40);
  if (!sav) notlar.push(`kuklanın beyaz saldırısı savuşturulamadı (8 deneme; son: ${await ev(() => window.oyun.savunma.son)})`);
  await ev(() => { window.oyun.savunma.acik = false; });

  yaz(3, 'Manas (hafif zincir 1-2-3 + hasar, ağır, yuvarlanma, savuşturma)', zincirOk && hasar > 0 && agir && yuv && sav, notlar.join(' · '));
}

// ---------------------------------------------------------------- 4. Yağmacı grubu
async function yagmacilar() {
  // a) Üç yağmacı; b) karışık sahne: yağmacı + kalkanlı + okçu/tüfekçi birlikte (-4, -9). Her biri 20 oyun sn.
  const sahne = async (x, z, yon) => {
    await temiz();
    await konum(x, z, yon);
    await ev(() => { const d = window.__d; d.enCokSaldiran = 0; d.enCokHak = 0; d.enCokEkranda = 0; d.yagmaciSavurdu = false; d.canDustu = 0; d.canOnce = window.oyun.savunma.can;
      const f = () => { const c = window.oyun.savunma.can; if (c < d.canOnce) d.canDustu++; d.canOnce = c; if (d.canIzle) requestAnimationFrame(f); }; d.canIzle = true; requestAnimationFrame(f); });
    await sn(20);
    return ev(() => { const d = window.__d; d.canIzle = false; return { s: d.enCokSaldiran, h: d.enCokHak, e: d.enCokEkranda, sav: d.yagmaciSavurdu, can: d.canDustu }; });
  };
  const a = await sahne(-8.5, 2, -Math.PI / 2);
  const b = await sahne(-4, -9, -Math.PI / 2);
  const en = await ev(() => window.oyun.hak.enCok);
  // Ekrandaki düşman sayısı (E.3: en çok 6) yalnız raporlanır, maddeyi düşürmez: kart "en çok 2 saldıran" istiyor;
  // 6 sınırının ölçüm tanımı (görüş alanı, uzaklık, gözcüler dahil mi) ana sayfanın kararı.
  const ok = a.s <= 2 && b.s <= 2 && a.h <= 2 && b.h <= 2 && a.sav && a.can > 0;
  const ekran = Math.max(a.e, b.e) > 6 ? ` · ⚠ ekranda en çok ${Math.max(a.e, b.e)} düşman (E.3 sınırı 6; bilgi, düşürmez)` : ` · ekranda en çok ${Math.max(a.e, b.e)}`;
  yaz(4, 'Düşman grubu (E.3: aynı anda en çok 2 saldıran; yağmacı saldırıp can düşürür)', ok,
    `yağmacılar: saldıran ${a.s}, hak ${a.h}/${en}, can ${a.can} kez düştü${a.sav ? '' : ', yağmacı saldırmadı'} · karışık: saldıran ${b.s}, hak ${b.h}${ekran}`);
}

// ---------------------------------------------------------------- 5. Okçu ve tüfekçi
async function uzakcilar() {
  await temiz();
  // Önlerindeki yağmacıyı uzak tut: oyuncu okçularla göz göze, yağmacının yanında değil.
  await konum(-3, -12, -Math.PI / 2);
  await ev(() => { window.__atis0 = window.oyun.uzakcilar.map((u) => u.atis); });
  const ok = await bekle('o.uzakcilar.every((u, i) => u.atis > window.__atis0[i])', null, 30);
  const r = await ev(() => window.oyun.uzakcilar.map((u, i) => `${u.ad} ${u.atis - window.__atis0[i]}`).join(', '));
  yaz(5, 'Okçu ve tüfekçi (30 oyun sn içinde ateş, Karar #84)', ok, r);
}

// ---------------------------------------------------------------- 6. Kurt, gözcü, kalkanlı
async function digerleri() {
  const notlar = [];
  // Kurtlar (0, ~20)
  await temiz();
  const kurtVar = await ev(() => window.oyun.suru.kurtlar.length);
  await konum(0, 12, 0);
  const u0 = await ev(() => Math.min(...window.oyun.suru.kurtlar.map((k) => k.konum.distanceTo(window.oyun.govde.position))));
  const kurt = await bekle(`o.suru.kurtlar.some((k) => k.durum !== 'bos') && Math.min(...o.suru.kurtlar.map((k) => k.konum.distanceTo(o.govde.position))) < ${u0} - 2`, null, 10);
  if (!kurtVar || !kurt) notlar.push(`kurt (${kurtVar}) yönelmedi`);

  // Gözcü: uzun otta (9..15, -6..2) duran oyuncuyu görmez; açıkta görür.
  await temiz();
  const gozcuVar = await ev(() => window.oyun.gozculer.length);
  await konum(13.5, -3, Math.PI / 2);
  await sn(1);
  const gizli = await ev(() => window.oyun.gizlenme);
  await ev(() => { window.__gozcuGordu = false; const d = window.__d; const f = () => { if (window.oyun.gozculer.some((g) => g.durum !== 'devriye')) window.__gozcuGordu = true; if (d.gizliIzle) requestAnimationFrame(f); }; d.gizliIzle = true; requestAnimationFrame(f); });
  await sn(8);
  const ottaGordu = await ev(() => { window.__d.gizliIzle = false; return window.__gozcuGordu; });
  await konum(16.5, -3, Math.PI / 2);
  const acikta = await bekle(`o.gozculer.some((g) => g.durum !== 'devriye' && g.durum !== 'olu')`, null, 10);
  if (!gozcuVar || gizli !== 'comel' || ottaGordu || !acikta) notlar.push(`gözcü: otta ${gizli}, otta gördü ${ottaGordu}, açıkta fark etti ${acikta}`);

  // Kalkanlı (3, -9)
  await temiz();
  const kVar = await ev(() => window.oyun.kalkanlilar.length);
  await konum(3, -2, Math.PI);
  const ku0 = await ev(() => window.oyun.kalkanlilar[0].konum.distanceTo(window.oyun.govde.position));
  const kalkan = await bekle(`o.kalkanlilar[0].durum !== 'bos' && o.kalkanlilar[0].konum.distanceTo(o.govde.position) < ${ku0} - 1.5`, null, 10);
  if (!kVar || !kalkan) notlar.push('kalkanlı yönelmedi');
  yaz(6, 'Kurt, gözcü (uzun otta görmez), kalkanlı: oluşur, oyuncuya yönelir', notlar.length === 0, notlar.join(' · '));
}

// ---------------------------------------------------------------- 7. Patronlar
async function patronlar() {
  const notlar = [];
  // Malgun: panelden arenaya ve aşama 2'ye; süpürmeyi savuştur, açılan göze vur.
  await temiz();
  await panel('Malgun arenasına git');
  // Deneme kısayolu: korumalar (aşama 1) kendi vurul() yoluyla düşürülür; yoksa süpürme sırasında araya girerler.
  await ev(() => { for (const y of window.oyun.malgunKorumalari) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await panel('Malgun: aşama 2\'ye geç');
  const mEtkin = await bekle(`o.malgun.asama >= 2 && o.malgun.durum !== 'uyuyor' && o.malgun.durum !== 'gecis'`, null, 8);
  await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; window.__mcan = window.oyun.malgun.can; });
  let mHasar = false;
  if (mEtkin) {
    for (let i = 0; i < 4 && !mHasar; i++) {
      const sav = await savusturDene(`{ durum: o.malgun.durum, t: o.malgun.t, kirmizi: o.malgun.kirmizi, sure: ${UYARI_SURE} * (o.malgun.ikinciVurma ? 0.8 : 1.15) }`, 6, 40);
      if (!sav) break;
      if (await bekle(`o.malgun.durum === 'gozAcik'`, null, 1)) {
        await ev(() => { window.oyun.savas.hedef = window.oyun.malgun; window.oyun.savas.dokunarakSecildi = true; });
        for (let j = 0; j < 3; j++) { await dokun('.tus-vurus'); await sn(0.5); }
      }
      mHasar = await ev(() => window.oyun.malgun.can < window.__mcan);
      await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; });
    }
  }
  if (!mEtkin || !mHasar) notlar.push(`Malgun: etkin ${mEtkin}, hasar ${mHasar} (${await ev(() => window.oyun.malgun.durumSatiri() + ' / ' + window.oyun.savunma.son)})`);

  // Kocacaş: panelden arenaya, merkeze (25, 32) yaklaş; etkinleşir; yanına gidip vur.
  await temiz();
  await panel('Kocacaş arenasına git');
  await konum(25, 24, 0);
  const kEtkin = await bekle(`o.kocacas.durum !== 'bekliyor'`, null, 5);
  const kNisan = kEtkin && await bekle(`o.kocacas.durum === 'nisan'`, null, 20); // kendi saldırı uyarısı (nişan + duman)
  await ev(() => { window.__kcan = window.oyun.kocacas.can; });
  let kHasar = false;
  for (let i = 0; i < 6 && !kHasar; i++) {
    await ev(() => { const o = window.oyun; const k = o.kocacas.konum; const p = o.govde.position; const a = Math.atan2(p.x - k.x, p.z - k.z); o.konumKoy({ x: k.x + Math.sin(a) * 1.4, z: k.z + Math.cos(a) * 1.4, yon: a + Math.PI }); o.savas.hedef = o.kocacas; o.savas.dokunarakSecildi = true; });
    await dokun('.tus-vurus');
    await sn(0.8);
    kHasar = await ev(() => window.oyun.kocacas.can < window.__kcan);
  }
  if (!kEtkin || !kNisan || !kHasar) notlar.push(`Kocacaş: etkin ${kEtkin}, nişan uyarısı ${kNisan}, hasar ${kHasar} (${await ev(() => window.oyun.kocacas.durumSatiri() + ' / ' + window.oyun.savas.durumSatiri(window.oyun.govde.position))})`);

  // Albarstı: panelden geçide, merkeze (-5, 58) yaklaş; Güç (Akşumkar) ile görünür; vur.
  await temiz();
  await panel('Albarstı geçidine git');
  await konum(-5, 50, 0);
  const aEtkin = await bekle(`o.albarsti.durum !== 'bekliyor'`, null, 5);
  const aUyari = aEtkin && await bekle(`o.albarsti.durum === 'uyari'`, null, 20); // kendi saldırı uyarısı
  // Güç olmadan vurulamaz: görünmezken yanına gidip vur, can değişmemeli.
  await bekle(`o.albarsti.gorunmez && o.albarsti.durum !== 'uyari'`, null, 6);
  await ev(() => { window.__acan = window.oyun.albarsti.can; const o = window.oyun; const k = o.albarsti.konum; o.konumKoy({ x: k.x, z: k.z - 1.3, yon: 0 }); });
  await dokun('.tus-vurus');
  await sn(0.8);
  const gucsuzVurulmadi = await ev(() => window.oyun.albarsti.can === window.__acan);
  await konum(-5, 50, 0);
  await sn(1);
  await ev(() => { window.__acan = window.oyun.albarsti.can; });
  let aHasar = false;
  for (let i = 0; i < 3 && !aHasar && aEtkin; i++) {
    await bekle(`o.albarsti.durum === 'gizli' || o.albarsti.durum === 'sokul'`, null, 6);
    await basiliTut('.tus-guc', 0.15);
    const gorundu = await bekle(`!o.albarsti.gorunmez`, null, 1);
    if (!gorundu) { await sn(1); continue; }
    await ev(() => { const o = window.oyun; const k = o.albarsti.konum; const p = o.govde.position; const a = Math.atan2(p.x - k.x, p.z - k.z); o.konumKoy({ x: k.x + Math.sin(a) * 1.3, z: k.z + Math.cos(a) * 1.3, yon: a + Math.PI }); o.savas.hedef = o.albarsti; o.savas.dokunarakSecildi = true; });
    for (let j = 0; j < 2; j++) { await dokun('.tus-vurus'); await sn(0.5); }
    aHasar = await ev(() => window.oyun.albarsti.can < window.__acan);
    if (!aHasar) await sn(6); // Akşumkar dinlenmesi
  }
  if (!aEtkin || !aUyari || !gucsuzVurulmadi || !aHasar) notlar.push(`Albarstı: etkin ${aEtkin}, uyarı ${aUyari}, Güçsüz vurulmadı ${gucsuzVurulmadi}, Güçle hasar ${aHasar}`);
  const patronOk = notlar.length === 0;
  if (patronOk) notlar.push('kısayollar: Malgun korumaları vurul() ile düşer, aşama 2 panelden; Kocacaş/Albarstı yanına ışınlanılır');
  yaz(7, 'Patronlar (Malgun savuştur→göz; Kocacaş nişan uyarısı; Albarstı uyarı + yalnız Güçle vurulur; üçü hasar alır)', patronOk, notlar.join(' · '));
}

// ---------------------------------------------------------------- 8. Almambet
async function almambet() {
  await temiz();
  await konum(-8.5, 2, -Math.PI / 2);
  const tuttu = await bekle(`o.yagmacilar.some((y) => y.oyalayan === o.almambet.konum)`, null, 15);
  let surdu = false;
  if (tuttu) { await sn(2); surdu = await ev(() => window.oyun.yagmacilar.some((y) => y.oyalayan === window.oyun.almambet.konum)); }
  const ad = await ev(() => window.oyun.yagmacilar.find((y) => y.oyalayan === window.oyun.almambet.konum)?.ad ?? '—');
  yaz(8, 'Almambet (oluşur, bir yağmacıyı oyalar)', tuttu && surdu, `oyalanan: ${ad}`);
}

// ---------------------------------------------------------------- 9. Kut
async function kut() {
  // Vuruşla dolar: bu madde kendi vuruşunu yapar (Kart 08: tek başına çalışınca da doğru sonuç). Kukla 1'in (0, 7) önü.
  await temiz();
  await ev(() => { window.oyun.savas.kut = 0; });
  await konum(0, 5.6, 0);
  await dokun('.tus-vurus');
  await sn(1);
  const kutVurus = await ev(() => window.oyun.savas.kut);
  const doldu = kutVurus > 0;
  await temiz();
  await panel('Kut\'u doldur');
  const tam = await ev(() => window.oyun.savas.kut >= window.oyun.savas.kutEn);
  await dokun('#hud .kut');
  const cagrildi = await bekle('o.cilten.aktif', null, 2);
  yaz(9, 'Kut (vuruşla dolar, Kırk Çilten çağrılır)', doldu && tam && cagrildi, `bir vuruşla %${Math.round(kutVurus)} · dövüşte en çok %${Math.round(await ev(() => window.__d.kutEnCok))} · panelle dolu ${tam} · çağrıldı ${cagrildi}`);
  await sn(1);
}

// ---------------------------------------------------------------- 10. Bütçe
async function butce() {
  // Her bölgede birer kare ölç (izleyici en yüksekleri tutar); patron arenaları dahil.
  await temiz();
  await ev(() => { window.__ciz = true; }); // bütçe ölçülürken her kare çizilir
  for (const [x, z] of [[0, 3], [-30, 20], [25, 22], [-5, 50], [12, -2]]) { await konum(x, z, 0); await sn(0.3); }
  await ev(() => { window.__ciz = false; });
  const r = await ev(() => ({ c: window.__d.enCokCagri, t: window.__d.enCokUcgen }));
  yaz(10, `Bütçe (çizim ≤ ${BUTCE.cagri}, üçgen ≤ ${BUTCE.ucgen.toLocaleString('tr-TR')}, E.1)`, r.c <= BUTCE.cagri && r.t <= BUTCE.ucgen,
    `en çok ${r.c} çağrı, ${r.t.toLocaleString('tr-TR')} üçgen`);
}

// ---------------------------------------------------------------- 11. Duvar çarpışması (Kart 05, U2a)
async function duvarCarpismasi() {
  // Uzun duvar (6, -2): x 5,7..6,3, z -6..2. Oyuncu duvarın doğusunda; kalkanlı ve bir yağmacı batısında,
  // 4 oyun sn boyunca her kare duvara doğru itilir (itme 6 m/sn) ve oyuncuya yürümek ister. İçine girmemeli, geçmemeli.
  const notlar = [];
  for (const [ad, liste, r] of [['kalkanlı', 'kalkanlilar', 0.4], ['yağmacı', 'yagmacilar', 0.3]]) {
    await temiz();
    await konum(8.5, -2, -Math.PI / 2);
    await ev(({ liste }) => {
      const o = window.oyun; const d = window.__d; const y = o[liste][0];
      y.tasi(4.6, -2); y.durumaGec('farkEtti');
      d.duvarIc = 0; d.duvarGecti = false; d.duvarIzle = true;
      const f = () => {
        if (!d.duvarIzle) return;
        y.itme.set(6, 0, 0);
        const k = y.konum;
        const yx = Math.min(Math.max(k.x, 5.7), 6.3), yz = Math.min(Math.max(k.z, -6), 2);
        d.duvarIc = Math.max(d.duvarIc, d.duvarR - Math.hypot(k.x - yx, k.z - yz));
        if (k.x > 6.3) d.duvarGecti = true;
        requestAnimationFrame(f);
      };
      d.duvarR = liste === 'kalkanlilar' ? 0.4 : 0.3;
      requestAnimationFrame(f);
    }, { liste });
    await sn(4);
    const s = await ev(() => { const d = window.__d; d.duvarIzle = false; return { ic: d.duvarIc, gecti: d.duvarGecti }; });
    if (s.ic > 0.02 || s.gecti) notlar.push(`${ad}: duvara ${Math.max(0, s.ic).toFixed(2)} m girdi${s.gecti ? ', öbür yana geçti' : ''}`);
    else notlar.push(`${ad} dışarıda (r ${r})`);
  }
  yaz(11, 'Duvar çarpışması (Kart 05: kalkanlı ve yağmacı duvara itilince içine girmez)', !notlar.some((n) => n.includes('girdi')), notlar.join(' · '));
}

// ---------------------------------------------------------------- 12–14. Kişilik ve eşzamansız saldırı (Kart 07)
async function kisilik() {
  // 12) İki uyarının başlangıcı arasında en az 0,35 sn (SaldiriHakki.uyariIzin). Yağmacı sahnesi ve kurt sürüsü, 15'er oyun sn.
  // Ölçü: oyunun kendi uyarı günlüğü (performance.now) + izleyicinin her karede saydığı uyarı başlangıçları (sayılar tutmalı).
  const notlar = [];
  let enAz = Infinity, toplam = 0, tutarli = true;
  for (const [ad, x, z, yon] of [['yağmacı', -8.5, 2, -Math.PI / 2], ['kurt', 0, 12, 0]]) {
    await temiz();
    await konum(x, z, yon);
    await ev(() => {
      const o = window.oyun; const d = window.__d;
      d.uyIzle = true; d.uyBas = 0; d.uyOnce = new Map(); d.gunBas = performance.now() / 1000;
      const yakin = () => [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar];
      const f = () => {
        if (!d.uyIzle) return;
        for (const y of yakin()) {
          const u = ['uyari', 'ger', 'nisan'].includes(y.durum);
          if (u && !d.uyOnce.get(y)) d.uyBas++;
          d.uyOnce.set(y, u);
        }
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    await sn(15);
    const r = await ev(() => {
      const d = window.__d; d.uyIzle = false;
      const g = window.oyun.hak.gunluk.filter((e) => e.t >= d.gunBas);
      let az = Infinity;
      for (let i = 1; i < g.length; i++) az = Math.min(az, g[i].t - g[i - 1].t);
      return { n: g.length, az, sayilan: d.uyBas };
    });
    enAz = Math.min(enAz, r.az);
    toplam += r.n;
    if (Math.abs(r.n - r.sayilan) > 1) tutarli = false; // izlemenin başladığı karede süren uyarı payı: 1
    notlar.push(`${ad}: ${r.n} uyarı, en kısa ara ${Number.isFinite(r.az) ? r.az.toFixed(2) : '—'} sn (izleyici ${r.sayilan})`);
  }
  // Kişilik farkı: yağmacıların hızı ve kurtların çemberi birbirinden farklı (aynı sabit değil).
  const fark = await ev(() => {
    const o = window.oyun;
    const ayri = (l, f) => new Set(l.map((y) => f(y).toFixed(3))).size === l.length;
    return ayri(o.yagmacilar, (y) => y.kisilik.hiz) && ayri(o.suru.kurtlar, (k) => k.kisilik.cember);
  });
  yaz(12, 'Eşzamansız saldırı (Kart 07: iki uyarı başlangıcı arası ≥0,35 sn; her düşmanın kişiliği farklı)',
    toplam >= 4 && enAz >= 0.35 && tutarli && fark, notlar.join(' · ') + (fark ? ' · kişilikler farklı' : ' · ⚠ kişilikler aynı') + (tutarli ? '' : ' · ⚠ günlük ile izleyici tutmuyor'));

  // 13) Takılan düşman hakkı bırakır: uzun duvarın (x 5,7–6,3) batısında, oyuncu doğuda; düz yürüyen duvara dayanır,
  // 1,5 sn yaklaşamayınca hakkı bırakıp yana dolanmalı. Almambet'in oyalaması sayılmaz.
  const tnot = [];
  let takOk = true;
  for (const [ad, liste] of [['yağmacı', 'yagmacilar'], ['kalkanlı', 'kalkanlilar']]) {
    await temiz();
    await konum(9.5, -2, -Math.PI / 2);
    await ev(({ liste }) => {
      const o = window.oyun; const d = window.__d; const y = o[liste][0];
      // Öbür yakın dövüşçüler hakkı doldurmasın: yalnız denenen düşman kalır (temiz() hepsini geri getirir).
      for (const e of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]) if (e !== y) e.ol(); // ölü sayılır (kalkanlı kalkanla vuruşu tutabildiği için vurul yerine)
      o.savas.hedef = y; // Almambet Manas'ın hedefini oyalamaz: denenen düşman serbest kalır
      y.tasi(4.6, -2); y.bakis = Math.PI / 2; y.durumaGec('yaklas');
      d.tak = { izle: true, aldi: -1, birakti: -1, oyalandi: false };
      const f = () => {
        if (!d.tak.izle) return;
        const var_ = o.hak.sahipler.has(y);
        if (var_ && d.tak.aldi < 0) d.tak.aldi = d.saat;
        const dolaniyor = liste === 'yagmacilar' ? y.durum === 'dolas' : y.dolan > 0;
        if (d.tak.aldi >= 0 && d.tak.birakti < 0 && !var_ && dolaniyor) { d.tak.birakti = d.saat; d.tak.oyalandi = !!y.oyalayan; d.tak.uzak = y.konum.distanceTo(o.govde.position); }
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }, { liste });
    await sn(6);
    const t = await ev(() => { const d = window.__d; d.tak.izle = false; return d.tak; });
    const sure = t.birakti - t.aldi;
    const ok = t.aldi >= 0 && t.birakti >= 0 && !t.oyalandi && sure >= 1.3 && t.uzak > 3;
    if (!ok) takOk = false;
    tnot.push(t.aldi < 0 ? `${ad}: hak almadı` : t.birakti < 0 ? `${ad}: hakkı bırakmadı` : `${ad}: ${sure.toFixed(2)} sn sonra bıraktı, ${t.uzak.toFixed(1)} m uzakta${t.oyalandi ? ' (⚠ Almambet oyalıyordu)' : ''}`);
  }
  // Kaçan oyuncu (savaş tasarımcısı): oyuncu kurtla aynı hızda geri kaçarken uzaklık azalmaz ama kurt takılmış sayılmamalı.
  // Kurt seçildi: Almambet yalnız yağmacıları oyalar. Yol (0,3)'ten ±x yönünde 25 m açık (engel yok).
  await temiz();
  await konum(-4, 3, Math.PI / 2);
  await ev(() => {
    const o = window.oyun; const d = window.__d; const y = o.suru.kurtlar.find((k) => !k.onder);
    for (const e of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]) if (e !== y) e.ol();
    y.tasi(-10, 3); y.kirmizi = false; y.durumaGec('yaklas');
    const hiz = 6.5 * y.kisilik.hiz;
    d.kac = { izle: true, aldi: false, birakti: false, son: d.saat, uzak: 0 };
    const f = () => {
      if (!d.kac.izle) return;
      const dt = d.saat - d.kac.son; d.kac.son = d.saat;
      const g = o.govde.position; g.x += hiz * dt; // kurttan uzağa (+x), kurdun hızıyla
      const var_ = o.hak.sahipler.has(y);
      if (var_) d.kac.aldi = true;
      else if (d.kac.aldi && y.durum === 'dolas') d.kac.birakti = true;
      d.kac.uzak = y.konum.distanceTo(g);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await sn(2.5);
  const kac = await ev(() => { const d = window.__d; d.kac.izle = false; return d.kac; });
  if (!kac.aldi || kac.birakti) takOk = false;
  tnot.push(!kac.aldi ? 'kaçan oyuncu: kurt hak almadı' : kac.birakti ? 'kaçan oyuncu: ⚠ kurt hakkı boşuna bıraktı' : `kaçan oyuncu: kurt hakkı tuttu (${kac.uzak.toFixed(1)} m)`);
  yaz(13, 'Takılan düşman hakkı bırakır (Kart 07: duvara dayanan hak sahibi ~1,5 sn sonra bırakır, yana dolanır; kaçan oyuncuda bırakmaz)', takOk, tnot.join(' · '));

  // 14) Almambet duvara girmez: duvarın batısına konur, Manas doğuda; 4 oyun sn izlenir (madde 11 ile aynı ölçü;
  // ucundan dolanıp doğuya varması doğru davranış, yalnız içinden geçmesi düşürür).
  await temiz();
  await konum(8.5, -2, -Math.PI / 2);
  await sn(0.3);
  await ev(() => {
    const o = window.oyun; const d = window.__d; const a = o.almambet;
    a.konum.set(4.6, 0, -4.4);
    d.alm = { izle: true, ic: -1, gecti: false, oncekiX: a.konum.x };
    const f = () => {
      if (!d.alm.izle) return;
      const k = a.konum;
      const yx = Math.min(Math.max(k.x, 5.7), 6.3), yz = Math.min(Math.max(k.z, -6), 2);
      d.alm.ic = Math.max(d.alm.ic, 0.3 - Math.hypot(k.x - yx, k.z - yz));
      // İçinden geçiş: duvarın orta çizgisi (x 6) duvar boyunca (z -6..2) aşıldıysa. Ucundan dolanmak geçiş sayılmaz.
      if (d.alm.oncekiX < 6 && k.x >= 6 && k.z > -6 && k.z < 2) d.alm.gecti = true;
      d.alm.oncekiX = k.x;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await sn(4);
  const a = await ev(() => { const d = window.__d; d.alm.izle = false; return d.alm; });
  yaz(14, 'Almambet duvara girmez (Kart 07: duvar ve kayalarla çarpışır)', a.ic <= 0.02 && !a.gecti,
    a.ic > 0.02 || a.gecti ? `duvara ${Math.max(0, a.ic).toFixed(2)} m girdi${a.gecti ? ', öbür yana geçti' : ''}` : 'dışarıda (r 0.3)');
}

// ---------------------------------------------------------------- 15–19. Kart 08: savaş tasarımcısının eksik maddeleri
/** Yakındaki yağmacı ve kurtları düşürür (deneme kısayolu): kuklanın saldırısına karışmasınlar (madde 3e ile aynı). */
async function kuklaSahnesi() {
  await temiz(true);
  await ev(() => { const o = window.oyun; for (const y of o.yagmacilar.slice(0, 3)) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); for (const k of o.suru.kurtlar) k.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await konum(-1.6, 7.6, -Math.PI / 2);
}
/** Kuklanın bir sonraki saldırısı: uyarı başlayınca rengi zorlanır (kirmizi), oyuncu "sure - t <= once" anında eylem yapar.
 *  Dönüş: darbenin sonucu (savunma.son) ve sayaç farkları. */
async function kuklaSaldirisi(kirmizi, once, eylem, sabitle = false) {
  const bas = await ev(() => ({ ...window.oyun.savunma.sayac, can: window.oyun.savunma.can }));
  if (!await bekle(`o.savunma.durum === 'uyari'`, null, 8)) return null;
  // sabitle: oyuncu saldırı boyunca her kare uyarı başındaki yerine geri konur (yuvarlanma onu menzil dışına taşımasın;
  // böylece sonuç yalnız dokunulmazlığa bağlı). Yalnız konum geri alınır, yuvarlanmanın süresi ve dokunulmazlığı sürer.
  await ev(({ k, sab }) => {
    const o = window.oyun; o.savunma.kirmizi = k;
    const d = window.__d; d.sabit = sab ? { x: o.govde.position.x, z: o.govde.position.z } : null;
    if (sab) { const f = () => { if (!d.sabit) return; o.govde.position.x = d.sabit.x; o.govde.position.z = d.sabit.z; requestAnimationFrame(f); }; requestAnimationFrame(f); }
  }, { k: kirmizi, sab: sabitle });
  if (eylem && once !== null) {
    await bekle(`o.savunma.durum === 'uyari' && ${UYARI_SURE} - o.savunma.t <= ${once} + 1e-6`, null, 2);
    await eylem();
  }
  await bekle(`o.savunma.durum !== 'uyari'`, null, 2); // darbe çözüldü
  if (eylem && once === null) { await sn(0.1); await eylem(); } // geç: darbeden 0,1 sn sonra
  await sn(0.3);
  await ev(() => { window.__d.sabit = null; });
  return ev((bas) => {
    const s = window.oyun.savunma; const f = {};
    for (const k of Object.keys(s.sayac)) f[k] = s.sayac[k] - bas[k];
    return { fark: f, canFark: s.can - bas.can, son: s.son };
  }, bas);
}

// 15) Malgun aşama 1 kısayolsuz: üç koruma Manas'ın gerçek Vuruş dokunuşlarıyla yenilir; aşama 2 panelsiz, kendiliğinden başlar.
async function malgunAsama1() {
  await temiz();
  await ev(() => { const o = window.oyun; o.malgun.sifirla(); for (const y of o.malgunKorumalari) y.sifirla(); window.__isabet0 = o.savas.isabet; });
  await konum(-30, 16, 0);
  await sn(0.5);
  const korumaSayi = await ev(() => window.oyun.malgunKorumalari.filter((y) => y.canli).length);
  let dokunus = 0, isinlanma = 0;
  for (let i = 0; i < 300; i++) {
    // Manas en yakın canlı korumaya döner; menzil dışındaysa yanına konur (yürüme yerine ışınlanma: yalnız yer değişir, vuruş gerçek dokunuş).
    const r = await ev(() => {
      const o = window.oyun; const p = o.govde.position;
      const canli = o.malgunKorumalari.filter((y) => y.canli);
      if (!canli.length) return null;
      const k = canli.reduce((a, b) => (a.konum.distanceTo(p) < b.konum.distanceTo(p) ? a : b));
      const aci = Math.atan2(p.x - k.konum.x, p.z - k.konum.z);
      let tasi = false;
      if (k.konum.distanceTo(p) > 2) { o.konumKoy({ x: k.konum.x + Math.sin(aci) * 1.5, z: k.konum.z + Math.cos(aci) * 1.5, yon: aci + Math.PI }); tasi = true; }
      o.savas.hedef = k; o.savas.dokunarakSecildi = true;
      return tasi;
    });
    if (r === null) break;
    if (r) isinlanma++;
    await dokun('.tus-vurus');
    dokunus++;
    await sn(0.35);
  }
  const yenildi = await ev(() => window.oyun.malgunKorumalari.every((y) => !y.canli));
  const isabet = await ev(() => window.oyun.savas.isabet - window.__isabet0);
  // Malgun'a doğru (uyanma menzili 18 m): aşama 2 kendiliğinden.
  await konum(-30, 18, 0);
  const asama2 = yenildi && await bekle(`o.malgun.asama >= 2`, null, 8);
  yaz(15, 'Malgun aşama 1 kısayolsuz (Kart 08: korumalar gerçek vuruşla yenilir, aşama 2 kendiliğinden)', korumaSayi === 3 && yenildi && asama2,
    `${korumaSayi} koruma · ${dokunus} Vuruş dokunuşu, ${isabet} isabet · yenildi ${yenildi} · aşama 2 ${asama2} · yer: ${isinlanma} kez korumanın yanına konuldu (yürüme yok), can korunuyor`);
}

// 16) Kırmızı saldırıdan kaçınma. Dört alt deneme (savaş tasarımcısı denetimi):
//  a) kontrol: kaçmadan kırmızı darbe → can düşer;
//  b) mesafeyle kaçınma: yuvarlanma oyuncuyu menzil dışına taşır → hasar yok;
//  c) dokunulmazlık: oyuncu menzilde sabit tutulur, yuvarlanma darbeyi kapsar → 'kaçtın', hasar yok;
//  d) karşı kontrol: aynı sabit düzen, yuvarlanma çok erken (dokunulmazlık darbeden önce biter) → darbe aldın.
// Çift dokunuş aralığı 0,1 sn. Yana adımın dokunulmazlığı (0,3 sn) darbeden önce biter; yuvarlanmanınki 0,4 sn.
async function kirmiziKacinma() {
  await kuklaSahnesi();
  const cift = async () => { await dokun('.tus-kacin'); await sn(0.1); await dokun('.tus-kacin'); };
  const kontrol = await kuklaSaldirisi(true, null, null);
  await ev(() => { window.__d.yuvarlandi = false; });
  const mesafe = await kuklaSaldirisi(true, 0.3, cift);
  const yuv = await ev(() => window.__d.yuvarlandi);
  await konum(-1.6, 7.6, -Math.PI / 2); // yuvarlanma uzaklaştırdı: kuklanın önüne dön
  const dokunulmaz = await kuklaSaldirisi(true, 0.4, cift, true); // yuvarlanma darbeden 0,3 sn önce: dokunulmazlık 0,1 sn sonrasına dek
  const erken = await kuklaSaldirisi(true, 0.65, cift, true); // yuvarlanma 0,55 sn önce: dokunulmazlık darbeden 0,15 sn önce biter
  await ev(() => { window.oyun.savunma.acik = false; });
  const hasarsiz = (r) => r && r.fark['darbe aldın'] === 0 && r.canFark >= 0 && r.fark['savuşturdun'] === 0;
  const darbe = (r) => r && r.fark['darbe aldın'] === 1 && r.canFark < 0;
  const ok = darbe(kontrol) && yuv && hasarsiz(mesafe) && hasarsiz(dokunulmaz) && dokunulmaz.fark['kaçtın'] === 1 && darbe(erken);
  const y = (r) => (r ? `${r.son.replace(/^kukla: /, '')}, can ${r.canFark.toFixed(1)}` : 'saldırı gelmedi');
  yaz(16, 'Kırmızı saldırıdan kaçınma (Kart 08: kaçmadan can düşer; yuvarlanınca hasar yok; dokunulmazlık penceresi)', ok,
    `kontrol: ${y(kontrol)} · mesafeyle kaçınma (yuvarlandı ${yuv}): ${y(mesafe)} · dokunulmazlık (menzilde sabit): ${y(dokunulmaz)} · erken yuvarlanma (sabit): ${y(erken)}`);
}

// 17) Savuşturma penceresi: erken (darbeden 0,35 sn önce) ve geç (0,1 sn sonra) başarısız; doğru pencerede (0,1 sn önce) başarılı.
async function savusturmaPenceresi() {
  await kuklaSahnesi();
  const sonuc = {};
  // Sınırlar (savaş tasarımcısı): pencerenin hemen dışı (+0,07 sn) başarısız, hemen içi (−0,05 sn) başarılı.
  for (const [ad, once] of [['erken', SAVUSTUR_PENCERE + 0.1], ['sınır dışı', SAVUSTUR_PENCERE + 0.07], ['sınır içi', SAVUSTUR_PENCERE - 0.05], ['doğru', 0.1], ['geç', null]]) {
    const r = await kuklaSaldirisi(false, once, () => dokun('.tus-savustur'));
    // Boşa savuşturmanın 0,4 sn yeniden basma cezası sonraki saldırıyı etkilemesin: saldırılar arası en az 1,2 sn.
    sonuc[ad] = r;
  }
  await ev(() => { window.oyun.savunma.acik = false; });
  const s = (r) => (r ? (r.fark['savuşturdun'] === 1 ? 'savuşturdu' : r.fark['darbe aldın'] === 1 ? 'darbe aldı' : r.son) : 'saldırı gelmedi');
  const basarisiz = (r) => r?.fark['savuşturdun'] === 0 && r?.fark['darbe aldın'] === 1;
  const ok = basarisiz(sonuc['erken']) && basarisiz(sonuc['sınır dışı']) && sonuc['sınır içi']?.fark['savuşturdun'] === 1
    && sonuc['doğru']?.fark['savuşturdun'] === 1 && basarisiz(sonuc['geç']);
  yaz(17, 'Savuşturma penceresi (Kart 08: erken ve geç başarısız, yalnız doğru pencere başarılı)', ok,
    Object.entries(sonuc).map(([ad, r]) => `${ad}: ${s(r)}${r ? ` (${r.son.replace(/^kukla: /, '')})` : ''}`).join(' · '));
}

// 18) Gözcünün görüş konisi: arkasından geçen oyuncuyu fark etmez, önünden geçeni fark eder. Gözcü 1 devriyesini sürer;
// oyuncu her kare gözcünün o anki bakışına göre konur (arkada 3,5 m / önde 5 m; yana 1 m/sn kayarak). Gözcü 2 düşürülür.
async function gozcuKonisi() {
  const gec = async (aci, uzak) => {
    await temiz();
    await ev(({ aci, uzak }) => {
      const o = window.oyun; const d = window.__d; const g = o.gozculer[0];
      // Gözcü 2 sessizce düşer (deneme kısayolu): oyuncuyu görüp borusuyla gözcü 1'i çağırmasın; yalnız gözcü 1'in gözü ölçülür.
      for (const e of o.gozculer.slice(1)) e.bitir({ x: 0, y: 1 });
      d.koni = { izle: true, t: 0, gordu: false, durumlar: new Set(), suphe: 0, gizli: new Set(), uzakEn: 99 };
      const f = () => {
        const c = d.koni; if (!c.izle) return;
        c.t += d.kare;
        const b = g.bakis + aci; const yan = -2 + c.t; // -2 → +2 m
        const x = g.konum.x + Math.sin(b) * uzak + Math.cos(b) * yan, z = g.konum.z + Math.cos(b) * uzak - Math.sin(b) * yan;
        o.konumKoy({ x, z, yon: b + Math.PI / 2 });
        if (g.gordu) c.gordu = true;
        c.durumlar.add(g.durum); c.suphe = Math.max(c.suphe, g.suphe); c.gizli.add(o.gizlenme ?? '—');
        c.uzakEn = Math.min(c.uzakEn, o.govde.position.distanceTo(g.konum));
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }, { aci, uzak });
    await sn(4);
    return ev(() => { const c = window.__d.koni; c.izle = false; return { gordu: c.gordu, durumlar: [...c.durumlar].join('/'), suphe: c.suphe, gizli: [...c.gizli].join('/'), uzakEn: c.uzakEn }; });
  };
  const arka = await gec(Math.PI, 3.5);
  const on = await gec(0, 5);
  const ok = !arka.gordu && arka.durumlar === 'devriye' && arka.suphe < 0.05 && on.gordu && on.durumlar !== 'devriye';
  yaz(18, 'Gözcü görüş konisi (Kart 08: arkasından geçince fark etmez, önünden geçince fark eder)', ok,
    `arkadan: gördü ${arka.gordu}, şüphe %${Math.round(arka.suphe * 100)}, ${arka.durumlar} (gizlenme ${arka.gizli}) · önden: gördü ${on.gordu}, şüphe %${Math.round(on.suphe * 100)}, ${on.durumlar} (gizlenme ${on.gizli})`);
}

// 19) Kurt ve kalkanlı saldırıya geçer (darbe anı: kurt 'atil', kalkanlı 'saldir'); kalkan önden hafif vuruşu tutar, iki ağır vuruş kırar.
async function kurtKalkanli() {
  const notlar = [];
  await temiz();
  await konum(0, 12, 0);
  const kurtAtil = await bekle(`o.suru.kurtlar.some((k) => k.durum === 'atil')`, null, 15);
  notlar.push(`kurt atıldı ${kurtAtil}`);
  await temiz();
  await konum(3, -2, Math.PI);
  const kSaldir = await bekle(`o.kalkanlilar[0].durum === 'saldir'`, null, 15);
  notlar.push(`kalkanlı saldırdı ${kSaldir}`);

  // Kalkan: öbür düşmanlar düşer (karışmasınlar); Manas kalkanlının önüne konur.
  await temiz();
  const yanaKon = () => ev(() => {
    const o = window.oyun; const k = o.kalkanlilar[0]; const p = o.govde.position;
    // Önüne: kalkanlının baktığı yönde 1,6 m (kalkan önden gelen vuruşu tutar).
    const b = k.bakis;
    // Kart 09: bu madde kalkanı ölçer; kalkanlı her vuruştan önce aynı duruma alınır (fark etti, moral başta), yoksa
    // ağır vuruş kalkanlının kendi saldırısına denk gelip boşa gidebilir (zamanlamaya bağlı sonuç).
    k.moral.sifirla(); k.durumaGec('farkEtti');
    o.konumKoy({ x: k.konum.x + Math.sin(b) * 1.6, z: k.konum.z + Math.cos(b) * 1.6, yon: b + Math.PI });
    o.savas.hedef = k; o.savas.dokunarakSecildi = true;
    return { kalkan: k.kalkanDayanik, can: k.can, var: k.kalkanVar };
  });
  await ev(() => { const o = window.oyun; const k = o.kalkanlilar[0]; for (const e of [...o.yagmacilar, ...o.suru.kurtlar, ...o.uzakcilar]) e.ol(); for (const g of o.gozculer) g.vurul?.({ x: 0, y: 1 }, 1, 9999, 0); k.durumaGec('farkEtti'); });
  await konum(3, -6, Math.PI);
  await sn(1);
  const h0 = await yanaKon();
  await dokun('.tus-vurus');
  await sn(0.8);
  const h1 = await ev(() => { const k = window.oyun.kalkanlilar[0]; return { kalkan: k.kalkanDayanik, can: k.can }; });
  const hafifTuttu = h1.can === h0.can && h1.kalkan < h0.kalkan;
  notlar.push(`hafif vuruş: kalkan ${Math.round(h0.kalkan)}→${Math.round(h1.kalkan)}, can ${Math.round(h0.can)}→${Math.round(h1.can)}`);
  let agir = 0, kirildi = false;
  for (let i = 0; i < 4 && !kirildi; i++) {
    await yanaKon();
    await basiliTut('.tus-vurus', 0.45);
    await sn(1.2);
    agir++;
    kirildi = await ev(() => !window.oyun.kalkanlilar[0].kalkanVar);
  }
  notlar.push(`${agir} ağır vuruşta kalkan ${kirildi ? 'kırıldı' : 'kırılmadı'}`);
  yaz(19, 'Kurt ve kalkanlı saldırır; kalkan hafifi tutar, ağır vuruş kırar (Kart 08)', kurtAtil && kSaldir && hafifTuttu && kirildi && agir <= 2, notlar.join(' · '));
}


// ---------------------------------------------------------------- 20–23. Kart 09 (U4): düşman tepkileri
const YAKIN_DUSMAN = `[...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]`;
/** 20) Yanındaki yağmacı ölünce kalan yağmacı 0,4–0,6 sn duraksar, sonra yeniden saldırır. */
async function tepkiDuraksama() {
  await temiz();
  await konum(-8.5, 2, -Math.PI / 2);
  // İki yağmacı oyuncunun çevresinde sırasını beklerken (yaklaş/dolaş/bekle, birbirine ≤10 m) biri ölür.
  const hazir = await bekle(`o.yagmacilar.filter((y) => ['yaklas', 'dolas', 'bekle'].includes(y.durum)).length >= 2`, null, 10);
  const r0 = await ev(() => {
    const o = window.oyun; const d = window.__d;
    const adaylar = o.yagmacilar.filter((y) => ['yaklas', 'dolas', 'bekle'].includes(y.durum));
    const olen = adaylar[0];
    const kalan = adaylar.find((y) => y !== olen && y.konum.distanceTo(olen.konum) <= 10);
    if (!kalan) return null;
    d.tk = { izle: true, kalan, bas: -1, son: -1, saldirdi: -1, uyariDurak: false };
    olen.vurul({ x: 0, y: 1 }, 1, 9999, 0);
    const f = () => {
      if (!d.tk.izle) return;
      const y = d.tk.kalan;
      if (y.durum === 'duraksa' && d.tk.bas < 0) d.tk.bas = d.saat;
      if (d.tk.bas >= 0 && d.tk.son < 0 && y.durum !== 'duraksa') d.tk.son = d.saat;
      if (d.tk.son >= 0 && d.tk.saldirdi < 0 && y.durum === 'uyari') d.tk.saldirdi = d.saat;
      if (y.durum === 'duraksa' && o.hak.sahipler.has(y)) d.tk.uyariDurak = true; // duraksayan hak tutmamalı
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    return { olen: olen.ad, kalan: kalan.ad };
  });
  if (!r0) { yaz(20, 'Arkadaşı ölünce duraksama (Kart 09)', false, `uygun iki yağmacı bulunamadı (hazır ${hazir})`); return; }
  // Görsel (DENEME_GORSEL=1): duraksamanın başı ve ortası; oyun kamerası + yakın çekim (rig-animasyon isteği), 874×402.
  if (process.env.DENEME_GORSEL) {
    const yol = path.resolve(OYUN, '..', 'docs', 'kartlar', '09-gorseller');
    (await import('node:fs')).mkdirSync(yol, { recursive: true });
    const kare = Math.round(1 / DT);
    await bekle(`window.__d.tk.bas >= 0`, null, 0.3);
    for (const [ad, bekleSn] of [['bas', 0.05], ['orta', 0.2]]) {
      await sn(bekleSn);
      await ev(() => { window.__ciz = true; window.__adim(1); });
      await p.screenshot({ path: path.join(yol, `duraksama-${ad}-oyun-${kare}.png`) });
      // Yakın çekim: kamera düşmanın önüne, 5,5 m; tek kare çizilir, sonra oyun kamerası geri gelir (kare ilerlemez).
      await ev(() => {
        const o = window.oyun; const y = window.__d.tk.kalan; const k = o.kamera;
        const kp = k.position.clone(); const kq = k.quaternion.clone();
        let sahne = y.grup; while (sahne.parent) sahne = sahne.parent;
        const b = y.bakis + 0.35;
        k.position.set(y.konum.x + Math.sin(b) * 5.5, 1.7, y.konum.z + Math.cos(b) * 5.5);
        k.lookAt(y.konum.x, 1.0, y.konum.z); k.updateMatrixWorld();
        window.cizer.render(sahne, k);
        window.__geri = () => { k.position.copy(kp); k.quaternion.copy(kq); k.updateMatrixWorld(); };
      });
      await p.screenshot({ path: path.join(yol, `duraksama-${ad}-yakin-${kare}.png`) });
      await ev(() => { window.__geri(); window.__ciz = false; });
    }
  }
  await bekle(`window.__d.tk.saldirdi >= 0`, null, 15);
  const r = await ev(() => { const t = window.__d.tk; t.izle = false; return { bas: t.bas, son: t.son, saldirdi: t.saldirdi, hak: t.uyariDurak }; });
  const sure = r.son >= 0 ? r.son - r.bas : -1;
  // Sanal kare payı: ±1 kare.
  const ok = r.bas >= 0 && sure >= 0.4 - DT - 1e-6 && sure <= 0.6 + DT + 1e-6 && r.saldirdi >= 0 && !r.hak;
  yaz(20, 'Arkadaşı ölünce yağmacı 0,4–0,6 sn duraksar, sonra yeniden saldırır (Kart 09)', ok,
    `${r0.olen} öldü → ${r0.kalan}: duraksama ${sure >= 0 ? sure.toFixed(2) : '—'} sn, ${r.saldirdi >= 0 ? `${(r.saldirdi - r.son).toFixed(1)} sn sonra yeniden uyarı` : 'yeniden saldırmadı'}${r.hak ? ' · ⚠ duraksarken hak tuttu' : ''}`);
}

/** 21) Morali düşük düşman 8 sn boyunca oyuncunun 25 m'sinden uzaklaşmaz (kaçmaz, #91). Yağmacı ve kalkanlı (yalnız kalır,
 *  düşük-moral davranışı açık). Kurt sürüsünün yarısı ölünce dağılması (eski davranış, kurt.ts durumKontrol) burada denenmez. */
async function tepkiKacmaz() {
  const notlar = [];
  let ok = true;
  for (const [ad, x, z, yon, liste] of [['yağmacı', -8.5, 2, -Math.PI / 2, 'yagmacilar'], ['kalkanlı', 3, -6, Math.PI, 'kalkanlilar']]) {
    await temiz();
    await konum(x, z, yon);
    await sn(1.5);
    await ev(({ liste, ad }) => {
      const o = window.oyun; const d = window.__d;
      const l = liste === 'kurtlar' ? o.suru.kurtlar : o[liste];
      // Önder olmayan kurt seçilir (önder ölünce sürü dağılır; o ayrı, eski davranış).
      const y = l.find((e) => e.canli && !e.onder);
      for (const e of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]) if (e !== y && e.canli && !e.onder) e.vurul({ x: 0, y: 1 }, 1, 9999, 0);
      y.moral.dusur(1);
      d.kc = { izle: true, y, enUzak: 0, dusuk: true, cember: 0, n: 0 };
      const f = () => {
        if (!d.kc.izle) return;
        const u = y.konum.distanceTo(o.govde.position);
        d.kc.enUzak = Math.max(d.kc.enUzak, u);
        if (!y.moral.dusuk) d.kc.dusuk = false;
        d.kc.cember += u; d.kc.n++;
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }, { liste, ad });
    await sn(8);
    const r = await ev(() => { const k = window.__d.kc; k.izle = false; return { enUzak: k.enUzak, dusuk: k.dusuk, ort: k.cember / Math.max(1, k.n), canli: k.y.canli, gorunur: k.y.grup.visible }; });
    const bu = r.enUzak <= 25 && r.canli && r.gorunur && r.dusuk;
    ok = ok && bu;
    notlar.push(`${ad}: en uzak ${r.enUzak.toFixed(1)} m, ortalama ${r.ort.toFixed(1)} m${r.dusuk ? '' : ' · ⚠ moral düşük kalmadı'}${r.canli && r.gorunur ? '' : ' · ⚠ dövüşten ayrıldı'}`);
  }
  yaz(21, 'Morali düşük düşman 8 sn boyunca 25 m içinde kalır, kaçmaz (Kart 09, #91)', ok, notlar.join(' · '));
}

/** 22) İki uyarı başlangıcı arası ≥0,35 sn kuralı tepkilerle de korunur: yağmacı sahnesinde 3. ve 7. sn'de birer ölüm. */
async function tepkiUyariAra() {
  await temiz();
  await konum(-8.5, 2, -Math.PI / 2);
  const bas = await ev(() => performance.now() / 1000);
  const oldur = () => ev(() => {
    // Ölecek: yanında (≤10 m) duraksayabilecek (yaklaş/dolaş/bekle) bir arkadaşı olan yağmacı.
    const o = window.oyun; const l = o.yagmacilar.filter((e) => e.canli && e.durumu !== 'bos');
    const uygun = (z) => ['yaklas', 'dolas', 'bekle'].includes(z.durum);
    const y = l.find((e) => e.durum !== 'uyari' && l.some((z) => z !== e && uygun(z) && z.konum.distanceTo(e.konum) <= 10)) ?? l.find((e) => e.durum !== 'uyari');
    y?.vurul({ x: 0, y: 1 }, 1, 9999, 0); return y?.ad;
  });
  await sn(3);
  const a = await oldur();
  await sn(4);
  const b = await oldur();
  await sn(8);
  const r = await ev((bas) => {
    const o = window.oyun;
    const g = o.hak.gunluk.filter((e) => e.t >= bas);
    let az = Infinity;
    for (let i = 1; i < g.length; i++) az = Math.min(az, g[i].t - g[i - 1].t);
    return { n: g.length, az, duraksa: window.__tepki.filter((e) => e.t >= bas && e.tur === 'duraksa').length, bagir: window.__tepki.filter((e) => e.t >= bas && e.tur === 'bagir').map((e) => e.t) };
  }, bas);
  let bagirAz = Infinity;
  for (let i = 1; i < r.bagir.length; i++) bagirAz = Math.min(bagirAz, r.bagir[i] - r.bagir[i - 1]);
  const ok = r.n >= 3 && r.az >= 0.35 && r.duraksa >= 1 && bagirAz >= 1.2 - 1e-6;
  yaz(22, 'Tepkilerle de iki uyarı başlangıcı arası ≥0,35 sn; bağırışlar arası ≥1,2 sn (Kart 09)', ok,
    `ölen: ${a}, ${b} · ${r.n} uyarı, en kısa ara ${Number.isFinite(r.az) ? r.az.toFixed(2) : '—'} sn · ${r.duraksa} duraksama · ${r.bagir.length} bağırış${Number.isFinite(bagirAz) ? `, en kısa ara ${bagirAz.toFixed(2)} sn` : ''}`);
}

/** 23) (Kart 08'den) Kalkanlı önden vurulunca bloklar, arkadan vurulunca can kaybeder. */
async function kalkanliYon() {
  await temiz();
  await ev(() => { const o = window.oyun; const k = o.kalkanlilar[0]; for (const e of [...o.yagmacilar, ...o.suru.kurtlar, ...o.uzakcilar]) e.ol(); for (const g of o.gozculer) g.vurul?.({ x: 0, y: 1 }, 1, 9999, 0); k.durumaGec('farkEtti'); });
  await konum(3, -6, Math.PI);
  await sn(1);
  const vur = async (arkadan) => {
    const h0 = await ev((arkadan) => {
      const o = window.oyun; const k = o.kalkanlilar[0]; const b = k.bakis + (arkadan ? Math.PI : 0);
      o.konumKoy({ x: k.konum.x + Math.sin(b) * 1.6, z: k.konum.z + Math.cos(b) * 1.6, yon: b + Math.PI });
      o.savas.hedef = k; o.savas.dokunarakSecildi = true;
      return { kalkan: k.kalkanDayanik, can: k.can };
    }, arkadan);
    await dokun('.tus-vurus');
    await sn(0.8);
    const h1 = await ev(() => { const k = window.oyun.kalkanlilar[0]; return { kalkan: k.kalkanDayanik, can: k.can }; });
    return { h0, h1 };
  };
  const on = await vur(false);
  await sn(1.5);
  const ark = await vur(true);
  const onBlok = on.h1.can === on.h0.can && on.h1.kalkan < on.h0.kalkan;
  const arkaCan = ark.h1.can < ark.h0.can;
  yaz(23, 'Kalkanlı önden vurulunca bloklar, arkadan vurulunca can kaybeder (Kart 08)', onBlok && arkaCan,
    `önden: can ${Math.round(on.h0.can)}→${Math.round(on.h1.can)}, kalkan ${Math.round(on.h0.kalkan)}→${Math.round(on.h1.kalkan)} · arkadan: can ${Math.round(ark.h0.can)}→${Math.round(ark.h1.can)}`);
}


// ---------------------------------------------------------------- Kart 11 (U3): hareket doğallığı ölçümü
/** Yağmacı ve kurt sahnesinde 12'şer oyun sn: en büyük dönüş (°/sn), duruştan koşuya çıkış süresi, kalabalık titremesi,
 * koşu klibi oynatma hızı aralığı, uyarı→vuruş süresi. Döndürür; eşikleri hareketDogalligi() denetler. */
async function hareketOlc() {
  const sonuc = {};
  for (const [ad, x, z, yon] of [['yağmacı', -8.5, 2, -Math.PI / 2], ['kurt', 0, 12, 0]]) {
    await temiz();
    await konum(x, z, yon);
    await ev(() => {
      const o = window.oyun; const d = window.__d;
      const yakin = () => [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar];
      const YURU = ['yaklas', 'dolas', 'konum', 'kacis'];
      const m = d.hm = { iz: true, donus: 0, donusAd: '', cikis: Infinity, cikisN: 0, ters: 0, sure: 0, ks: [Infinity, -Infinity], uyari: [], tersNe: {}, once: new Map() };
      let son = performance.now();
      const f = () => {
        if (!m.iz) return;
        const simdi = performance.now(); const dt = (simdi - son) / 1000; son = simdi;
        if (dt > 0) for (const y of yakin()) {
          const p = y.konum; const b = y.bakis;
          let e = m.once.get(y);
          if (!e) { e = { x: p.x, z: p.z, b, dx: 0, dz: 0, dur: y.durum, dt0: null, ut: null }; m.once.set(y, e); continue; }
          if (y.canli && e.dur !== 'olu' && y.durum !== 'olu') {
            const db = Math.abs(Math.atan2(Math.sin(b - e.b), Math.cos(b - e.b))) / dt * 180 / Math.PI;
            if (db > m.donus) { m.donus = db; m.donusAd = `${y.ad}/${y.durum}`; }
            const dx = p.x - e.x, dz = p.z - e.z; const v = Math.hypot(dx, dz) / dt;
            // Duruştan koşuya: yürüme durumunda hız <0,2'den o türün koşusunun %80'ine çıkış süresi.
            const tam = 0.8 * (y.kisilik?.hiz ?? 1) * (o.suru.kurtlar.includes(y) ? 6.5 : 3.2);
            if (YURU.includes(y.durum) && o.yagmacilar.concat(o.suru.kurtlar).includes(y)) {
              if ((y.hr ? y.hr.hiz : v) < 0.2) e.dt0 = 0; else if (e.dt0 !== null) { e.dt0 += dt; if (v >= tam) { m.cikis = Math.min(m.cikis, e.dt0); m.cikisN++; e.dt0 = null; } }
            } else e.dt0 = null;
            // Titreme: dolaş/bekle'de art arda iki karenin hareket yönü 90°'den çok değişirse (her ikisi ≥5 mm).
            if (y.durum === 'dolas' || y.durum === 'bekle') {
              m.sure += dt;
              if (Math.hypot(dx, dz) > 0.005 && Math.hypot(e.dx, e.dz) > 0.005 && dx * e.dx + dz * e.dz < 0) { m.ters++; m.tersNe[y.durum] = (m.tersNe[y.durum] ?? 0) + 1; }
            }
            e.dx = dx; e.dz = dz;
            const ks = y.model?.eylem?.get?.('kos');
            if (ks && ks.weight > 0.5 && o.yagmacilar.includes(y)) { m.ks[0] = Math.min(m.ks[0], ks.timeScale); m.ks[1] = Math.max(m.ks[1], ks.timeScale); }
            // Uyarı → vuruş: uyarının başından darbe durumuna (savur/atil) geçişe kadar.
            if (y.durum === 'uyari' && e.dur !== 'uyari') e.ut = 0; else if (y.durum === 'uyari' && e.ut !== null) e.ut += dt;
            if (e.dur === 'uyari' && (y.durum === 'savur' || y.durum === 'atil') && e.ut !== null) { m.uyari.push(e.ut + dt); e.ut = null; }
          }
          e.x = p.x; e.z = p.z; e.b = b; e.dur = y.durum;
        }
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    await sn(12);
    sonuc[ad] = await ev(() => {
      const m = window.__d.hm; m.iz = false;
      const u = m.uyari; const ort = u.length ? u.reduce((a, b) => a + b, 0) / u.length : null;
      return { donus: m.donus, donusAd: m.donusAd, cikis: m.cikis, cikisN: m.cikisN, titreme: m.sure ? m.ters / m.sure : 0, tersNe: JSON.stringify(m.tersNe), ks: m.ks, uyariOrt: ort, uyariMin: u.length ? Math.min(...u) : null, uyariN: u.length };
    });
  }
  return sonuc;
}

async function hareketDogalligi() {
  const r = await hareketOlc();
  const f = (v, n = 2) => (v === null || !Number.isFinite(v) ? '—' : v.toFixed(n));
  const not = Object.entries(r).map(([ad, m]) => `${ad}: dönüş en çok ${f(m.donus, 0)}°/sn (${m.donusAd}) · duruştan koşuya ${f(m.cikis)} sn (${m.cikisN}) · titreme ${f(m.titreme)}/sn ${m.tersNe} · koşu klibi ${f(m.ks[0])}–${f(m.ks[1])}× · uyarı→vuruş ort ${f(m.uyariOrt, 3)} en az ${f(m.uyariMin, 3)} sn (${m.uyariN})`).join(' | ');
  console.log('   ölçüm:', not);
  const y = r['yağmacı'], k = r['kurt'];
  const ok = Math.max(y.donus, k.donus) <= HAREKET.donus + 1 && Math.min(y.cikis, k.cikis) >= HAREKET.cikis - 1e-6 && /* Kart 14: 9 kare = 0,30 sn kayan nokta payı */ y.cikisN > 0 && k.cikisN > 0
    && y.titreme <= HAREKET.titreme['yağmacı'] && k.titreme <= HAREKET.titreme.kurt
    && Math.abs(y.uyariMin - HAREKET.uyari['yağmacı']) <= DT + 1e-3 && Math.abs(k.uyariMin - HAREKET.uyari.kurt) <= DT + 1e-3; // E.2
  yaz(24, `Hareket doğallığı (Kart 11: dönüş ≤${HAREKET.donus}°/sn, duruştan koşuya ≥${HAREKET.cikis} sn, titreme önceden ≥%70 az; E.2 uyarı→vuruş aynı)`, ok, not);
}

async function yadaTasiMoral() {
  // 25) Almambet'in yada taşı (Güç tuşu, dokunuşla) ≤12 m'deki düşmanların moralini düşürür (Kart 11; kurtlar da).
  const notlar = [];
  let ok = true;
  for (const [ad, x, z, yon] of [['yağmacı', -8.5, 2, -Math.PI / 2], ['kurt', 0, 12, 0]]) {
    await temiz();
    await konum(x, z, yon);
    await sn(2);
    const once = await ev(() => { const o = window.oyun; return [...o.yagmacilar, ...o.suru.kurtlar].map((y) => ({ m: y.moral.deger, u: y.konum.distanceTo(o.govde.position), c: y.canli })); });
    await basiliTut('.tus-guc', 0.15);
    const sonra = await ev(() => [...window.oyun.yagmacilar, ...window.oyun.suru.kurtlar].map((y) => y.moral.deger));
    const yakin = once.map((e, i) => ({ ...e, d: e.m - sonra[i] })).filter((e) => e.c && e.u <= 11.5);
    const uzak = once.map((e, i) => ({ ...e, d: e.m - sonra[i] })).filter((e) => e.c && e.u > 12.5);
    const dustu = yakin.filter((e) => e.d >= 0.25).length;
    if (!yakin.length || dustu !== yakin.length || uzak.some((e) => e.d > 0.05)) ok = false;
    notlar.push(`${ad}: yakın ${dustu}/${yakin.length} düştü (en az ${yakin.length ? Math.min(...yakin.map((e) => e.d)).toFixed(2) : '—'}), uzak ${uzak.length} değişmedi`);
  }
  yaz(25, 'Yada taşı yakındaki (≤12 m) düşmanların moralini düşürür (Kart 11)', ok, notlar.join(' · '));
}

// ---------------------------------------------------------------- 26. Kart 12: ayak kayması
// Rig-animasyon ölçüsü (Kart 12): her düşman türü için, gezinme durumlarında (saldırı, sarsılma, düşüş hariç):
//  (a) yer hızı > 0,1 m/sn iken hareket klibi DIŞI (duruş/bekleme) kliplerin ağırlığı > 0,5 olan kare oranı;
//  (b) hareket klibi oynarken (ağırlık > 0,5) yer hızı ÷ (klibin doğal hızı × |oynatma hızı|) oranı 0,75–1,25 dışı kare oranı.
// Klibin doğal hızı modeldeki sabittir; DENEME_KALIBRE=1 ile ayak izinden ölçülür (duruş evresindeki ayağın kayma hızı).
const KAYMA = { a: 0.02, b: 0.05 }; // eşikler (rig-animasyon): kare oranı
const GECIS_SN = 0.14; // Kart 13: döngüler arası çapraz geçiş (bozkirModel/yagmaciModel GECIS) = kalkış penceresi
const KLIP_GEREKLI = []; // Kart 13: tüfekçinin kendi yürüyüşü geldi (Kart 12'de 0,33 m/sn klip yetişmiyordu)
const KAYMA_TUR = {
  // tür: hareket klipleri → doğal hız (m/sn, timeScale 1). Ayak izinden ölçülür (DENEME_KALIBRE=1), modeldeki sabite
  // güvenilmez: Kart 12'de gözcü (1,0 sanılan, 0,28 ölçülen) ve tüfekçi (1,1 / 0,33) sabitleri yanlış çıktı.
  'yağmacı': { kos: 4.96, solDolas: 5.29, sagDolas: 5.3, yuru: 1.52 }, // yuru: Kart 13
  kurt: { yuru: 1.33, kos: 6.18 },
  'kalkanlı': { yuru: 1.47, geri: 1.03 },
  'okçu': { ileri: 1.04, geri: 0.88 },
  'tüfekçi': { yuru: 1.04, yuruGeri: 1.04 }, // Kart 13: kendi yürüyüşü (ileri/geri)
  'gözcü': { yuru: 0.3, supheli: 0.66 }, // yuru: kırpılmış döngü (Kart 12); supheli: aramada tarayarak yürüme
  Malgun: { yuru: 1.04, hucum: 11.56 },
  'Kocacaş': { kos: 5.5 },
  'Albarstı': {},
};
/** Türün klipleriyle karşılanabilen yer hızı aralığı (m/sn; rig-animasyonun oynatma sınırları × doğal hız). Dışındaki
 * kareler hata değil "klip gerekli" sayılır (ayrı raporlanır): ör. yağmacının yürüme klibi yok. */
const KAYMA_ARALIK = {
  'yağmacı': [1.52 * 0.5, 5.3 * 1.3], kurt: [1.33 * 0.7, 6.18 * 1.3], 'kalkanlı': [1.03 * 0.5, 1.47 * 1.3], 'okçu': [0.88 * 0.6, 1.04 * 2.2],
  'tüfekçi': [1.04 * 0.6, 1.04 * 1.6], 'gözcü': [0.3 * 0.7, 0.66 * 3], Malgun: [1.04 * 0.5, 11.56], 'Kocacaş': [0, 99],
};
// Gezinme dışı durumlar: kendi hareketi olan saldırı/tepki/ölüm anları (kayma sayılmaz).
const KAYMA_DISI = ['uyari', 'savur', 'atil', 'saldir', 'toparlan', 'sarsildi', 'sendele', 'yerde', 'olu', 'tetik', 'dipcik', 'hucumUyari', 'saplandi', 'gozAcik', 'tokezle', 'diz', 'bagli', 'gecis', 'sersem', 'kiliklar', 'uyuyor', 'bekliyor', 'gizli'];

async function kaymaIzle(tablo) {
  await ev(({ tablo, disi, aralik, gecisSn }) => {
    const o = window.oyun;
    const turu = (y) => o.yagmacilar.includes(y) || o.malgunKorumalari.includes(y) ? 'yağmacı' : o.suru.kurtlar.includes(y) ? 'kurt'
      : o.kalkanlilar.includes(y) ? 'kalkanlı' : o.gozculer.includes(y) ? 'gözcü' : y === o.malgun ? 'Malgun' : y === o.kocacas ? 'Kocacaş'
      : y === o.albarsti ? 'Albarstı' : y.tur === 'okcu' ? 'okçu' : 'tüfekçi';
    const hepsi = () => [...o.yagmacilar, ...o.malgunKorumalari, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar, ...o.gozculer, o.malgun, o.kocacas, o.albarsti];
    const eylemler = (y) => y.model?.eylem ?? y.model?.k?.eylem ?? null;
    const km = window.__d.km = { iz: true, s: {}, once: new Map() };
    let son = performance.now();
    const f = () => {
      if (!km.iz) return;
      const simdi = performance.now(); const dt = (simdi - son) / 1000; son = simdi;
      if (dt > 0) for (const y of hepsi()) {
        if (!y) continue;
        const p = y.konum; const e = km.once.get(y);
        km.once.set(y, { x: p.x, z: p.z, kt: e?.kt ?? 9 });
        if (!e || !y.model?.hazir || y.canli === false || !y.grup?.visible) continue;
        const v = Math.hypot(p.x - e.x, p.z - e.z) / dt;
        if (v > 15) continue; // ışınlanma (konumKoy, sıfırlama)
        // Kalkış geçişi: duruştan harekete geçişin ilk GECIS_SN'si (rig-animasyon: döngüler arası çapraz geçiş; Kart 13: 0,14 sn)
        // ayrı sayılır; duruş klibi o sürede sönmektedir, kayma değil geçiştir.
        const kt = v > 0.1 ? (e.kt ?? 9) + dt : 0;
        km.once.get(y).kt = kt;
        const tur = turu(y); const dogal = tablo[tur] ?? {};
        const ey = eylemler(y);
        let W = 0, idle = 0, kad = 0;
        if (ey) for (const [ad, a] of ey) {
          if (a.weight <= 0.001) continue;
          if (ad in dogal) { W += a.weight; kad += a.weight * dogal[ad] * Math.abs(a.timeScale); } else idle += a.weight;
        }
        const anah = `${tur}|${y.durum}`;
        const s = km.s[anah] ??= { n: 0, hareket: 0, a: 0, bN: 0, b: 0, vEn: 0, oran: [] };
        s.n++;
        s.vEn = Math.max(s.vEn, v);
        if (disi.includes(y.durum)) continue;
        if (v > 0.1 && kt <= gecisSn + 1e-6) { s.gecis = (s.gecis ?? 0) + 1; continue; }
        if (v > 0.1) { s.hareket++; if (idle > 0.5 && W < 0.5) { s.a++; if (window.__kaymaHata && (s.ah ??= []).length < 40) { let en = ''; let ew = 0; for (const [ad, q] of ey) if (q.weight > ew) { ew = q.weight; en = ad; } s.ah.push(`${v.toFixed(2)}/${(y.hiz ?? -1).toFixed?.(2)}/${en}${ew.toFixed(1)}`); } } }
        if (W > 0.5 && v > 0.05) {
          const r = v / (kad / W);
          const ar = aralik[tur];
          if (ar && (v < ar[0] * 0.75 || v > ar[1] * 1.25)) { s.disari = (s.disari ?? 0) + 1; continue; } // klip sınırı dışı
          s.bN++;
          if (r < 0.75 || r > 1.25) { s.b++; if (window.__kaymaHata && (s.bh ??= []).length < 40) s.bh.push(`${v.toFixed(2)}/${r.toFixed(2)}`); }
          if (s.oran.length < 400) s.oran.push(Math.round(r * 100) / 100);
        }
      }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, { tablo, disi: KAYMA_DISI, aralik: KAYMA_ARALIK, gecisSn: GECIS_SN });
}

/** Ayak izinden klibin doğal hızı (m/sn, timeScale 1): duruş evresindeki (en alçak) ayağın yatay kayma hızının ortancası. */
async function kalibre() {
  return ev(() => {
    const o = window.oyun;
    const ornek = { 'yağmacı': o.yagmacilar[0], kurt: o.suru.kurtlar[0], 'kalkanlı': o.kalkanlilar[0], 'okçu': o.uzakcilar.find((u) => u.tur === 'okcu'),
      'tüfekçi': o.uzakcilar.find((u) => u.tur !== 'okcu'), 'gözcü': o.gozculer[0], Malgun: o.malgun, 'Kocacaş': o.kocacas };
    const sonuc = {};
    for (const [tur, y] of Object.entries(ornek)) {
      if (!y?.model?.hazir) { sonuc[tur] = 'model yok'; continue; }
      const mx = y.model.mixer ?? y.model.k?.mixer;
      const kok = mx.getRoot();
      const ey = y.model.eylem ?? y.model.k.eylem;
      const ayak = ['LeftToeBase', 'RightToeBase', 'frontToeL', 'frontToeR', 'rearToeL', 'rearToeR'].map((a) => kok.getObjectByName(a)).filter(Boolean);
      const r = {};
      for (const [ad, a] of ey) {
        const yeni = new mx.constructor(kok);
        const e = yeni.clipAction(a.getClip()); e.play();
        const N = 240, T = a.getClip().duration;
        const iz = ayak.map(() => []);
        for (let i = 0; i <= N; i++) {
          yeni.setTime((T * i) / N); kok.updateMatrixWorld(true);
          ayak.forEach((b, j) => { const w = b.getWorldPosition(kok.position.clone()); iz[j].push(w); });
        }
        // Her ayağın en alçak %35'lik kareleri duruş evresi sayılır; o karelerdeki yatay hızın ortancası.
        const hizlar = [];
        for (const yol of iz) {
          const ys = yol.map((w) => w.y).sort((x, z) => x - z);
          const sinir = ys[Math.floor(ys.length * 0.35)];
          for (let i = 1; i < yol.length; i++) if (yol[i].y <= sinir && yol[i - 1].y <= sinir) hizlar.push(Math.hypot(yol[i].x - yol[i - 1].x, yol[i].z - yol[i - 1].z) / (T / N));
        }
        // Klibin başında/sonunda ayakta durma evresi olabilir (ör. gözcü yürüyüşü): hızın %90'lık değerinin çeyreğinden
        // yavaş kareler duruş evresine değil, ayakta durmaya aittir; atılır.
        hizlar.sort((x, z) => x - z);
        const ust = hizlar[Math.floor(hizlar.length * 0.9)] ?? 0;
        const adim = hizlar.filter((h) => h >= ust * 0.25);
        r[ad] = adim.length ? `${Math.round(adim[adim.length >> 1] * 100) / 100} (${Math.round(T * 100) / 100} sn)` : null;
        if (window.__kalibreIz === `${tur}/${ad}`) window.__izDok = iz.map((yol) => yol.map((w) => [w.x, w.y, w.z].map((q) => Math.round(q * 1000) / 1000)));
        yeni.stopAllAction(); yeni.uncacheRoot(kok);
      }
      sonuc[tur] = r;
    }
    return sonuc;
  });
}

/** Sahneler: uzaktan (fark etmeden gezinme) ve yakından (yaklaş, dolaş, yavaşlama), patronlar dahil. Döner: tür|durum tablosu. */
async function kaymaOlc() {
  const SAHNE = [
    ['uzak: yağmacı/kalkanlı/uzakçı', -30, -30, 0, 8], ['uzak: gözcü devriyesi', 13.5, -3, Math.PI / 2, 10],
    ['yağmacı', -8.5, 2, -Math.PI / 2, 14], ['karışık', -4, -9, -Math.PI / 2, 14], ['kurt', 0, 12, 0, 14],
    ['kalkanlı', 3, -2, Math.PI, 12], ['uzakçı', -3, -12, -Math.PI / 2, 12], ['gözcü açıkta', 16.5, -3, Math.PI / 2, 8],
    ['Kocacaş', 25, 24, 0, 14], ['Albarstı', -5, 50, 0, 10],
    // Yakından: uzakçı geri çekilir / yaklaşır; Kocacaş kaçar (oyuncu düşmanın 2,5 m önüne konur).
    ['okçu yakın', 'u => u.tur === "okcu"', 2.5, 0, 6], ['tüfekçi yakın', 'u => u.tur !== "okcu"', 2.5, 0, 6], ['Kocacaş yakın', 'kocacas', 2.5, 0, 8],
  ];
  const tablo = {};
  const ekle = (s) => { for (const [k, v] of Object.entries(s)) { const t = tablo[k] ??= { n: 0, hareket: 0, a: 0, bN: 0, b: 0, vEn: 0, oran: [], ah: [], bh: [] }; t.ah.push(...(v.ah ?? [])); t.bh.push(...(v.bh ?? [])); for (const a of ['n', 'hareket', 'a', 'bN', 'b', 'gecis', 'disari']) t[a] = (t[a] ?? 0) + (v[a] ?? 0); t.vEn = Math.max(t.vEn, v.vEn); t.oran.push(...v.oran); } };
  for (const [ad, x, z, yon, sure] of SAHNE) {
    await temiz();
    if (typeof x === 'string') {
      await sn(1);
      await ev(({ secici, r }) => {
        const o = window.oyun;
        const h = secici === 'kocacas' ? o.kocacas : o.uzakcilar.find(new Function(`return ${secici}`)());
        const k = h.konum;
        o.konumKoy({ x: k.x + r, z: k.z, yon: -Math.PI / 2 });
      }, { secici: x, r: z });
    } else await konum(x, z, yon);
    await kaymaIzle(KAYMA_TUR);
    if (process.env.DENEME_KAYMA_HATA) await ev(() => { window.__kaymaHata = true; });
    await sn(sure);
    ekle(await ev(() => { const k = window.__d.km; k.iz = false; return k.s; }));
  }
  // Malgun: arena, korumalar düşer; aşama 2 ve 3'e dek.
  await temiz();
  await panel('Malgun arenasına git');
  await ev(() => { for (const y of window.oyun.malgunKorumalari) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await kaymaIzle(KAYMA_TUR);
  await sn(16);
  ekle(await ev(() => { const k = window.__d.km; k.iz = false; return k.s; }));
  return tablo;
}

async function ayakKaymasi() {
  if (process.env.DENEME_KALIBRE) { await temiz(); await sn(1); console.log('   kalibre (doğal hız, m/sn):', JSON.stringify(await kalibre()));
    if (process.env.DENEME_KALIBRE.includes('/')) { await ev((k) => { window.__kalibreIz = k; }, process.env.DENEME_KALIBRE); await kalibre(); writeFileSync(process.env.DENEME_KALIBRE_DOSYA ?? '/dev/null', JSON.stringify(await ev(() => window.__izDok))); } }
  const t = await kaymaOlc();
  const tur = {};
  const satir = [];
  for (const [k, s] of Object.entries(t).sort()) {
    const [ad] = k.split('|');
    const u = tur[ad] ??= { hareket: 0, a: 0, bN: 0, b: 0, disari: 0, gecis: 0 };
    u.hareket += s.hareket; u.a += s.a; u.bN += s.bN; u.b += s.b; u.disari += s.disari ?? 0; u.gecis += s.gecis ?? 0;
    if (process.env.DENEME_KAYMA_HATA && (s.ah.length || s.bh.length)) satir.push(`   ${k} a: ${s.ah.slice(0, 25).join(' ')}\n      b: ${s.bh.slice(0, 25).join(' ')}`);
    if (process.env.DENEME_KAYMA_TABLO) {
      const o = [...s.oran].sort((x, z) => x - z);
      satir.push(`   ${k.padEnd(24)} kare ${String(s.n).padStart(5)} · hareketli ${String(s.hareket).padStart(5)} · (a) ${s.a} · (b) ${s.b}/${s.bN} · geçiş ${s.gecis ?? 0} · sınır dışı ${s.disari ?? 0} · v en çok ${s.vEn.toFixed(2)} · oran ${o.length ? `${o[0]}…${o[o.length >> 1]}…${o[o.length - 1]}` : '—'}`);
    }
  }
  if (satir.length) console.log(satir.join('\n'));
  let ok = true;
  const not = Object.entries(tur).map(([ad, u]) => {
    const a = u.hareket ? u.a / u.hareket : 0, b = u.bN ? u.b / u.bN : 0;
    // Klibi yetmeyen tür (rig-animasyon: "klip gerekli") raporlanır, maddeyi düşürmez; yeni klip gelince listeden çıkar.
    const gerekli = KLIP_GEREKLI.includes(ad);
    if (!gerekli && (a > KAYMA.a || b > KAYMA.b)) ok = false;
    // Rig-animasyon şartı: geçiş ve klip sınırı dışı kareler gizlenmez, her türde yazılır; geçiş %10'u aşarsa uyarı.
    const d = u.bN + u.disari ? u.disari / (u.bN + u.disari) : 0;
    const g = u.hareket + u.gecis ? u.gecis / (u.hareket + u.gecis) : 0;
    return `${ad} a ${(a * 100).toFixed(1)}% b ${(b * 100).toFixed(1)}% geçiş ${(g * 100).toFixed(0)}%${g > 0.1 ? ' ⚠' : ''}${d > 0.005 ? ` · klip sınırı dışı ${(d * 100).toFixed(0)}% (klip gerekli)` : ''}${gerekli ? ' (düşürmez)' : ''}`;
  }).join(' · ');
  const eksik = Object.keys(KAYMA_TUR).filter((k) => k !== 'Albarstı' && !tur[k]);
  if (eksik.length) ok = false;
  yaz(26, `Ayak kayması (Kart 12: hareket ederken duruş klibi ≤%${KAYMA.a * 100}, klip hızı uyumsuz ≤%${KAYMA.b * 100})`, ok, not + (eksik.length ? ` · ölçülemedi: ${eksik.join(', ')}` : ''));
}

// ---------------------------------------------------------------- 27–29. Kart 13: yeni denemeler (savaş tasarımcısı)
const ARKA_ACI_DER = 100; // gozcu.ts ARKA_ACI: bakıştan bu açıdan fazla dışarıda = arkasında

/** 27) Tüfekçinin dibine girme: oyuncu 12 m'den koşar; tüfekçi geri çekilir (yeni yürüyüşle, ayak kaymadan) ama yetişilir;
 * dibe girince hafif vuruş sarsar. Tüfekçide yakın savunma yok (bilinçli açık; savaş tasarımcısı: raporlanır, düzeltilmez). */
async function tufekciDibe() {
  await temiz();
  const r0 = await ev(() => {
    const o = window.oyun; const u = o.uzakcilar.find((x) => x.tur !== 'okcu');
    for (const e of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar.filter((x) => x !== u)]) e.ol?.();
    for (const g of o.gozculer) g.bitir({ x: 0, y: 1 });
    // Oyuncu tüfekçinin baktığı yönde 12 m (açık alan, tüfekçiyi görür).
    const b = u.bakis; const x = u.konum.x + Math.sin(b) * 12, z = u.konum.z + Math.cos(b) * 12;
    o.konumKoy({ x, z, yon: b + Math.PI });
    return { x0: u.konum.x, z0: u.konum.z };
  });
  const konumda = await bekle(`o.uzakcilar.find((x) => x.tur !== 'okcu').durum === 'konum'`, null, 4);
  await ev(() => {
    const o = window.oyun; const d = window.__d; const u = o.uzakcilar.find((x) => x.tur !== 'okcu');
    const bas = u.konum.clone();
    d.td = { izle: true, t: 0, ulasti: -1, geri: 0, geri8: false, durumlar: new Set(), nan: false, yuruN: 0, yuruW: 0, bas };
    const f = () => {
      const c = d.td; if (!c.izle) return;
      c.t += d.kare;
      const p = o.govde.position; const k = u.konum;
      const dx = k.x - p.x, dz = k.z - p.z; const a = Math.hypot(dx, dz);
      if (!Number.isFinite(k.x + k.z)) c.nan = true;
      c.durumlar.add(u.durum);
      if (c.ulasti < 0 && a <= 2) c.ulasti = c.t;
      if (c.ulasti < 0) {
        // Oyuncu 5 m/sn koşar (dibine kadar), tüfekçiye bakar.
        const adim = Math.min(5 * d.kare, a - 1.8);
        o.konumKoy({ x: p.x + (dx / a) * adim, z: p.z + (dz / a) * adim, yon: Math.atan2(dx, dz) });
      }
      // Geri çekilme: oyuncu 8 m içindeyken tüfekçi başlangıçtan uzaklaştı mı; yürürken yürüyüş klibi ağırlığı.
      const g = Math.hypot(k.x - c.bas.x, k.z - c.bas.z);
      if (a < 8) { c.geri = Math.max(c.geri, g); if (g > 0.2) c.geri8 = true; }
      const ey = u.model?.k?.eylem;
      if (ey && u.hr.hiz > 0.35) { c.yuruN++; const w = (ey.get('yuru')?.weight ?? 0) + (ey.get('yuruGeri')?.weight ?? 0); if (w > 0.5) c.yuruW++; }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  const ulasti = await bekle(`window.__d.td.ulasti >= 0`, null, 8);
  // Dibe girince hafif vuruş: sarsılır.
  await ev(() => { const o = window.oyun; const u = o.uzakcilar.find((x) => x.tur !== 'okcu'); o.savas.hedef = u; o.savas.dokunarakSecildi = true; });
  await dokun('.tus-vurus');
  const sarsildi = await bekle(`o.uzakcilar.find((x) => x.tur !== 'okcu').durum === 'sarsildi' || window.__d.td.durumlar.has('sarsildi')`, null, 0.8);
  const r = await ev(() => { const c = window.__d.td; c.izle = false; return { ulasti: c.ulasti, geri: c.geri, geri8: c.geri8, nan: c.nan, d: [...c.durumlar].join('/'), yuru: c.yuruN ? c.yuruW / c.yuruN : 0, yuruN: c.yuruN }; });
  const ok = konumda && ulasti && r.ulasti <= 8 && r.geri8 && !r.nan && sarsildi && r.yuruN > 0 && r.yuru >= 0.9;
  yaz(27, 'Tüfekçinin dibine girme (Kart 13: geri çekilir ama yetişilir, yürüyüş klibiyle; hafif vuruş sarsar)', ok,
    `${r.ulasti >= 0 ? `${r.ulasti.toFixed(2)} sn'de ≤2 m` : '8 sn içinde yetişilemedi'} · geri çekildi ${r.geri.toFixed(2)} m · yürürken yürüyüş klibi %${Math.round(r.yuru * 100)} (${r.yuruN} kare) · sarsıldı ${sarsildi} · durumlar ${r.d}${r.nan ? ' · ⚠ NaN' : ''} · dibe girilince dipçik uyarısı verir, hafif vuruş keser (Kart 14)`);
}

/** 28) Gözcü devriyesinde gizlenme penceresi: devriye çizgisinin ortasındaki noktaya göre gözcünün sırtı dönük kaldığı en uzun
 * sürekli süre (≥3 sn) ve uç duraklarının süresi (DURAK 1,2 sn); o pencerede oyuncu arkasından 1,5 m/sn yürüyerek geçer. */
async function gozcuPencere() {
  const kur = () => ev(() => {
    const o = window.oyun; const d = window.__d; const g = o.gozculer[0];
    for (const e of o.gozculer.slice(1)) e.bitir({ x: 0, y: 1 });
    for (const e of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]) e.ol?.();
    o.konumKoy({ x: 60, z: 60, yon: 0 }); // ölçüm sırasında oyuncu uzakta
    const P = { x: (g.a.x + g.b.x) / 2, z: (g.a.z + g.b.z) / 2 };
    d.gp = { izle: true, t: 0, P, arka: 0, enArka: 0, arkaBas: -1, pencere: null, duraklar: [], durBas: -1, oncekiK: g.konum.clone(), durumlar: new Set() };
    const f = () => {
      const c = d.gp; if (!c.izle) return;
      c.t += d.kare;
      const k = g.konum;
      const aci = Math.atan2(c.P.x - k.x, c.P.z - k.z) - g.bakis;
      const fark = Math.abs(Math.atan2(Math.sin(aci), Math.cos(aci))) * 180 / Math.PI;
      if (fark > 100) { if (c.arkaBas < 0) c.arkaBas = c.t; if (c.t - c.arkaBas > c.enArka) { c.enArka = c.t - c.arkaBas; c.pencere = [c.arkaBas, c.t]; } }
      else c.arkaBas = -1;
      const v = Math.hypot(k.x - c.oncekiK.x, k.z - c.oncekiK.z) / d.kare; c.oncekiK.copy(k);
      if (v < 0.05 && g.durum === 'devriye') { if (c.durBas < 0) c.durBas = c.t; } else if (c.durBas >= 0) { c.duraklar.push(c.t - c.durBas); c.durBas = -1; }
      c.durumlar.add(g.durum);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await temiz();
  await kur();
  await sn(32); // bir tam tur: iki kol (~2 × 12,9 sn) + iki durak
  const a = await ev(() => { const c = window.__d.gp; c.izle = false; return { en: c.enArka, pencere: c.pencere, duraklar: c.duraklar.filter((x) => x > 0.3), d: [...c.durumlar].join('/') }; });
  // Aynı başlangıçtan (tohum) yeniden: pencerenin başından 0,5 sn sonra oyuncu P'nin 4 m yanından 4 m öbür yanına 1,5 m/sn yürür.
  let gecis = { suphe: 1, d: '—' };
  if (a.pencere) {
    await temiz();
    await kur();
    await sn(a.pencere[0] + 0.5);
    gecis = await ev(() => {
      const o = window.oyun; const d = window.__d; const g = o.gozculer[0];
      d.gp.izle = false;
      const P = d.gp.P;
      const dx = g.b.x - g.a.x, dz = g.b.z - g.a.z; const L = Math.hypot(dx, dz);
      const nx = dz / L, nz = -dx / L; // devriye çizgisine dik
      d.gg = { izle: true, s: -4, suphe: 0, durumlar: new Set() };
      const f = () => {
        const c = d.gg; if (!c.izle) return;
        c.s = Math.min(4, c.s + 1.5 * d.kare);
        o.konumKoy({ x: P.x + nx * c.s, z: P.z + nz * c.s, yon: Math.atan2(nx, nz) });
        c.suphe = Math.max(c.suphe, g.suphe); c.durumlar.add(g.durum);
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
      return null;
    });
    await sn(8 / 1.5 + 0.3);
    gecis = await ev(() => { const c = window.__d.gg; c.izle = false; return { suphe: c.suphe, d: [...c.durumlar].join('/') }; });
  }
  const durakOk = a.duraklar.length >= 2 && a.duraklar.every((x) => Math.abs(x - 1.2) <= 0.15);
  const ok = a.en >= 3 && a.d === 'devriye' && durakOk && gecis.suphe < 0.3 && gecis.d === 'devriye';
  yaz(28, 'Gözcü gizlenme penceresi (Kart 13: devriyede sırtı ≥3 sn dönük, durak 1,2 sn; arkasından geçen fark edilmez)', ok,
    `en uzun sırt dönük ${a.en.toFixed(1)} sn · duraklar ${a.duraklar.map((x) => x.toFixed(2)).join(', ') || '—'} sn · ölçümde ${a.d} · geçişte şüphe %${Math.round(gecis.suphe * 100)}, ${gecis.d}`);
}

/** 29) 3 yağmacı + 1 okçu birlikte: aynı anda en çok 2 hak sahibi ve en çok 2 saldıran (uyarı/savuruş/germe); okçu aç kalmaz. */
async function ikiSaldiran() {
  await temiz();
  const r0 = await ev(() => {
    const o = window.oyun;
    const ys = o.yagmacilar.filter((y) => !o.malgunKorumalari.includes(y)).slice(0, 3);
    const ok = o.uzakcilar.find((u) => u.tur === 'okcu');
    for (const e of [...o.yagmacilar.filter((y) => !ys.includes(y)), ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar.filter((u) => u !== ok)]) e.ol?.();
    for (const g of o.gozculer) g.bitir({ x: 0, y: 1 });
    // Oyuncu okçunun önünde 10 m; yağmacılar oyuncunun çevresinde 6–8 m.
    const b = ok.bakis; const px = ok.konum.x + Math.sin(b) * 10, pz = ok.konum.z + Math.cos(b) * 10;
    o.konumKoy({ x: px, z: pz, yon: b + Math.PI });
    ys.forEach((y, i) => { const a = b + Math.PI + (i - 1) * 0.9; const u = 6 + i; y.konum.set(px + Math.sin(a) * u, 0, pz + Math.cos(a) * u); y.durumaGec('farkEtti'); });
    const d = window.__d;
    d.ik = { izle: true, enHak: 0, enSal: 0, iki: 0, ger: false, bas: performance.now() / 1000, n: 0 };
    const f = () => {
      const c = d.ik; if (!c.izle) return;
      const h = o.hak.sahipler.size; c.enHak = Math.max(c.enHak, h); if (h === 2) c.iki++;
      const s = [...ys, ok].filter((y) => ['uyari', 'savur', 'ger'].includes(y.durum)).length; c.enSal = Math.max(c.enSal, s);
      if (ok.durum === 'ger') c.ger = true;
      c.n++;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    return { ys: ys.length, ok: !!ok };
  });
  await sn(30);
  const r = await ev(() => {
    const c = window.__d.ik; c.izle = false;
    const g = window.oyun.hak.gunluk.filter((e) => e.t >= c.bas);
    let az = Infinity; for (let i = 1; i < g.length; i++) az = Math.min(az, g[i].t - g[i - 1].t);
    return { ...c, uyari: g.length, az };
  });
  const ok = r0.ys === 3 && r0.ok && r.enHak <= 2 && r.enSal <= 2 && r.iki > 0 && r.ger && r.az >= 0.35 - 1e-6;
  yaz(29, '3 yağmacı + 1 okçu (Kart 13: aynı anda en çok 2 saldıran, okçu da sıra alır, uyarılar arası ≥0,35 sn)', ok,
    `hak en çok ${r.enHak} (2 hak ${r.iki} kare) · saldıran en çok ${r.enSal} · okçu gerdi ${r.ger} · ${r.uyari} uyarı, en kısa ara ${Number.isFinite(r.az) ? r.az.toFixed(2) : '—'} sn`);
}


// ---------------------------------------------------------------- Kart 14 (U5 gizlenme, tüfekçi dipçiği)
/** Kart 14: yalnız istenen düşman kalsın (öbürleri ölür, gözcüler bitirilir; kurt sürüsü dağılmasın diye kurtlara dokunulmaz). */
async function yalniz(ifade) {
  await ev((ifade) => {
    const o = window.oyun; const kal = new Function('o', `return ${ifade}`)(o);
    for (const e of [...o.yagmacilar, ...o.kalkanlilar, ...o.uzakcilar]) if (!kal.includes(e)) e.ol?.();
    for (const g of o.gozculer) g.bitir({ x: 0, y: 1 });
  }, ifade);
  await sn(0.5); // ölüm haberi (moral) boştayken söner
}
/** "?" ve "!" sırasını izler (isaret.gorunen): ilk '?' karesi ve ilk '!' karesi. */
const isaretIzle = (ifade) => ev((ifade) => {
  const o = window.oyun; const d = window.__d; const e = new Function('o', `return ${ifade}`)(o);
  d.is = { izle: true, n: 0, soru: -1, unlem: -1 };
  const f = () => { const c = d.is; if (!c.izle) return; c.n++; const g = e.isaret.gorunen; if (g === '?' && c.soru < 0) c.soru = c.n; if (g === '!' && c.unlem < 0) c.unlem = c.n; requestAnimationFrame(f); };
  requestAnimationFrame(f);
}, ifade);
const isaretSonuc = () => ev(() => { const c = window.__d.is; c.izle = false; return { soru: c.soru, unlem: c.unlem }; });
const OT = { x: 13, z: -3 }; // uzun otun içi (sahne.ts: x 9–15, z −6–2)

/** 30) Yağmacı: otta eğik oyuncu 6 m dışında fark edilmez, yakında edilir; açıkta 10 m'de edilir (Kart 14 a, d). */
async function yagmaciGizlenme() {
  await temiz();
  await yalniz(`[o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1')]`);
  const Y = `o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1')`;
  const koy = (yx, yz, px, pz) => ev(({ yx, yz, px, pz }) => { const o = window.oyun; const y = o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1'); y.sifirla(); y.tasi(yx, yz); y.bakis = Math.atan2(px - yx, pz - yz); o.konumKoy({ x: px, z: pz, yon: 0 }); }, { yx, yz, px, pz });
  // 1) Otta eğik, 7,5 m: 4 sn fark etmez.
  await koy(OT.x + 7.5, OT.z, OT.x, OT.z);
  await sn(4);
  const r1 = await ev(() => { const o = window.oyun; const y = o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1'); return { d: y.durum, s: y.suphe, g: o.gizli, u: Math.hypot(y.konum.x - o.govde.position.x, y.konum.z - o.govde.position.z) }; });
  // 2) Otta eğik, 4 m: şüphe dolar ("?"), sonra fark eder ("!").
  await koy(OT.x + 4, OT.z, OT.x, OT.z);
  await isaretIzle(Y);
  const yakin = await bekle(`${Y}.durum !== 'bos'`, null, 10);
  await sn(0.2);
  const i2 = await isaretSonuc();
  // 3) Açıkta: 10,6 m'de 2 sn fark etmez; 9,5 m'de 1 sn içinde eder.
  const A = { x: OT.x + 7.5, z: OT.z };
  await koy(A.x + 10.6, A.z, A.x, A.z);
  await sn(2);
  const r3 = await ev(() => { const o = window.oyun; const y = o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1'); return { d: y.durum, g: o.gizli, u: Math.hypot(y.konum.x - o.govde.position.x, y.konum.z - o.govde.position.z) }; });
  await koy(A.x + 9.5, A.z, A.x, A.z);
  const acik = await bekle(`${Y}.durum === 'farkEtti'`, null, 1);
  const ok = r1.g && r1.d === 'bos' && r1.u > 6 && yakin && i2.soru > 0 && i2.unlem > i2.soru && !r3.g && r3.d === 'bos' && r3.u > 10 && acik;
  yaz(30, 'Yağmacı gizlenme (Kart 14: otta eğik 6 m dışında görmez, yakında "?" sonra "!"; açıkta 10 m)', ok,
    `otta ${r1.u.toFixed(1)} m: ${r1.d} (şüphe ${r1.s.toFixed(2)}) · otta 4 m: fark etti ${yakin}, "?" ${i2.soru}. kare, "!" ${i2.unlem}. kare · açıkta ${r3.u.toFixed(1)} m: ${r3.d} · açıkta 9,5 m: fark etti ${acik}`);
}

/** 31) Kurt rüzgârı: rüzgâr üstündeki oyuncuyu otta da (11 m) koklar; rüzgâr altında 6 m dışında fark etmez (Kart 14 b, d). */
async function kurtRuzgar() {
  await temiz();
  await yalniz(`[]`);
  const R = { x: Math.sin(-2.2), z: Math.cos(-2.2) }; // supheOrtak.ts ruzgar (estiği yön)
  const K = `o.suru.kurtlar.find((k) => !k.onder)`;
  const koy = (d) => ev(({ d, R, OT }) => { const o = window.oyun; o.suru.sifirla(); const k = o.suru.kurtlar.find((k) => !k.onder); k.tasi(OT.x + R.x * d, OT.z + R.z * d); o.konumKoy({ x: OT.x, z: OT.z, yon: 0 }); }, { d, R, OT });
  // Rüzgâr üstü: koku kurda gider (kurt oyuncunun rüzgâr altında, 11 m).
  await koy(11);
  await isaretIzle(K);
  const ustte = await bekle(`${K}.durum === 'farkEtti'`, null, 2.5);
  await sn(0.2);
  const i1 = await isaretSonuc();
  const r1 = await ev(() => { const o = window.oyun; const k = o.suru.kurtlar.find((k) => !k.onder); return { g: o.gizli, u: Math.hypot(k.konum.x - o.govde.position.x, k.konum.z - o.govde.position.z) }; });
  // Rüzgâr altı: oyuncu kurdun rüzgâr altında (koku gitmez), 7,5 m: 4 sn fark etmez.
  await koy(-7.5);
  await sn(4);
  const r2 = await ev(() => { const o = window.oyun; const k = o.suru.kurtlar.find((k) => !k.onder); return { d: k.durum, s: k.suphe, g: o.gizli, u: Math.hypot(k.konum.x - o.govde.position.x, k.konum.z - o.govde.position.z) }; });
  const ok = ustte && r1.g && r1.u > 9.5 && i1.soru > 0 && i1.unlem > i1.soru && r2.g && r2.d === 'bos' && r2.u > 6;
  yaz(31, 'Kurt rüzgârı (Kart 14: rüzgâr üstünde otta da koklar; rüzgâr altında 6 m dışında görmez; "?" sonra "!")', ok,
    `rüzgâr üstü ${r1.u.toFixed(1)} m (otta ${r1.g}): fark etti ${ustte}, "?" ${i1.soru}. kare, "!" ${i1.unlem}. kare · rüzgâr altı ${r2.u.toFixed(1)} m: ${r2.d} (şüphe ${r2.s.toFixed(2)})`);
}

/** 32) Son görülen yer: fark edilen oyuncu ota girince yağmacı son görülen yere gider, 3–5 sn arar, döner; kaçmaz (Kart 14 c). */
async function sonGorulenYer() {
  await temiz();
  await yalniz(`[o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1')]`);
  const Y = `o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1')`;
  const A = { x: OT.x + 7.5, z: OT.z };
  await ev(({ A }) => { const o = window.oyun; const y = o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1'); y.sifirla(); y.tasi(A.x + 9, A.z); o.konumKoy({ x: A.x, z: A.z, yon: 0 }); }, { A });
  const kovaliyor = await bekle(`${Y}.durum === 'yaklas'`, null, 3);
  await sn(0.3);
  const SAK = { x: 10, z: -5 };
  await ev(({ SAK }) => {
    const o = window.oyun; const d = window.__d; const y = o.yagmacilar.find((y) => y.ad === 'kamp yağmacısı 1');
    o.konumKoy({ x: SAK.x, z: SAK.z, yon: 0 });
    d.sg = { izle: true, t: 0, ara: -1, vardi: -1, don: -1, bos: -1, enYakinQ: 99, durumlar: new Set(), oyuncuyaEnYakin: 99, Q: null };
    const f = () => {
      const c = d.sg; if (!c.izle) return;
      c.t += d.kare; c.durumlar.add(y.durum);
      const p = o.govde.position;
      if (Math.hypot(p.x - SAK.x, p.z - SAK.z) > 0.2) o.konumKoy({ x: SAK.x, z: SAK.z, yon: 0 }); // oyuncu otta kıpırdamaz
      if (y.durum === 'ara' && c.ara < 0) { c.ara = c.t; c.Q = y.sonGorulen.clone(); }
      if (c.Q) { const q = Math.hypot(y.konum.x - c.Q.x, y.konum.z - c.Q.z); c.enYakinQ = Math.min(c.enYakinQ, q); if (y.durum === 'ara' && q <= 0.6 && c.vardi < 0) c.vardi = c.t; }
      if (y.durum === 'don' && c.don < 0) c.don = c.t;
      if (c.don >= 0 && y.durum === 'bos' && c.bos < 0) c.bos = c.t;
      c.oyuncuyaEnYakin = Math.min(c.oyuncuyaEnYakin, Math.hypot(y.konum.x - SAK.x, y.konum.z - SAK.z));
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, { SAK });
  await bekle(`window.__d.sg.bos >= 0`, null, 25);
  const r = await ev(() => { const c = window.__d.sg; c.izle = false; return { ...c, durumlar: [...c.durumlar].join('/'), Q: null }; });
  const arama = r.don - r.vardi;
  const ok = kovaliyor && r.ara >= 2 && r.ara <= 3.5 && r.vardi >= 0 && arama >= 3 - 0.05 && arama <= 5 + 0.05 && r.bos > 0 && !r.durumlar.includes('farkEtti') && r.oyuncuyaEnYakin > 6;
  yaz(32, 'Son görülen yer (Kart 14: ota giren oyuncunun son yerine gider, 3–5 sn arar, döner; kaçmaz)', ok,
    `kovaladı ${kovaliyor} · ${r.ara.toFixed(2)} sn sonra aramaya geçti · son yere ${r.vardi.toFixed(2)} sn'de vardı (en yakın ${r.enYakinQ.toFixed(2)} m) · ${arama.toFixed(2)} sn aradı · ${r.don.toFixed(2)} sn'de döndü, ${r.bos.toFixed(2)} sn'de evinde · durumlar ${r.durumlar} · oyuncuya en yakın ${r.oyuncuyaEnYakin.toFixed(1)} m`);
}

/** 33) "?" / "!" işaret sınırı (E.3): aynı anda en çok 3 işaret; tüm yağmacılar şüphelenirken sayılır. */
async function isaretSiniri() {
  await temiz();
  const r = await ev(() => {
    const o = window.oyun;
    for (const g of o.gozculer) g.bitir({ x: 0, y: 1 });
    for (const e of [...o.kalkanlilar, ...o.uzakcilar, ...o.malgunKorumalari]) e.ol?.();
    const ys = o.yagmacilar.filter((y) => y.canli).slice(0, 6);
    const P = { x: 20, z: -3 };
    o.konumKoy({ x: P.x, z: P.z, yon: 0 });
    ys.forEach((y, i) => { y.sifirla(); const a = (i / ys.length) * Math.PI * 2; y.tasi(P.x + Math.sin(a) * 11, P.z + Math.cos(a) * 11); y.suphe = 0.5; });
    const d = window.__d; d.isn = { izle: true, enCok: 0 };
    const f = () => { if (!d.isn.izle) return; const n = [...o.yagmacilar, ...o.suru.kurtlar, ...o.gozculer].filter((e) => e.isaret?.sprite.visible).length; d.isn.enCok = Math.max(d.isn.enCok, n); requestAnimationFrame(f); };
    requestAnimationFrame(f);
    return ys.length;
  });
  await sn(1);
  const en = await ev(() => { window.__d.isn.izle = false; return window.__d.isn.enCok; });
  yaz(33, '"?" / "!" sınırı (Kart 14, E.3: aynı anda en çok 3 işaret)', r >= 4 && en >= 1 && en <= 3, `${r} şüpheli yağmacı · aynı anda en çok ${en} işaret`);
}

/** 34) Tüfekçi dipçiği (#101): dibe girilince beyaz uyarı → dipçik; savuşturulur; vurursa can düşer ve ~1,5–2 m iter; uyarılar arası ≥0,35 sn. */
async function tufekciDipcik() {
  await temiz();
  await yalniz(`[o.uzakcilar.find((x) => x.tur !== 'okcu'), o.uzakcilar.find((x) => x.tur === 'okcu')]`);
  const U = `o.uzakcilar.find((x) => x.tur !== 'okcu')`;
  const yanina = () => ev(() => { const o = window.oyun; const u = o.uzakcilar.find((x) => x.tur !== 'okcu'); const b = u.bakis; o.konumKoy({ x: u.konum.x + Math.sin(b) * 1.3, z: u.konum.z + Math.cos(b) * 1.3, yon: b + Math.PI }); });
  // Okçu uzakta bekler (önce yalnız tüfekçi).
  await ev(() => { const y = window.oyun.uzakcilar.find((x) => x.tur === 'okcu'); y.sifirla(); y.tasi(60, 60); });
  await ev(() => { const o = window.oyun; const u = o.uzakcilar.find((x) => x.tur !== 'okcu'); o.konumKoy({ x: u.konum.x + Math.sin(u.bakis) * 10, z: u.konum.z + Math.cos(u.bakis) * 10, yon: u.bakis + Math.PI }); });
  const konumda = await bekle(`${U}.durum === 'konum'`, null, 4);
  await yanina();
  const uyardi = await bekle(`${U}.durum === 'uyari'`, null, 1);
  const beyaz = await ev(() => window.oyun.uzakcilar.find((x) => x.tur !== 'okcu').beyaz.visible);
  // 1) Savuşturma: darbeden ~0,1 sn önce.
  await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; });
  const savusturdu = await savusturDene(`(() => { const u = ${U}; return { durum: u.durum, t: u.t, kirmizi: false, sure: ${UYARI_SURE} * 0.85 }; })()`, 1, 2);
  const sonra = await ev(() => { const u = window.oyun.uzakcilar.find((x) => x.tur !== 'okcu'); return { d: u.durum, s: u.sarsilSure }; });
  // 2) Vuruş: oyuncu tüfekçinin dibinde bekler (bekleme 3 sn; nişan/doldurma kesilmez), dipçik gelince can ve itme ölçülür.
  await ev(() => {
    const o = window.oyun; const d = window.__d; const u = o.uzakcilar.find((x) => x.tur !== 'okcu');
    d.dv = { izle: true, can0: null, p0: null };
    const f = () => {
      const c = d.dv; if (!c.izle) return;
      if (u.durum === 'savur') { c.izle = false; return; }
      const p = o.govde.position; const a = Math.hypot(u.konum.x - p.x, u.konum.z - p.z);
      if (u.durum !== 'uyari' && a > 1.4) { const b = u.bakis; o.konumKoy({ x: u.konum.x + Math.sin(b) * 1.3, z: u.konum.z + Math.cos(b) * 1.3, yon: b + Math.PI }); }
      c.can0 = o.savunma.can; c.p0 = { x: p.x, z: p.z };
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  const vurdu = await bekle(`${U}.durum === 'savur'`, null, 12);
  const tani = await ev(() => { const o = window.oyun; const u = o.uzakcilar.find((x) => x.tur !== 'okcu'); const p = o.govde.position; return `${u.durumSatiri()} · uzak ${Math.hypot(u.konum.x - p.x, u.konum.z - p.z).toFixed(2)}`; });
  const { can0, p0 } = await ev(() => { const c = window.__d.dv; c.izle = false; return { can0: c.can0, p0: c.p0 }; });
  const can1 = await ev(() => window.oyun.savunma.can);
  await sn(0.8);
  const it = await ev((p0) => { const p = window.oyun.govde.position; return Math.hypot(p.x - p0.x, p.z - p0.z); }, p0);
  // 3) Okçuyla birlikte 10 sn: uyarı başlangıçları arası ≥0,35 sn (#93), tüfekçi de sıra alır.
  const bas = await ev(() => { const o = window.oyun; const u = o.uzakcilar.find((x) => x.tur !== 'okcu'); const y = o.uzakcilar.find((x) => x.tur === 'okcu'); y.tasi(u.konum.x + 9, u.konum.z); y.durumaGec('farkEtti');
    const d = window.__d; d.tdp = { izle: true };
    const f = () => { if (!d.tdp.izle) return; const p = o.govde.position; const a = Math.hypot(u.konum.x - p.x, u.konum.z - p.z); if (u.durum === 'konum' && a > 2.2) { const b = u.bakis; o.konumKoy({ x: u.konum.x + Math.sin(b) * 1.3, z: u.konum.z + Math.cos(b) * 1.3, yon: b + Math.PI }); } requestAnimationFrame(f); };
    requestAnimationFrame(f);
    return performance.now() / 1000; });
  await sn(10);
  const g = await ev((bas) => { window.__d.tdp.izle = false; const gl = window.oyun.hak.gunluk.filter((e) => e.t >= bas); let az = Infinity; for (let i = 1; i < gl.length; i++) az = Math.min(az, gl[i].t - gl[i - 1].t); return { n: gl.length, az, tufek: gl.filter((e) => e.ad === 'tüfekçi').length, ok: gl.filter((e) => e.ad === 'okçu').length }; }, bas);
  const ok = konumda && uyardi && beyaz && savusturdu && sonra.d === 'sarsildi' && vurdu && can1 < can0 && it >= 1.2 && it <= 2.5 && g.tufek >= 1 && g.ok >= 1 && g.az >= 0.35 - 1e-6;
  yaz(34, 'Tüfekçi dipçiği (Kart 14, #101: dibe girilince beyaz uyarı → dipçik; savuşturulur; vurunca iter; uyarı arası ≥0,35 sn)', ok,
    `uyardı ${uyardi} (beyaz ${beyaz}) · savuşturuldu ${savusturdu} → ${sonra.d} ${sonra.s} sn · vurdu ${vurdu}: can ${can0.toFixed(0)} → ${can1.toFixed(0)}, itildi ${it.toFixed(2)} m · okçuyla: ${g.n} uyarı (tüfekçi ${g.tufek}, okçu ${g.ok}), en kısa ara ${Number.isFinite(g.az) ? g.az.toFixed(2) : '—'} sn${vurdu ? '' : ' · ' + tani}`);
}

// ---------------------------------------------------------------- 35–39. Efektler (Kart 15)
/** Her kare: efekt türlerinin canlı sayısını izler (kıvılcımın ilk ve son görüldüğü an dahil). */
function efektIzle() {
  return ev(() => {
    const d = window.__d; const e = window.efekt;
    d.ef = { gor: {}, kivBas: null, kivSon: null, izle: true };
    const f = () => {
      const s = e.turSayilari();
      for (const [k, v] of Object.entries(s)) d.ef.gor[k] = Math.max(d.ef.gor[k] ?? 0, v);
      if (s.kivilcim > 0) { if (d.ef.kivBas === null) d.ef.kivBas = performance.now(); d.ef.kivSon = performance.now(); }
      if (d.ef.izle) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}
const efektBitir = () => ev(() => { window.__d.ef.izle = false; return window.__d.ef; });

async function efektKivilcim() {
  // Madde 3e'deki kurulum: saldıran kuklanın beyaz uyarısını savuştur.
  await temiz(true);
  await ev(() => { const o = window.oyun; for (const y of o.yagmacilar.slice(0, 3)) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); for (const k of o.suru.kurtlar) k.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await konum(-1.6, 7.6, -Math.PI / 2);
  await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; window.__kiv0 = window.efekt.cikan.kivilcim; });
  await efektIzle();
  const sav = await savusturDene(`{ durum: o.savunma.durum, t: o.savunma.t, kirmizi: o.savunma.kirmizi, sure: ${UYARI_SURE} }`, 8, 40);
  await sn(0.5);
  const ef = await efektBitir();
  await ev(() => { window.oyun.savunma.acik = false; });
  const cikti = await ev(() => window.efekt.cikan.kivilcim - window.__kiv0);
  const sure = ef.kivBas === null ? null : (ef.kivSon - ef.kivBas) / 1000;
  const ok = sav && cikti > 0 && ef.gor.kivilcim > 0 && sure !== null && sure <= 0.25 + 1e-6;
  yaz(35, 'Savuşturmada kıvılcım, ≤0,25 sn sonra söner (Kart 15a)', ok,
    `savuşturma ${sav ? 'oldu' : 'olmadı'}, kıvılcım ${cikti} kez, en çok ${ef.gor.kivilcim ?? 0} tane, görünme ${sure === null ? '—' : sure.toFixed(3) + ' sn'}`);
}

async function efektToz() {
  await temiz();
  await konum(0, 5.6, 0);
  await ev(() => { window.__t0 = { ...window.efekt.cikan }; });
  await efektIzle();
  await basiliTut('.tus-vurus', 0.45);
  await sn(1.5);
  const agir = await ev(() => window.efekt.cikan.agirToz - window.__t0.agirToz);
  const agirGor = (await efektBitir()).gor.tozPatlama ?? 0;
  await sn(1);
  await efektIzle();
  await dokun('.tus-kacin');
  await sn(0.1);
  await dokun('.tus-kacin');
  await sn(0.3);
  const kac = await ev(() => window.efekt.cikan.kacinmaToz - window.__t0.kacinmaToz);
  const kacGor = (await efektBitir()).gor.tozPatlama ?? 0;
  yaz(36, 'Ağır vuruşta ve kaçınmada toz (Kart 15b)', agir > 0 && agirGor > 0 && kac > 0 && kacGor > 0,
    `ağır vuruş tozu ${agir} kez (ekranda ${agirGor}), yuvarlanma tozu ${kac} kez (ekranda ${kacGor})`);
}

async function efektNamlu() {
  await temiz();
  await konum(-3, -12, -Math.PI / 2);
  await ev(() => { window.__atis0 = window.oyun.uzakcilar.map((u) => u.atis); window.__nd0 = window.efekt.cikan.namluDuman; });
  await efektIzle();
  const atti = await bekle(`o.uzakcilar.some((u, i) => u.tur !== 'okcu' && u.atis > window.__atis0[i])`, null, 30);
  await sn(0.2);
  const ef = await efektBitir();
  const nd = await ev(() => window.efekt.cikan.namluDuman - window.__nd0);
  yaz(37, 'Tüfekçi ateşinde namlu dumanı (Kart 15c)', atti && nd > 0 && (ef.gor.inceDuman ?? 0) > 0,
    `tüfekçi ${atti ? 'ateş etti' : 'ateş etmedi'}, duman ${nd} kez, ekranda ${ef.gor.inceDuman ?? 0} tane`);
}

async function efektButce() {
  // Bütün deneme boyunca en kalabalık an + yapay en kötü durum: karlı geçitte (kar 200, ocaklar) her efekt üst üste.
  const butun = await ev(() => window.efekt.enCok);
  await temiz();
  await konum(-5, 50, 0);
  await sn(1);
  await ev(() => {
    const e = window.efekt; const p = window.oyun.govde.position;
    for (let i = 0; i < 10; i++) for (const t of ['agirToz', 'kacinmaToz', 'yereVurmaToz', 'kosuToz', 'namluDuman', 'kivilcim']) e.cikar(t, { x: p.x + i * 0.3, y: 1, z: p.z + 2 }, 0);
  });
  await sn(0.1);
  const kar = await ev(() => ({ n: window.efekt.sayi(), t: window.efekt.turSayilari() }));
  await konum(0, 3, 0);
  await sn(0.5);
  await ev(() => {
    const e = window.efekt; const p = window.oyun.govde.position;
    for (let i = 0; i < 10; i++) for (const t of ['agirToz', 'kacinmaToz', 'yereVurmaToz', 'kosuToz', 'namluDuman', 'kivilcim']) e.cikar(t, { x: p.x + i * 0.3, y: 1, z: p.z + 2 }, 0);
  });
  await sn(0.1);
  const bozkir = await ev(() => window.efekt.sayi());
  const en = Math.max(butun, kar.n, bozkir);
  yaz(38, 'Ekrandaki parçacık bütçesi ≤300 (Kart 15d)', en <= 300,
    `deneme boyunca en çok ${butun}; zorlanmış: karlı geçit ${kar.n} (${Object.entries(kar.t).map(([k, v]) => k + ' ' + v).join(', ')}, kar 200), bozkır ${bozkir}`);
}

async function efektHavuz() {
  // Isınma: her türü bir kez çıkar ve çiz (GPU'ya ilk yükleme sayılmasın); sonra ölç, yeniden çıkar, yeniden ölç.
  await temiz();
  await konum(-5, 50, 0);
  const hepsi = () => ev(() => {
    const e = window.efekt; const p = window.oyun.govde.position;
    for (let i = 0; i < 6; i++) for (const t of ['agirToz', 'kacinmaToz', 'yereVurmaToz', 'kosuToz', 'namluDuman', 'kivilcim']) e.cikar(t, { x: p.x + 3 + i * 0.3, y: 1, z: p.z + 3 }, 0);
    for (let i = 0; i < 6; i++) for (const t of ['agirToz', 'kosuToz', 'kivilcim']) e.cikar(t, { x: 3 + i * 0.3, y: 1, z: 3 }, 0);
  });
  const olc = () => ev(() => {
    const c = window.cizer; const e = window.efekt; const hv = [...e.havuzlar.values()];
    const sahne = hv[0].mesh.parent;
    return { geo: hv.map((h) => h.mesh.geometry.uuid + h.mesh.material.uuid).join(), doku: c.info.memory.textures, prog: c.info.programs.length, cocuk: sahne.children.filter((x) => x.name.startsWith('efekt:') || x.name === 'kar' || x.name === 'ruzgar').length };
  });
  await ev(() => { window.__ciz = true; });
  await hepsi(); await sn(0.2);
  await konum(0, 3, 0); await hepsi(); await sn(0.2);
  const once = await olc();
  for (let k = 0; k < 3; k++) { await konum(-5, 50, 0); await hepsi(); await sn(0.2); await konum(0, 3, 0); await hepsi(); await sn(0.2); }
  const sonra = await olc();
  await ev(() => { window.__ciz = false; });
  const ok = once.geo === sonra.geo && once.doku === sonra.doku && once.prog === sonra.prog && once.cocuk === sonra.cocuk;
  yaz(39, 'Efekt havuzu: oyun sırasında yeni nesne/malzeme yok (Kart 15e)', ok,
    `doku ${once.doku}→${sonra.doku}, program ${once.prog}→${sonra.prog}, efekt nesnesi ${once.cocuk}→${sonra.cocuk}, geometri/malzeme ${once.geo === sonra.geo ? 'aynı' : 'DEĞİŞTİ'}`);
}

async function efektMalgunIkinci() {
  // Savaş tasarımcısı (E.2): aşama 2 sonunda Malgun yere iki kez vurur; ilk vuruşun tozu ikinci uyarıyı örtmemeli.
  await temiz();
  await ev(() => { const o = window.oyun; o.malgun.sifirla(); for (const y of o.malgunKorumalari) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await ev(() => { const o = window.oyun; const m = o.malgun; o.konumKoy({ x: m.konum.x + Math.sin(m.bakis) * 2.5, z: m.konum.z + Math.cos(m.bakis) * 2.5, yon: m.bakis + Math.PI }); });
  await sn(0.5);
  await ev(() => {
    const m = window.oyun.malgun; const d = window.__d; const e = window.efekt;
    m.asama = 2; m.can = m.can * 0.6; m.ikinciVurma = false; m.kirmizi = true; m.saldiri = 'vurma'; m.durumaGec('uyari');
    d.mv = { ikinciUyari: false, tozIkinci: 0, cikan0: e.cikan.yereVurmaToz, cikanIlk: null, son: false, izle: true };
    const f = () => {
      const s = e.turSayilari();
      if (m.durum === 'uyari' && m.ikinciVurma) { d.mv.ikinciUyari = true; if (d.mv.cikanIlk === null) d.mv.cikanIlk = e.cikan.yereVurmaToz - d.mv.cikan0; d.mv.tozIkinci = Math.max(d.mv.tozIkinci, s.tozPatlama); }
      if (d.mv.ikinciUyari && m.durum === 'saplandi') d.mv.son = true;
      if (d.mv.izle) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await bekle('d.mv.son', null, 6);
  await sn(0.1);
  const r = await ev(() => { const d = window.__d; d.mv.izle = false; return { ...d.mv, toplam: window.efekt.cikan.yereVurmaToz - d.mv.cikan0 }; });
  yaz(40, 'Malgun çift yere vurma: ikinci uyarıda toz yok, son vuruşta toz (Kart 15, E.2)', r.ikinciUyari && r.cikanIlk === 0 && r.tozIkinci === 0 && r.toplam > 0,
    `ikinci uyarı ${r.ikinciUyari ? 'geldi' : 'gelmedi'}, ilk vuruşta toz ${r.cikanIlk ?? '—'}, ikinci uyarıda ekranda toz ${r.tozIkinci}, son vuruşta toz ${r.toplam} kez`);
}


// ---------------------------------------------------------------- 41–48. Sarı-Bel (Kart 17)
// Deneme alanının 40 maddesinden sonra koşar: panelden dokunarak Sarı-Bel'e geçilir (sayfa o bölümle yeniden açılır).
const SB = { yuruSn: 150, kovalaSn: 30, butceYerleri: [[-28, 36], [8, 10], [0, -6], [20, -10], [45, -16], [20, -22], [-5, -28], [20, -34], [48, -34]] };
async function sbAcilis() {
  await ev(() => document.getElementById('panel').hidden).then(async (gizli) => { if (gizli) await tikla('#bilgi'); });
  await tikla('#panel [data-sekme="sahne"]', 'Sahne'); // Kart 23
  await p.locator('#panel button[data-bolum="saribel"]').tap(); // dokunmatik (fare değil)
  await p.waitForURL(/bolum=saribel/, { timeout: 30000 });
  const t0 = Date.now();
  let hazir = false;
  while (!hazir && Date.now() - t0 < 120000) {
    hazir = await ev(() => { if (window.__adim) window.__adim(1); return window.oyun?.model?.hazir === true && !!window.bolum; }).catch(() => false);
    if (!hazir) await uyu(20);
  }
  if (!hazir) { yaz(41, 'Sarı-Bel: panelden dokunarak seçim, yükleme, K1\'de başlangıç', false, 'Sarı-Bel 120 sn içinde yüklenmedi'); return false; }
  await izleyiciKur();
  await ev((dt) => { window.__d.kare = dt; }, DT);
  await sn(1.5);
  const r = await ev(() => {
    const o = window.oyun, b = window.bolum, k = b.harita.KAYIT_NOKTALARI.K1, pp = o.govde.position;
    return { kn: b.kayitNoktasi, uzak: Math.hypot(pp.x - k.x, pp.z - k.z), yFark: Math.abs(pp.y - b.harita.zeminY(pp.x, pp.z)), kukla: o.savas.hedefler.filter((h) => o.savas.kuklalar.includes(h)).length, patron: o.malgun === null && o.kocacas === null && o.albarsti === null, dusman: [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar].length };
  });
  const ok = r.kn === 'K1' && r.uzak < 1 && r.yFark < 0.05 && r.kukla === 0 && r.patron && r.dusman === 10 && hatalar.length === 0;
  yaz(41, 'Sarı-Bel: panelden dokunarak seçim, yükleme, K1\'de başlangıç (a)', ok,
    `kayıt ${r.kn}, K1'e ${r.uzak.toFixed(2)} m, yerden ${r.yFark.toFixed(3)} m, ${r.dusman} düşman (10), kukla ${r.kukla}, patron yok: ${r.patron}${hatalar.length ? ' · hata: ' + hatalar[0] : ''}`);
  return true;
}
/** Otomatik yürüyüş: yol düğümlerini sırayla izler (kamera göre çubuk). Her kare yerden yükseklik ve alan dışı sayılır. */
function yuruKur(dovus = false) {
  return ev((dovus) => {
    const o = window.oyun, k = window.kontrol, h = window.bolum.harita;
    const y = (window.__yuru = { i: 1, aktif: true, yFark: 0, disari: 0, kare: 0, enUzunDur: 0, dur: 0, son: null, vardi: false, yenilen: 0 });
    const yakin = new Map();
    const f = () => {
      if (!y.aktif) { k.hareket.x = k.hareket.y = 0; return; }
      const pp = o.govde.position;
      if (dovus) {
        // Dövüş taklidi: 4,5 m içinde (aynı kolda) düşman varsa durur; orada 1,5 sn kalan düşman yenilir (saldırısı sayılmış olur).
        let durak = false;
        for (const d of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]) {
          if (!d.canli) continue;
          if (Math.abs(d.konum.y - pp.y) > 3) continue; // başka koldaki düşman dövüşülemez
          const u = Math.hypot(d.konum.x - pp.x, d.konum.z - pp.z);
          if (u < 4.5) durak = true;
          const t = u < 4.5 ? (yakin.get(d) ?? 0) + window.__d.kare : 0;
          yakin.set(d, t);
          if (t >= 1.5) { d.bitir({ x: 0, y: 1 }); y.yenilen++; }
        }
        if (durak) { k.hareket.x = k.hareket.y = 0; y.son = null; y.kare++; requestAnimationFrame(f); return; }
      }
      const t = h.YOL[Math.min(y.i, h.YOL.length - 1)];
      const dx = t.x - pp.x, dz = t.z - pp.z, d = Math.hypot(dx, dz);
      if (d < 1.5 && y.i < h.YOL.length - 1) y.i++;
      const a = o.kamYaw, ux = dx / (d || 1), uz = dz / (d || 1);
      k.hareket.y = -Math.sin(a) * ux - Math.cos(a) * uz;
      k.hareket.x = Math.cos(a) * ux - Math.sin(a) * uz;
      y.kare++;
      y.yFark = Math.max(y.yFark, Math.abs(pp.y - h.zeminY(pp.x, pp.z)));
      if (!h.icinde(pp.x, pp.z, -0.05)) y.disari++;
      if (y.son && Math.hypot(pp.x - y.son.x, pp.z - y.son.z) < 0.01) { y.dur++; y.enUzunDur = Math.max(y.enUzunDur, y.dur); } else y.dur = 0;
      y.son = { x: pp.x, z: pp.z };
      if (window.bolum.kayitNoktasi === 'K2') y.vardi = true;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, dovus);
}
/** Sarı-Bel temiz başlangıç: K1'den, bütün düşmanlar dirilir. */
async function sbTemiz() { await ev(() => { window.bolum.kayitNoktasi = 'K1'; }); await temiz(); }
async function sbYuruyus() {
  // (b) Düşmanlar ölü (yalnız yol denenir): K1'den K2'ye yürüyerek varır, zeminde kalır, alan dışına çıkmaz.
  await ev(() => { const o = window.oyun; for (const d of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]) if (d.canli) d.bitir({ x: 0, y: 1 }); o.konumKoy(window.bolum.dogusYeri()); });
  await sn(0.5);
  await yuruKur();
  const vardi = await bekle('window.__yuru.vardi', null, SB.yuruSn);
  const r = await ev(() => { const y = window.__yuru; y.aktif = false; return { ...y, son: null, p: window.oyun.konumAl(), yazi: window.oyun.savunma.son }; });
  await sn(0.2);
  yaz(42, 'Sarı-Bel: K1 → K2 otomatik yürüyüş, zeminY\'de kalır, düşmez (b)', vardi && r.yFark < 0.05 && r.disari === 0 && r.enUzunDur < 30,
    `${vardi ? 'K2\'ye vardı' : 'varamadı'} (${(r.kare * DT).toFixed(1)} sn), yerden en çok ${r.yFark.toFixed(3)} m, alan dışı ${r.disari} kare, en uzun takılma ${r.enUzunDur} kare, son yer ${r.p.x.toFixed(1)}, ${r.p.z.toFixed(1)}`);
}
async function sbKovalama() {
  // (c) Rampadaki düşmanlar oyuncuyu yol boyunca izler: kıvrımı dolaşır, alan dışına çıkmaz, yerde kalır, takılmaz.
  // Oyuncu grubun 18 m içinde (peşi bırakma sınırı, Kart 17 geri dönüşü) ama arada kıvrım ya da yamaç var.
  const sonuc = [];
  for (const [ad, grup, ox, oz] of [['R1 (kıvrım 1 → kol 2)', 'R1 yağmacı', 33, -22], ['R2 (kıvrım 2 → kol 3)', 'R2 yağmacı', 8, -34], ['R1 (kıvrım 1 → kol 1)', 'R1 yağmacı', 30, -10]]) {
    await sbTemiz();
    await ev(({ grup, ox, oz }) => {
      const o = window.oyun;
      window.bolum.kayitNoktasi = 'K1';
      o.konumKoy({ x: ox, z: oz, yon: 0 });
      for (const d of [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar]) if (!d.ad.startsWith(grup) && d.canli) d.bitir({ x: 0, y: 1 });
      const h = window.bolum.harita;
      const z = (window.__kov = { disari: 0, yFark: 0, enYakin: Infinity, ilk: Infinity, kare: 0 });
      const f = () => {
        const pp = o.govde.position;
        for (const d of o.yagmacilar) {
          if (!d.canli || !d.ad.startsWith(grup)) continue;
          d.uyandir();
          const k = d.konum;
          if (!h.icinde(k.x, k.z, -0.05)) z.disari++;
          z.yFark = Math.max(z.yFark, Math.abs(k.y - h.zeminY(k.x, k.z)));
          const u = Math.hypot(k.x - pp.x, k.z - pp.z);
          z.enYakin = Math.min(z.enYakin, u);
        }
        z.kare++;
        if (z.enYakin < 2.6 && z.ilk === Infinity) z.ilk = z.kare;
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }, { grup, ox, oz });
    await bekle('window.__kov.enYakin < 2.6', null, SB.kovalaSn);
    const r = await ev(() => ({ ...window.__kov, durum: window.oyun.yagmacilar.filter((d) => d.canli && d.ad.startsWith('R')).map((d) => `${d.ad.slice(-1)}:${d.durum}@${d.konum.x.toFixed(0)},${d.konum.z.toFixed(0)}`).join(' ') }));
    if (process.env.DENEME_AYRINTI) console.log('  kovalama', ad, r);
    sonuc.push({ ad, ...r, sn: r.ilk === Infinity ? null : r.ilk * DT });
  }
  const ok = sonuc.every((r) => r.sn !== null && r.disari === 0 && r.yFark < 0.05);
  yaz(43, 'Sarı-Bel: rampadaki düşmanlar yolda kalır, yamaçtan düşmez, kıvrımda takılmaz (c)', ok,
    sonuc.map((r) => `${r.ad}: ${r.sn === null ? `varamadı (en yakın ${r.enYakin.toFixed(1)} m; ${r.durum})` : r.sn.toFixed(1) + ' sn\'de oyuncuya vardı'}, alan dışı ${r.disari}, yerden ${r.yFark.toFixed(3)} m`).join(' · '));
}
async function sbE3() {
  // (d) Düşmanlar canlı, K1'den K2'ye yürüyüş; dövüş taklidi: yanına gelen düşmanla durur, 1,5 sn sonra yener (canı korunur).
  // Ekranda ≤6 düşman, ≤2 saldıran.
  await sbTemiz();
  await ev(() => { window.bolum.kayitNoktasi = 'K1'; window.oyun.yenidenBasla(); const d = window.__d; d.enCokSaldiran = 0; d.enCokEkranda = 0; });
  await yuruKur(true);
  const vardi = await bekle('window.__yuru.vardi', null, SB.yuruSn + 60);
  const r = await ev(() => { window.__yuru.aktif = false; return { s: window.__d.enCokSaldiran, e: window.__d.enCokEkranda, r3: window.bolum.r3Uyanik, sn: window.__yuru.kare, yenilen: window.__yuru.yenilen, p: window.oyun.konumAl(), kalan: [...window.oyun.yagmacilar, ...window.oyun.suru.kurtlar, ...window.oyun.kalkanlilar, ...window.oyun.uzakcilar].filter((d) => d.canli).map((d) => `${d.ad}@${d.konum.x.toFixed(0)},${d.konum.z.toFixed(0)}`).join(' ') }; });
  await sn(0.2);
  yaz(44, 'Sarı-Bel: düşmanlar canlıyken yürüyüş: ekranda ≤6 düşman, ≤2 saldıran (d, E.3)', r.e <= 6 && r.s <= 2,
    `ekranda en çok ${r.e}, saldıran en çok ${r.s}, yenilen ${r.yenilen}; ${vardi ? 'K2\'ye vardı' : `K2'ye varamadı (son yer ${r.p.x.toFixed(0)},${r.p.z.toFixed(0)}; ayakta: ${r.kalan})`} (${(r.sn * DT).toFixed(0)} sn), R3 ${r.r3 ? 'uyandı' : 'uykuda'}`);
}
/** İzleyicinin E.3 ekran sayımının aynısı; en kalabalık anda kimlerin ekranda olduğunu yazar (yalnız tanı için). */
function ekranIzle() {
  return ev(() => {
    const o = window.oyun, z = (window.__ekran = { en: 0, an: null });
    const v = o.kamera.position.clone();
    const f = () => {
      const pp = o.govde.position;
      const l = [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar].filter((y) => {
        if (!y.canli || y.konum.distanceTo(pp) > 40) return false;
        const q = v.copy(y.konum).setY(y.konum.y + 1).project(o.kamera);
        return q.z < 1 && Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1;
      });
      if (l.length > z.en) { z.en = l.length; z.an = { oyuncu: `${pp.x.toFixed(0)},${pp.z.toFixed(0)},y${pp.y.toFixed(0)}`, dusman: l.map((y) => `${y.ad}:${y.durum}@${y.konum.x.toFixed(0)},${y.konum.z.toFixed(0)},y${y.konum.y.toFixed(0)}`) }; }
      if (window.__yuru?.aktif) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}
async function sbKosu() {
  // Ana sayfa (Kart 17 geri dönüşü): dövüşmeden koşup geçerken de ekranda ≤6 düşman, ≤2 saldıran; peşte ≤4 (savaş tasarımcısı).
  await sbTemiz();
  await ev(() => { const d = window.__d; d.enCokSaldiran = 0; d.enCokEkranda = 0; window.bolum.enCokPeste = 0; });
  await yuruKur(false);
  await ekranIzle();
  const vardi = await bekle('window.__yuru.vardi', null, SB.yuruSn + 60);
  const r = await ev(() => { window.__yuru.aktif = false; return { s: window.__d.enCokSaldiran, e: window.__d.enCokEkranda, peste: window.bolum.enCokPeste, sn: window.__yuru.kare, an: window.__ekran.an }; });
  if (process.env.DENEME_AYRINTI) console.log('  koşu en kalabalık an:', r.an);
  await sn(0.2);
    yaz(47, 'Sarı-Bel: dövüşmeden koşu: ekranda ≤6 düşman, ≤2 saldıran, peşte ≤4 (E.3, ana sayfa)', r.e <= 6 && r.s <= 2 && r.peste <= 4,
    `peşte en çok ${r.peste}, ekranda en çok ${r.e}, saldıran en çok ${r.s}; ${vardi ? 'K2\'ye vardı' : 'K2\'ye varamadı'} (${(r.sn * DT).toFixed(0)} sn)`);
}
async function sbK2Dogus() {
  // Ana sayfa kararı: K2'den yeniden doğuşta öldürülen düşmanlar dirilmez; K1'den doğuşta hepsi dirilir.
  await sbTemiz();
  const r = await ev(() => {
    const o = window.oyun, b = window.bolum;
    const hepsi = () => [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar];
    const olen = hepsi().filter((d) => d.ad.startsWith('R1') || d.ad.startsWith('R2 yağ') || d.ad.includes('kurt') || d.ad === 'boz önder');
    for (const d of olen) d.bitir({ x: 0, y: 1 });
    b.kayitNoktasi = 'K2';
    o.yenidenBasla(); // düşüş sonrası yeniden başlama ile aynı yol
    const k2 = b.harita.KAYIT_NOKTALARI.K2, pp = o.govde.position;
    const k2Sonra = { yer: Math.hypot(pp.x - k2.x, pp.z - k2.z), dirilen: olen.filter((d) => d.canli).length, canli: hepsi().filter((d) => d.canli).length, olen: olen.length };
    b.kayitNoktasi = 'K1';
    o.yenidenBasla();
    return { ...k2Sonra, k1Canli: hepsi().filter((d) => d.canli).length, toplam: hepsi().length };
  });
  yaz(48, 'Sarı-Bel: K2\'den doğuşta öldürülen düşmanlar dirilmez, K1\'den hepsi dirilir (ana sayfa kararı)', r.yer < 1 && r.dirilen === 0 && r.canli === r.toplam - r.olen && r.k1Canli === r.toplam,
    `K2: doğuş yerine ${r.yer.toFixed(2)} m, ${r.olen} ölüden dirilen ${r.dirilen}, ayakta ${r.canli}/${r.toplam}; K1: ayakta ${r.k1Canli}/${r.toplam}`);
}
async function sbButce() {
  // (e) Parça 1'in her bölgesinde birer kare (her kare çizilir): çizim çağrısı ve üçgen E.1 içinde.
  await sbTemiz();
  await ev(() => { window.__ciz = true; const d = window.__d; d.enCokCagri = 0; d.enCokUcgen = 0; });
  for (const [x, z] of SB.butceYerleri) { await konum(x, z, Math.PI); await sn(0.3); await konum(x, z, 0); await sn(0.3); }
  await ev(() => { window.__ciz = false; });
  const r = await ev(() => ({ c: window.__d.enCokCagri, t: window.__d.enCokUcgen }));
  yaz(45, `Sarı-Bel Parça 1 bütçe (çizim ≤ ${BUTCE.cagri}, üçgen ≤ ${BUTCE.ucgen.toLocaleString('tr-TR')}, E.1) (e)`, r.c <= BUTCE.cagri && r.t <= BUTCE.ucgen,
    `en çok ${r.c} çağrı, ${r.t.toLocaleString('tr-TR')} üçgen (gölge geçişi dahil; FPS iPhone'da ölçülür)`);
}
async function sbGizliParca() {
  // Gizli yer yer tutucu yazısı, K2 kayıt + "Parça 2 yapımda", en çok 2 parça kuralı.
  await sbTemiz();
  const g = await ev(() => { const b = window.bolum, gi = b.harita.GIZLI_YERLER[0]; b.buluntular.length = 0; window.oyun.konumKoy({ x: gi.x + 1, z: gi.z, yon: 0 }); return gi.ad; });
  await sn(0.5);
  const r1 = await ev(() => ({ b: [...window.bolum.buluntular], yazi: window.oyun.savunma.son }));
  await ev(() => { const b = window.bolum; b.kayitNoktasi = 'K1'; const k = b.harita.KAYIT_NOKTALARI.K2; window.oyun.konumKoy({ x: k.x - 2, z: k.z, yon: 0 }); });
  await sn(0.5);
  const r2 = await ev(() => { const b = window.bolum; const once = { kn: b.kayitNoktasi, sayi: b.parcalar.sayi, iki: b.parcalar.yukluMu(2) }; b.parcalar.yuklendi(3); return { ...once, sonra: b.parcalar.sayi, atilan: [...b.parcalar.atilan] }; });
  const ok = r1.b.includes(g) && r2.kn === 'K2' && r2.sayi === 2 && r2.iki && r2.sonra === 2 && r2.atilan.includes(1);
  yaz(46, 'Sarı-Bel: gizli yer yazısı, K2 kayıt ve "Parça 2 yapımda", en çok 2 parça', ok,
    `bulunan ${r1.b.join(',') || 'yok'}; K2: kayıt ${r2.kn}, yüklü ${r2.sayi} (Parça 2 ${r2.iki ? 'var' : 'yok'}); Parça 3 gelince yüklü ${r2.sonra}, atılan ${r2.atilan.join(',')}`);
}

// ---------------------------------------------------------------- 49–58. Sarı-Bel Parça 2 (Kart 18)
const SB2 = {
  sirt: [[48, -34], [60, -38], [80, -50], [87, -57], [100, -52], [122, -54], [142, -48], [144, -47]],
  dere: [[48, -34], [60, -38], [88, -40], [100, -29], [114, -27], [130, -30], [142, -46], [144, -47]],
  gecis: [[48, -34], [60, -38], [88, -40], [100, -29], [112, -27.5], [100, -29], [88, -40], [80, -50], [87, -57], [100, -52], [122, -54], [142, -48], [144, -47]],
  butce12: [[48, -34], [62, -44], [74, -48], [86, -44]],
  butce2: [[100, -52], [118, -53], [136, -50], [104, -29], [120, -27], [143, -47], [132, -21]],
};
const dusmanlarIfade = 'window.bolum.dusmanlar';
/** Sarı-Bel'de K2'den başlangıç: Parça 2 yüklü (düşmanları kurulu); ara sahne görülmüş sayılır (istenirse). */
async function sb2Hazir(araGoruldu = true) {
  await sbTemiz();
  await ev((g) => { const b = window.bolum; b.kayitNoktasi = 'K2'; b.gorulen = g ? ['Beejin'] : []; window.oyun.yenidenBasla(); }, araGoruldu);
  await sn(0.5);
}
/** Otomatik yürüyüş, verilen noktalar boyunca (kamera göre çubuk). Kemik boğazı girişine varınca durur. dovus: yuruKur'daki taklit. */
function yuruNokta(noktalar, dovus = false, arenaya = false) {
  return ev(({ noktalar, dovus, arenaya }) => {
    const o = window.oyun, k = window.kontrol, b = window.bolum, h = b.harita;
    const y = (window.__yuru = { i: 1, aktif: true, yFark: 0, disari: 0, kare: 0, enUzunDur: 0, dur: 0, son: null, vardi: false, yenilen: 0 });
    const yakin = new Map();
    const J = h.KEMIK_GIRISI;
    const f = () => {
      if (!y.aktif) { k.hareket.x = k.hareket.y = 0; return; }
      const pp = o.govde.position;
      if (dovus) {
        let durak = false;
        for (const d of b.dusmanlar) {
          if (!d.canli) continue;
          if (Math.abs(d.konum.y - pp.y) > 3) continue;
          const u = Math.hypot(d.konum.x - pp.x, d.konum.z - pp.z);
          if (u < 4.5) durak = true;
          const t = u < 4.5 ? (yakin.get(d) ?? 0) + window.__d.kare : 0;
          yakin.set(d, t);
          if (t >= 1.5) { d.bitir({ x: 0, y: 1 }); y.yenilen++; }
        }
        if (durak) { k.hareket.x = k.hareket.y = 0; y.son = null; y.kare++; requestAnimationFrame(f); return; }
      }
      const t = noktalar[Math.min(y.i, noktalar.length - 1)];
      const dx = t[0] - pp.x, dz = t[1] - pp.z, d = Math.hypot(dx, dz);
      if (d < 1.5 && y.i < noktalar.length - 1) y.i++;
      const a = o.kamYaw, ux = dx / (d || 1), uz = dz / (d || 1);
      k.hareket.y = -Math.sin(a) * ux - Math.cos(a) * uz;
      k.hareket.x = Math.cos(a) * ux - Math.sin(a) * uz;
      y.kare++;
      y.yFark = Math.max(y.yFark, Math.abs(pp.y - h.zeminY(pp.x, pp.z)));
      if (!h.icinde(pp.x, pp.z, -0.05)) y.disari++;
      if (y.son && Math.hypot(pp.x - y.son.x, pp.z - y.son.z) < 0.01) { y.dur++; y.enUzunDur = Math.max(y.enUzunDur, y.dur); } else y.dur = 0;
      y.son = { x: pp.x, z: pp.z };
      if (arenaya ? h.arenada(pp.x, pp.z) && pp.z < h.ARENA_KAPI.z - 1.5 : y.i === noktalar.length - 1 && pp.x >= J.x1 && pp.x <= J.x2 && pp.z >= J.z1 && pp.z <= J.z2) y.vardi = true; // Kart 19: arenaya varış
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }, { noktalar, dovus, arenaya });
}
async function yuruBitir() {
  const r = await ev(() => { const y = window.__yuru; y.aktif = false; return { ...y, son: null, p: window.oyun.konumAl() }; });
  await sn(0.2);
  return r;
}
const olduR = () => ev((i) => { for (const d of eval(i)) if (d.canli && !d.patron) d.bitir({ x: 0, y: 1 }); }, dusmanlarIfade); // Kart 19: patron (Malgun) hariç

async function sb2Parca() {
  // (a) K2'de Parça 2 yüklenir; Parça 2 tamamen içerideyken (x > 90) Parça 1 atılır; geri dönünce yeniden kurulur; ≤2 parça.
  // Teknik sanatçı: "at → yeniden kur" döngüsü 5 kez; geometri ve doku sayısı artmamalı (sızıntı yok).
  await sbTemiz();
  const k2 = await ev(() => { const b = window.bolum, k = b.harita.KAYIT_NOKTALARI.K2; window.oyun.konumKoy({ x: k.x - 1, z: k.z, yon: 0 }); return 0; });
  await sn(1);
  const r1 = await ev(() => { const b = window.bolum; return { iki: b.parcalar.yukluMu(2), bir: b.parcalar.yukluMu(1), sayi: b.parcalar.sayi, dusman2: b.dusmanlar.length }; });
  let enCok = 0;
  const bellek = [];
  for (let i = 0; i < 5; i++) {
    await konum(100, -52, 1.6); await sn(0.5);
    const a = await ev(() => { const b = window.bolum, s = window.oyun.kamera.parent ?? null; let p1 = false; window.oyun.govde.parent.traverse((o) => { if (o.name === 'Parça 1') p1 = true; }); return { sayi: b.parcalar.sayi, bir: b.parcalar.yukluMu(1), p1Sahnede: p1, yagmaciSahnede: !!window.oyun.yagmacilar[0].grup.parent }; });
    await konum(60, -40, -1.6); await sn(0.5);
    const g = await ev(() => { const b = window.bolum, m = window.cizer.info.memory; return { sayi: b.parcalar.sayi, bir: b.parcalar.yukluMu(1), bekleyen: b.parcalar.bekleyen, geo: m.geometries, doku: m.textures, yagmaciSahnede: !!window.oyun.yagmacilar[0].grup.parent }; });
    enCok = Math.max(enCok, a.sayi, g.sayi);
    bellek.push({ a, g });
  }
  const atilan = await ev(() => window.bolum.parcalar.atilan.filter((x) => x === 1).length);
  const ilk = bellek[1].g, son = bellek[4].g;
  const ok = r1.iki && r1.sayi <= 2 && r1.dusman2 === 15 && bellek.every(({ a, g }) => !a.bir && !a.p1Sahnede && !a.yagmaciSahnede && g.bir && g.yagmaciSahnede) && enCok <= 2 && atilan >= 5 && son.geo <= ilk.geo && son.doku <= ilk.doku;
  yaz(49, 'Sarı-Bel Parça 2: K2\'de yüklenir, sonra Parça 1 atılır ve geri dönünce kurulur; ≤2 parça; sızıntı yok (a)', ok,
    `K2: Parça 2 ${r1.iki ? 'yüklü' : 'yok'}, yüklü ${r1.sayi}, düşman ${r1.dusman2} (10+5); 5 döngü: en çok ${enCok} parça, Parça 1 ${atilan} kez atıldı; geometri ${ilk.geo}→${son.geo}, doku ${ilk.doku}→${son.doku}`);
}

async function sb2AraSahne() {
  // (b) İlk girişte oynar: düşmanlar donar, denetim kapalı; dokununca (tap) atlanır; ikinci girişte, doğuştan sonra ve
  // kayıttan sonra (sayfa yeniden açılınca) oynamaz. En sonda koşar (sayfayı yeniden açar).
  await sb2Hazir(false);
  await konum(84, -48, 0); await sn(0.3);
  // Ana sayfa (#104): Beejin katmanı ara sahneden önce görünmez.
  const onceBeejin = await ev(() => window.bolum.sahne.beejin.visible);
  await ev(() => window.oyun.konumKoy({ x: 87, z: -56.5, yon: 1.2 }));
  await sn(0.4);
  const r1 = await ev(() => { const b = window.bolum, g = b.gozculer[0]; window.__ara = { gx: g.konum.x, gz: g.konum.z, px: window.oyun.govde.position.x, pz: window.oyun.govde.position.z }; window.kontrol.hareket.y = 1; return { etkin: b.araSahne.etkin, sayi: b.araSahneSayisi, katman: document.getElementById('arasahne').style.display }; });
  await sn(1.5);
  const r2 = await ev(() => { const b = window.bolum, g = b.gozculer[0], a = window.__ara, pp = window.oyun.govde.position; window.kontrol.hareket.y = 0; return { beejin: b.sahne.beejin.visible, donuk: Math.hypot(g.konum.x - a.gx, g.konum.z - a.gz), oyuncu: Math.hypot(pp.x - a.px, pp.z - a.pz), w: b.araSahne.w, etkin: b.araSahne.etkin }; });
  // Dokunmatik atlama: ekranın ortasına CDP dokunuşu (fare değil).
  const gi = await ev(() => window.__girdi);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 437, y: 200, id: 5 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await girdiBekle(gi + 2);
  await sn(0.6);
  const r3 = await ev(() => { const b = window.bolum; return { etkin: b.araSahne.etkin, atlandi: b.araSahne.atlandi, katman: document.getElementById('arasahne').style.display, gorulen: [...b.gorulen] }; });
  // İkinci giriş ve doğuştan sonra.
  await konum(80, -45, 0); await sn(0.5);
  const sonraBeejin = await ev(() => window.bolum.sahne.beejin.visible);
  await konum(87, -56.5, 1.2); await sn(0.5);
  const ikinci = await ev(() => ({ etkin: window.bolum.araSahne.etkin, sayi: window.bolum.araSahneSayisi }));
  await ev(() => window.oyun.yenidenBasla()); await sn(0.3);
  await konum(87, -56.5, 1.2); await sn(0.5);
  const dogus = await ev(() => ({ etkin: window.bolum.araSahne.etkin, sayi: window.bolum.araSahneSayisi }));
  // Kayıttan sonra: sayfa yeniden açılır (Sarı-Bel saklı seçim), kayıt yüklenir.
  await sn(1);
  await p.reload();
  const t0 = Date.now();
  let hazir = false;
  while (!hazir && Date.now() - t0 < 120000) {
    hazir = await ev(() => { if (window.__adim) window.__adim(1); return window.oyun?.model?.hazir === true && !!window.bolum; }).catch(() => false);
    if (!hazir) await uyu(20);
  }
  await izleyiciKur();
  await ev((dt) => { window.__d.kare = dt; }, DT);
  await sn(1.5);
  await konum(87, -56.5, 1.2); await sn(0.5);
  const kayit = hazir ? await ev(() => ({ etkin: window.bolum.araSahne.etkin, sayi: window.bolum.araSahneSayisi, gorulen: [...window.bolum.gorulen], kn: window.bolum.kayitNoktasi })) : null;
  const ok = !onceBeejin && r2.beejin && sonraBeejin && r1.etkin && r1.sayi === 1 && r1.katman === 'block' && r2.donuk < 0.01 && r2.oyuncu < 0.01 && r2.etkin && !r3.etkin && r3.atlandi && r3.katman === 'none' && r3.gorulen.includes('Beejin')
    && !ikinci.etkin && ikinci.sayi === 1 && !dogus.etkin && dogus.sayi === 1 && !!kayit && !kayit.etkin && kayit.sayi === 0 && kayit.gorulen.includes('Beejin');
  yaz(50, 'Sarı-Bel ara sahne: Beejin ondan önce görünmez; ilk girişte oynar, dokununca (tap) atlanır, ikinci girişte / doğuştan / kayıttan sonra oynamaz (b)', ok,
    `Beejin katmanı: ara sahneden önce ${onceBeejin ? 'görünür' : 'gizli'}, ara sahnede ${r2.beejin ? 'görünür' : 'gizli'}, sonra ${sonraBeejin ? 'görünür' : 'gizli'}; ilk giriş: ${r1.etkin ? 'oynadı' : 'oynamadı'}; 1,5 sn'de gözcü ${r2.donuk.toFixed(3)} m, oyuncu ${r2.oyuncu.toFixed(3)} m kıpırdadı (donuk); dokununca ${r3.etkin ? 'sürüyor' : 'atlandı'}; ikinci giriş ${ikinci.etkin ? 'oynadı' : 'oynamadı'}, doğuştan sonra ${dogus.etkin ? 'oynadı' : 'oynamadı'}; yeniden açılış: ${kayit ? `kayıt ${kayit.kn}, görülen ${kayit.gorulen.join(',')}, ${kayit.etkin ? 'oynadı' : 'oynamadı'}` : 'açılmadı'}`);
}

async function sb2Yuruyus() {
  // (c) K2'den kemik boğazı girişine iki yoldan da yürüyerek varır (düşmanlar ölü), zeminY'de kalır, alan dışına çıkmaz.
  const sonuc = [];
  for (const [ad, rota] of [['açık sırt', SB2.sirt], ['otlu dere', SB2.dere]]) {
    await sb2Hazir(true);
    await olduR();
    await yuruNokta(rota);
    const vardi = await bekle('window.__yuru.vardi', null, 120);
    const r = await yuruBitir();
    sonuc.push({ ad, vardi, ...r });
  }
  const ok = sonuc.every((r) => r.vardi && r.yFark < 0.05 && r.disari === 0 && r.enUzunDur < 30);
  yaz(51, 'Sarı-Bel Parça 2: K2 → kemik boğazı iki yoldan yürüyerek, zeminY\'de, düşmeden (c)', ok,
    sonuc.map((r) => `${r.ad}: ${r.vardi ? 'vardı' : `varamadı (${r.p.x.toFixed(0)},${r.p.z.toFixed(0)})`} ${(r.kare * DT).toFixed(1)} sn, yerden ${r.yFark.toFixed(3)} m, alan dışı ${r.disari}, takılma ${r.enUzunDur}`).join(' · '));
}

async function sb2YoldaKalir() {
  // (d) Gözcüler (devriye + yamaçtaki bir yeri arama) ve dere kurtları (kovalama) yolda kalır, yamaçtan düşmez.
  await sb2Hazir(true);
  await konum(103, -21.5, 1.6); // dere düzlüğü, otsuz: kurtlar kokuyu alır (rüzgâr doğuya)
  await ev(() => {
    const b = window.bolum, h = b.harita;
    b.gozculer[0].boruDuydu({ x: 108, y: 22, z: -38 }); // sırtla dere arasındaki yamaç (yürünemez)
    b.gozculer[1].boruDuydu({ x: 128, y: 22, z: -40 });
    const z = (window.__yk = { disari: 0, yFark: 0, kare: 0, kurtDurum: new Set(), gozDurum: new Set() });
    const f = () => {
      for (const d of b.dusmanlar) {
        if (!d.canli || !(d.ad.startsWith('S gözcü') || d.ad.startsWith('dere'))) continue;
        const k = d.konum;
        if (!h.icinde(k.x, k.z, -0.05)) z.disari++;
        z.yFark = Math.max(z.yFark, Math.abs(k.y - h.zeminY(k.x, k.z)));
        (d.ad.startsWith('dere') ? z.kurtDurum : z.gozDurum).add(d.durum);
      }
      z.kare++;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await sn(8);
  await konum(122, -33, 1.6); // oyuncu dere düzlüğünde koşar gibi yer değiştirir: kurtlar izler
  await sn(10);
  await konum(144, -47, 1.6); // bölge dışı: bırakıp nöbete dönerler, gözcüler devriyeye
  await sn(12);
  const r = await ev(() => ({ ...window.__yk, kurtDurum: [...window.__yk.kurtDurum].join(','), gozDurum: [...window.__yk.gozDurum].join(',') }));
  const kovaladi = /saldir|yaklas|kos|cember|uyari|atil|farkEtti|kovala/.test(r.kurtDurum);
  const aradi = r.gozDurum.includes('ariyor');
  yaz(52, 'Sarı-Bel Parça 2: gözcüler ve kurtlar yolda kalır, yamaçtan düşmez (d)', r.disari === 0 && r.yFark < 0.05 && kovaladi && aradi,
    `alan dışı ${r.disari} kare, yerden en çok ${r.yFark.toFixed(3)} m (${(r.kare * DT).toFixed(0)} sn); kurt durumları: ${r.kurtDurum}; gözcü durumları: ${r.gozDurum}`);
}

async function sb2Balbal() {
  // (e) Hiçbir düşman balbal düzlüğüne girmez (peşte bile); balbal vurulmaz (hedef değil, kıvılcım yok), üstüne çıkılmaz.
  await sb2Hazir(true);
  await ev(() => {
    const b = window.bolum, h = b.harita;
    const z = (window.__bb = { giren: 0, enYakin: Infinity, kare: 0 });
    const f = () => {
      for (const d of b.dusmanlar) {
        if (!d.canli) continue;
        if (h.korunakta(d.konum.x, d.konum.z)) z.giren++;
        for (const [bx, bz] of h.BALBALLAR) z.enYakin = Math.min(z.enYakin, Math.hypot(d.konum.x - bx, d.konum.z - bz));
      }
      z.kare++;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  // 1) R3 kalkanlı peşte: K2'de fark eder, oyuncu düzlüğe kaçar.
  await konum(40, -34, -1.6); await sn(3);
  const kalkanliPeste = await ev(() => window.oyun.kalkanlilar[0].durum);
  await konum(62, -42, 1.6); await sn(8);
  const kalkanliSonra = await ev(() => window.oyun.kalkanlilar[0].durum);
  // 2) Dere kurtları peşte: oyuncu dereden düzlüğe.
  await konum(103, -21.5, 1.6); await sn(4);
  const kurtPeste = await ev(() => window.bolum.dusmanlar.filter((d) => d.ad.startsWith('dere')).map((d) => d.durum).join(','));
  await konum(64, -44, 1.6); await sn(8);
  // 3) Gözcü düzlükteki bir yeri arar.
  await ev(() => window.bolum.gozculer[0].boruDuydu({ x: 70, y: 24, z: -45 }));
  await sn(10);
  // Balbal: hedef değil; vurulunca kıvılcım yok; üstüne çıkılmaz (doğudan 2 sn itilir).
  const [bx, bz] = await ev(() => window.bolum.harita.BALBALLAR[0]);
  await konum(bx + 1.1, bz, -Math.PI / 2);
  await sn(0.3);
  const kiv0 = await ev(() => window.efekt.cikan.kivilcim);
  for (let i = 0; i < 3; i++) { await dokun('.tus-vurus'); await sn(0.7); }
  const vurus = await ev(({ bx, bz }) => ({ kiv: window.efekt.cikan.kivilcim, hedef: window.oyun.savas.hedefler.filter((h) => Math.hypot(h.konum.x - bx, h.konum.z - bz) < 1.5).length }), { bx, bz });
  await ev(() => { window.kontrol.hareket.y = 1; });
  await konum(bx + 1.5, bz, -Math.PI / 2);
  await sn(2);
  const ust = await ev(({ bx, bz }) => { window.kontrol.hareket.y = 0; const pp = window.oyun.govde.position; return { u: Math.hypot(pp.x - bx, pp.z - bz), y: pp.y, zy: window.bolum.harita.zeminY(pp.x, pp.z) }; }, { bx, bz });
  const r = await ev(() => window.__bb);
  // Kart 18 madde 2: düşmanların nöbet/devriye yerleri balbal sırasına ≥30 m.
  const nobet = await ev(() => { const b = window.bolum, h = b.harita; let en = Infinity; for (const d of b.dusmanlar) { const y = [d.ev, d.a, d.b].filter(Boolean); for (const p of y) for (const [bx, bz] of h.BALBALLAR) en = Math.min(en, Math.hypot(p.x - bx, p.z - bz)); } return en; });
  const ok = nobet >= 30 && r.giren === 0 && r.enYakin >= 15 && kalkanliPeste !== 'bos' && ['bos', 'don'].includes(kalkanliSonra) && vurus.kiv === kiv0 && vurus.hedef === 0 && ust.u >= 0.6 && Math.abs(ust.y - ust.zy) < 0.05;
  yaz(53, 'Sarı-Bel balbal düzlüğü: düşman girmez (peşte bile), balbal vurulmaz, üstüne çıkılmaz (e)', ok,
    `nöbet/devriye yerleri balbala en az ${nobet.toFixed(1)} m (≥30); düzlüğe giren ${r.giren} kare, balbala en yakın düşman ${r.enYakin.toFixed(1)} m; kalkanlı ${kalkanliPeste} → ${kalkanliSonra}; dere kurtları peşte: ${kurtPeste}; vuruşta kıvılcım ${vurus.kiv - kiv0}, yakında hedef ${vurus.hedef}; balbala itilen oyuncu merkezden ${ust.u.toFixed(2)} m, yerden ${(ust.y - ust.zy).toFixed(3)} m`);
}

async function sb2E3() {
  // (f) Ekranda ≤6 düşman, ≤2 saldıran: sırtta dövüşerek, derede koşup geçerek ve dere ↔ sırt geçişinde.
  const sonuc = [];
  for (const [ad, rota, dovus] of [['sırt dövüş', SB2.sirt, true], ['dere koşu', SB2.dere, false], ['dere ↔ sırt geçişi', SB2.gecis, false]]) {
    await sb2Hazir(true);
    await ev(() => { const d = window.__d; d.enCokSaldiran = 0; d.enCokEkranda = 0; window.bolum.enCokPeste = 0; });
    await yuruNokta(rota, dovus);
    const vardi = await bekle('window.__yuru.vardi', null, 200);
    const r = await yuruBitir();
    const s = await ev(() => ({ s: window.__d.enCokSaldiran, e: window.__d.enCokEkranda, peste: window.bolum.enCokPeste }));
    sonuc.push({ ad, vardi, sn: r.kare * DT, yenilen: r.yenilen, ...s });
  }
  const ok = sonuc.every((r) => r.e <= 6 && r.s <= 2 && r.peste <= 4 && r.vardi);
  yaz(54, 'Sarı-Bel Parça 2: ekranda ≤6 düşman, ≤2 saldıran (dövüş, koşup geçme, dere ↔ sırt) (f, E.3)', ok,
    sonuc.map((r) => `${r.ad}: ekranda ${r.e}, saldıran ${r.s}, peşte ${r.peste}, ${r.vardi ? 'vardı' : 'varamadı'} (${r.sn.toFixed(0)} sn${r.yenilen ? `, yenilen ${r.yenilen}` : ''})`).join(' · '));
}

async function sb2Koku() {
  // (g) Dere: rüzgâr doğuya; rüzgâr altındaki kurtlar (oyuncunun doğusunda) kokuyu otta eğikken bile alır; kuzey kenardan
  // otla ve rüzgâr yanından (≈14 m yanal) geçiş mümkün.
  await sb2Hazir(true);
  await konum(104, -25, 1.6); // otta eğik, kurtların batısında (rüzgâr üstü: koku kurtlara gider)
  await sn(4);
  const koku = await ev(() => ({ gizli: window.oyun.gizli, r: [window.__d ? 0 : 0], durum: window.bolum.dusmanlar.filter((d) => d.ad.startsWith('dere')).map((d) => d.durum), ruzgar: 0 }));
  await sb2Hazir(true);
  await konum(100.5, -33, 1.6);
  await ev(() => { window.__ky = { gordu: false, gizliKare: 0, kare: 0 }; });
  await yuruNokta([[100.5, -33], [127, -33], [130, -30], [142, -46], [144, -47]]);
  await ev(() => { const f = () => { const y = window.__ky; if (window.bolum.dusmanlar.some((d) => d.ad.startsWith('dere') && d.durum !== 'bos')) y.gordu = true; if (window.oyun.gizli) y.gizliKare++; y.kare++; if (window.__yuru?.aktif) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const vardi = await bekle('window.__yuru.vardi', null, 120);
  await yuruBitir();
  const gecis = await ev(() => window.__ky);
  const ok = koku.gizli && koku.durum.some((d) => d !== 'bos') && vardi && !gecis.gordu && gecis.gizliKare > 0;
  yaz(55, 'Sarı-Bel dere: rüzgâr altındaki kurtlar kokuyu alır; otla ve rüzgâr yanından geçiş mümkün (g)', ok,
    `otta eğik (${koku.gizli ? 'gizli' : 'açıkta'}), rüzgâr üstünde 11,7 m: kurtlar ${koku.durum.join(',')}; kuzey kenardan geçiş: ${vardi ? 'kemik boğazına vardı' : 'varamadı'}, kurtlar ${gecis.gordu ? 'fark etti' : 'fark etmedi'}, gizli ${(gecis.gizliKare * DT).toFixed(1)} sn`);
}

async function sb2Gi3() {
  // (h) Gİ3 yalnız dere yolundan: dere düzlüğü kapatılınca Gİ3'ten yürünebilir alanda başka yere varılamaz; dereden yürüyerek bulunur.
  await sb2Hazir(true);
  const r = await ev(() => {
    const h = window.bolum.harita, g = h.GIZLI_YERLER.find((x) => x.ad === 'Gİ3'), D = { x1: 100, x2: 128, z1: -35, z2: -18 };
    const tara = (kapali) => {
      const gor = new Set(), q = [[Math.round(g.x), Math.round(g.z)]];
      let sirt = false;
      while (q.length && gor.size < 20000) {
        const [x, z] = q.pop();
        const a = `${x},${z}`;
        if (gor.has(a) || !h.icinde(x, z, 0.3)) continue;
        if (kapali && x >= D.x1 && x <= D.x2 && z >= D.z1 && z <= D.z2) continue;
        gor.add(a);
        if (Math.hypot(x - 100, z + 52) < 2 || Math.hypot(x - 122, z + 54) < 2) sirt = true;
        q.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
      }
      return { n: gor.size, sirt };
    };
    return { kapali: tara(true), acik: tara(false) };
  });
  await ev(() => { window.bolum.buluntular = window.bolum.buluntular.filter((x) => x !== 'Gİ3'); });
  await olduR();
  await yuruNokta([[114, -27], [126, -22], [133.5, -21], [133.6, -21]]);
  await konum(114, -27, 1.6);
  const bulundu = await bekle('window.bolum.buluntular.includes("Gİ3")', null, 40);
  await yuruBitir();
  const yazi = await ev(() => window.oyun.savunma.son);
  // Pırıltı bulununca gizlenir; Parça 2 atılıp yeniden kurulsa da gizli kalır (teknik sanatçı bulgusu).
  const pir = await ev(() => { const b = window.bolum, m = b.piriltiler.get('Gİ3'); return { var: !!m, gorunur: !!m?.visible }; });
  await ev(() => { const b = window.bolum; b.parcalar.at(2); b.parcalar.yuklendi(2, true); });
  const pir2 = await ev(() => { const m = window.bolum.piriltiler.get('Gİ3'); return { var: !!m, gorunur: !!m?.visible, sahnede: !!m?.parent?.parent }; });
  const ok = !r.kapali.sirt && r.kapali.n < 60 && r.acik.sirt && bulundu && pir.var && !pir.gorunur && pir2.var && !pir2.gorunur && pir2.sahnede;
  yaz(56, 'Sarı-Bel Gİ3: yalnız dere yolundan bulunur (h)', ok,
    `dere düzlüğü kapalıyken Gİ3'ten ulaşılan ${r.kapali.n} m² (sırta ${r.kapali.sirt ? 'ulaşıyor' : 'ulaşmıyor'}); açıkken sırta ${r.acik.sirt ? 'ulaşıyor (J üzerinden)' : 'ulaşmıyor'}; dereden yürüyerek ${bulundu ? 'bulundu' : 'bulunamadı'}; pırıltı ${pir.var ? (pir.gorunur ? 'görünür kaldı' : 'gizlendi') : 'kayıtsız'}, Parça 2 yeniden kurulunca ${pir2.var ? (pir2.gorunur ? 'görünür' : 'gizli') : 'kayıtsız'}`);
}

async function sb2Ates() {
  // (i) Okçu ve tüfekçi |Δy| > 3 ve > 10 m'de ateş etmez (histerezis < 2,5'te yeniden); uzak ateşin keyfi kesilmez:
  // sırttaki oyuncuya (Δy ≈ 2,7) tüfekçi nişan alır; dereden (Δy 8) almaz.
  await sb2Hazir(true);
  const tablo = await ev(() => { const f = window.bolum.harita.atesKesik; return [f(28, 24.5, 12), f(28, 25.5, 12), f(28, 24.5, 9), f(28, 25.3, 12, true), f(28, 25.6, 12, true)]; });
  const izle = () => ev(() => { const t = window.bolum.dusmanlar.find((d) => d.ad === 'S tüfekçi'); window.__ates = { nisan: 0 }; const f = () => { if (t.durum === 'nisan' || t.durum === 'ger') window.__ates.nisan++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await konum(112, -27, 1.6); // dere (Δy 8)
  await izle();
  await ev(() => window.bolum.dusmanlar.find((d) => d.ad === 'S tüfekçi').uyandir(0));
  await sn(8);
  const dere = await ev(() => ({ n: window.__ates.nisan, d: window.bolum.dusmanlar.find((d) => d.ad === 'S tüfekçi').durum }));
  await sb2Hazir(true);
  await konum(108, -53, 1.6); // sırt yolu, tüfekçiye ~12 m (Δy ≈ 2,7)
  await izle();
  await ev(() => window.bolum.dusmanlar.find((d) => d.ad === 'S tüfekçi').uyandir(0));
  await sn(8);
  const sirt = await ev(() => ({ n: window.__ates.nisan }));
  const okTablo = tablo.join(',') === 'true,false,false,true,false';
  yaz(57, 'Sarı-Bel: okçu ve tüfekçi |Δy| > 3 ve > 10 m\'de ateş etmez; sırtta ateş eder (i)', okTablo && dere.n === 0 && sirt.n > 0,
    `kural tablosu ${okTablo ? 'doğru' : tablo.join(',')}; dereden (Δy 8): nişan ${dere.n} kare (${dere.d}); sırttan (Δy ≈ 2,7, ~12 m): nişan/germe ${sirt.n} kare`);
}

async function sb2Butce() {
  // (j) Bütçe: Parça 1+2 birlikte (K2, düzlük) ve Parça 2 tek başına (sırt, dere, J); her yerde iki yön, her kare çizilir.
  await sb2Hazir(true);
  const olc = async (yerler) => {
    await ev(() => { window.__ciz = true; const d = window.__d; d.enCokCagri = 0; d.enCokUcgen = 0; });
    let parcalar = new Set();
    for (const [x, z] of yerler) {
      for (const yon of [Math.PI / 2, -Math.PI / 2, 0]) { await konum(x, z, yon); await sn(0.3); parcalar.add(await ev(() => window.bolum.parcalar.satir())); }
    }
    await ev(() => { window.__ciz = false; });
    return { ...(await ev(() => ({ c: window.__d.enCokCagri, t: window.__d.enCokUcgen }))), parcalar: [...parcalar].join('/') };
  };
  const iki = await olc(SB2.butce12);
  const tek = await olc(SB2.butce2);
  const ok = iki.c <= BUTCE.cagri && iki.t <= BUTCE.ucgen && tek.c <= BUTCE.cagri && tek.t <= BUTCE.ucgen && !tek.parcalar.includes('1');
  yaz(58, `Sarı-Bel bütçe: Parça 1+2 birlikte ve Parça 2 tek başına (çizim ≤ ${BUTCE.cagri}, üçgen ≤ ${BUTCE.ucgen.toLocaleString('tr-TR')}) (j)`, ok,
    `Parça 1+2 (${iki.parcalar}): en çok ${iki.c} çağrı, ${iki.t.toLocaleString('tr-TR')} üçgen; Parça 2 tek (${tek.parcalar}): en çok ${tek.c} çağrı, ${tek.t.toLocaleString('tr-TR')} üçgen (gölge geçişi dahil; FPS iPhone'da ölçülür)`);
}

// ---------------------------------------------------------------- 59–67. Sarı-Bel Parça 3 (Kart 19)
const SB3 = {
  bogazArena: [[152, -47], [160, -47], [166, -48.5], [170, -51.5], [170, -58], [170, -60]],
  butce3: [[171, -58], [165, -62], [176, -60]],
  butce23: [[150, -47], [158, -47], [163, -46]],
};
/** Sarı-Bel'de K3'ten başlangıç (Parça 2+3 yüklü, Malgun kurulu). Kayıt tamam değil. */
async function sb3Hazir() {
  await sbTemiz();
  await ev(() => { const b = window.bolum; b.kayitNoktasi = 'K3'; b.gorulen = ['Beejin']; b.tamam = false; window.oyun.yenidenBasla(); });
  await sn(1);
  // Önceki maddeden kalan dövüş durumu (K3 arenaya < 30 m: oyun kuralı aşamayı korur) deneme için baştan.
  await ev(() => { const b = window.bolum; if (b.malgun) { b.malgun.sifirla(); for (const k of b.korumalar) k.sifirla(); } });
  await sn(0.3);
}
const malgunIfade = 'window.bolum.malgun';

async function sb3Parca() {
  // (a) Parça 3, J'ye yaklaşınca kurulur; arenaya girince Parça 2 atılır, geri dönünce (K3 önü) kurulur; ≤2 parça; sızıntı yok.
  await sb2Hazir(true);
  await konum(128, -52, Math.PI / 2); await sn(0.5);
  const once = await ev(() => ({ uc: window.bolum.parcalar.yukluMu(3), sayi: window.bolum.parcalar.sayi }));
  await konum(138, -50, Math.PI / 2); await sn(1);
  const j = await ev(() => { const b = window.bolum; return { uc: b.parcalar.yukluMu(3), iki: b.parcalar.yukluMu(2), bir: b.parcalar.yukluMu(1), sayi: b.parcalar.sayi, malgun: !!b.malgun }; });
  let enCok = 0;
  const bellek = [];
  for (let i = 0; i < 12; i++) {
    await konum(170, -60, Math.PI); await sn(0.6);
    const a = await ev(() => { const b = window.bolum; let p2 = false; window.oyun.govde.parent.traverse((o) => { if (o.name === 'Parça 2') p2 = true; }); return { sayi: b.parcalar.sayi, iki: b.parcalar.yukluMu(2), uc: b.parcalar.yukluMu(3), p2Sahnede: p2, gozcuSahnede: !!b.gozculer[0].grup.parent }; });
    await konum(162, -47, 0); await sn(0.6);
    const g = await ev(() => { const b = window.bolum, m = window.cizer.info.memory; return { sayi: b.parcalar.sayi, iki: b.parcalar.yukluMu(2), bekleyen: b.parcalar.bekleyen, geo: m.geometries, doku: m.textures, gozcuSahnede: !!b.gozculer[0].grup.parent }; });
    enCok = Math.max(enCok, a.sayi, g.sayi);
    bellek.push({ a, g });
  }
  // İlk döngülerde ilk kez çizilen nesneler (korumaların dövüş işaretleri, efektler) sayılmaz: 6. ve 12. döngü
  // karşılaştırılır (döngü başına artış = sızıntı).
  const ilk = bellek[5].g, son = bellek[11].g;
  const ok = !once.uc && j.uc && j.iki && !j.bir && j.sayi === 2 && j.malgun && enCok <= 2 && bellek.every(({ a, g }) => !a.iki && a.uc && !a.p2Sahnede && !a.gozcuSahnede && g.iki && g.gozcuSahnede) && son.geo <= ilk.geo && son.doku <= ilk.doku;
  yaz(59, 'Sarı-Bel Parça 3: J\'ye yaklaşınca kurulur, arenada Parça 2 atılır, geri dönünce kurulur; ≤2 parça; sızıntı yok (a)', ok,
    `x 128: Parça 3 ${once.uc ? 'var' : 'yok'}; geometri/doku döngüde ${bellek.map((b) => `${b.g.geo}/${b.g.doku}`).join(',')}; x 138: yüklü ${j.sayi} (P2 ${j.iki ? 'var' : 'yok'}, P3 ${j.uc ? 'var' : 'yok'}), Malgun ${j.malgun ? 'kuruldu' : 'yok'}; 12 döngü arena ↔ K3: en çok ${enCok} parça; 6.→12. döngü geometri ${ilk.geo}→${son.geo}, doku ${ilk.doku}→${son.doku}`);
}

async function sb3Yuruyus() {
  // (b) K2'den arenaya iki yoldan yürüyerek (Parça 1–2 düşmanları ölü), zeminY'de, alan dışına çıkmadan.
  const sonuc = [];
  for (const [ad, rota] of [['açık sırt', SB2.sirt], ['otlu dere', SB2.dere]]) {
    // Önceki koşu arenada Malgun'u uyandırdıysa "patronun yanında yeniden başla" kuralı K3'e koyar: önce Malgun baştan.
    await ev(() => { const b = window.bolum; if (b.malgun) { b.malgun.sifirla(); for (const k of b.korumalar) k.sifirla(); } window.oyun.konumKoy(b.harita.KAYIT_NOKTALARI.K2); });
    await sb2Hazir(true);
    await olduR();
    await yuruNokta([...rota, ...SB3.bogazArena], false, true);
    const vardi = await bekle('window.__yuru.vardi', null, 160);
    const r = await yuruBitir();
    sonuc.push({ ad, vardi, ...r });
  }
  const ok = sonuc.every((r) => r.vardi && r.yFark < 0.05 && r.disari === 0 && r.enUzunDur < 30);
  yaz(60, 'Sarı-Bel Parça 3: K2 → arena iki yoldan yürüyerek, zeminY\'de, düşmeden (b)', ok,
    sonuc.map((r) => `${r.ad}: ${r.vardi ? 'vardı' : `varamadı (${r.p.x.toFixed(0)},${r.p.z.toFixed(0)}, nokta ${r.i})`} ${(r.kare * DT).toFixed(1)} sn, yerden ${r.yFark.toFixed(3)} m, alan dışı ${r.disari}, takılma ${r.enUzunDur}`).join(' · '));
}

async function sb3Bogaz() {
  // (c) Kemik boğazına hiçbir düşman gelmez: (1) korumalar uyanıp oyuncu boğaza kaçar; (2) sırtta gözcü/tüfekçi uyanır,
  // oyuncu boğaza koşar. 20'şer sn: boğazın içinde (0,3 m pay) duran düşman karesi 0.
  const izle = () => ev(() => {
    const b = window.bolum, h = b.harita;
    const z = (window.__bogaz = { kare: 0, icerde: 0, kim: '' });
    const f = () => {
      for (const d of b.dusmanlar) {
        if (!d.canli || !d.grup.parent) continue;
        const k = d.konum;
        for (const r of h.DUSMANSIZ) if (k.x > r.x1 + 0.3 && k.x < r.x2 - 0.3 && k.z > r.z1 + 0.3 && k.z < r.z2 - 0.3) { z.icerde++; z.kim = `${d.ad}@${k.x.toFixed(1)},${k.z.toFixed(1)}`; }
      }
      z.kare++;
      if (z.kare < 100000) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await sb3Hazir();
  await izle();
  // (1) arenaya gir (korumalar uyanır), sonra K3'e koş.
  await konum(170, -58.5, Math.PI); await sn(2);
  const uyandi = await ev(() => window.bolum.korumalar.some((k) => !['bos', 'olu'].includes(k.durum)));
  await yuruNokta([[170, -58.5], [170, -51.5], [166, -48.5], [160, -47], [155, -47]]); await sn(20); await yuruBitir();
  const r1 = await ev(() => ({ ...window.__bogaz, donuk: window.bolum.malgunDonuk }));
  // (2) sırtta gözcü/tüfekçi uyanır, oyuncu boğaza koşar.
  await sb3Hazir();
  await izle();
  await konum(128, -52, Math.PI / 2); await sn(0.5);
  await ev(() => { const b = window.bolum; b.tufekci.uyandir(0); for (const g of b.gozculer) g.durum = 'alarm'; });
  await sn(1);
  const sirtUyandi = await ev(() => { const b = window.bolum; return !['bos', 'olu'].includes(b.tufekci.durum); });
  await yuruNokta([[128, -52], [142, -48], [152, -47], [158, -47]]); await sn(20); await yuruBitir();
  const r2 = await ev(() => ({ ...window.__bogaz }));
  const ok = uyandi && r1.icerde === 0 && r2.icerde === 0;
  yaz(61, 'Sarı-Bel kemik boğazı: hiçbir düşman gelmez (korumalardan ve sırttan kaçış) (c)', ok,
    `korumalar ${uyandi ? 'uyandı' : 'uyanmadı'}, boğazda düşman ${r1.icerde} kare/${r1.kare}${r1.kim ? ' (' + r1.kim + ')' : ''}, K3'te Malgun ${r1.donuk ? 'donuk' : 'etkin'}; sırt ${sirtUyandi ? 'uyandı' : 'uyanmadı'}, boğazda düşman ${r2.icerde} kare/${r2.kare}${r2.kim ? ' (' + r2.kim + ')' : ''}; bölge itmesi ${await ev(() => window.bolum.bogazaGiren)} kez`);
}

/** Arenada Malgun izleyicisi: duvara uzaklık, süpürme ucu, ekranda / saldıran (izleyicinin E.3 sayımı + Malgun). */
function arenaIzle() {
  return ev(() => {
    const b = window.bolum, h = b.harita, o = window.oyun;
    const z = (window.__arena = { enYakinDuvar: Infinity, supurmeDuvar: Infinity, disari: 0, kare: 0, yFark: 0, saldiran: 0 });
    const f = () => {
      const m = b.malgun;
      // E.3: korumaların saldırısı + Malgun'un kendi uyarı/darbe/hücumu.
      const s = b.korumalar.filter((k) => k.canli && ['uyari', 'savur', 'atil', 'saldir'].includes(k.durum)).length + (m && ['uyari', 'saldir', 'hucumUyari', 'hucum'].includes(m.durum) ? 1 : 0);
      z.saldiran = Math.max(z.saldiran, s);
      if (m && m.canli) {
        const dz = m.konum.z - h.ARENA.z;
        z.enYakinDuvar = Math.min(z.enYakinDuvar, dz);
        if (m.durum === 'uyari' || m.durum === 'saldir') z.supurmeDuvar = Math.min(z.supurmeDuvar, dz - 4.2);
        if (!h.arenada(m.konum.x, m.konum.z)) z.disari++;
        z.yFark = Math.max(z.yFark, Math.abs(m.konum.y - h.ARENA.y));
      }
      z.kare++;
      if (window.__arenaAcik) requestAnimationFrame(f);
    };
    window.__arenaAcik = true;
    requestAnimationFrame(f);
  });
}

async function sb3Malgun() {
  // (d) Arenada Malgun dövüşü üç aşamasıyla (deneme alanındaki 7. maddenin Sarı-Bel karşılığı): korumalar kapıda uyanır,
  // yenilir; Malgun var olan kuralla aşama 2'ye geçer, süpürme savuşturulur, göze vurulur; aşama 3 kör hücum, tökezler,
  // vurulur; diz çöker, Vuruş'a dokunulur (tap). Süpürme duvarın içine girmez; ekranda ≤6, saldıran ≤2.
  await sb3Hazir();
  await ev(() => { const d = window.__d; d.enCokSaldiran = 0; d.enCokEkranda = 0; });
  await arenaIzle();
  await konum(170, -57.5, Math.PI); await sn(0.3);
  const korUyandi = await bekle(`window.bolum.korumalar.every((k) => k.durum !== 'bos')`, null, 4);
  await sn(3); // korumalar saldırsın (E.3 ölçümü)
  await ev(() => { for (const y of window.bolum.korumalar) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  const a2 = await bekle(`window.bolum.malgun.asama >= 2 && window.bolum.malgun.durum !== 'uyuyor' && window.bolum.malgun.durum !== 'gecis'`, null, 8);
  await sn(2); // patron kamerasına geçiş (yaylı)
  const kamera = await ev(() => { const o = window.oyun, c = o.kamera.position, p = o.govde.position; return { uzak: o.gercekUzak, yuk: c.y - p.y, egim: o.kamPitch }; });
  await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; window.__mcan = window.bolum.malgun.can; });
  let hasar2 = false;
  const durumI = `{ durum: ${malgunIfade}.durum, t: ${malgunIfade}.t, kirmizi: ${malgunIfade}.kirmizi, sure: ${UYARI_SURE} * (${malgunIfade}.ikinciVurma ? 0.8 : 1.15) }`;
  for (let i = 0; i < 5 && !hasar2 && a2; i++) {
    const sav = await savusturDene(durumI, 6, 40);
    if (!sav) break;
    if (await bekle(`window.bolum.malgun.durum === 'gozAcik'`, null, 1)) {
      await ev(() => { window.oyun.savas.hedef = window.bolum.malgun; window.oyun.savas.dokunarakSecildi = true; });
      for (let j = 0; j < 3; j++) { await dokun('.tus-vurus'); await sn(0.5); }
    }
    hasar2 = await ev(() => window.bolum.malgun.can < window.__mcan);
    await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; });
  }
  // Aşama 3'e: can eşiğin hemen üstüne çekilir (kısayol), bir göz vuruşuyla geçiş kendiliğinden.
  await ev(() => { window.bolum.malgun.can = 101; window.__mcan = 101; });
  let a3 = false;
  for (let i = 0; i < 5 && !a3 && hasar2; i++) {
    const sav = await savusturDene(durumI, 6, 40);
    if (!sav) break;
    if (await bekle(`window.bolum.malgun.durum === 'gozAcik'`, null, 1)) {
      await ev(() => { window.oyun.savas.hedef = window.bolum.malgun; window.oyun.savas.dokunarakSecildi = true; });
      for (let j = 0; j < 3; j++) { await dokun('.tus-vurus'); await sn(0.5); }
    }
    a3 = await bekle('window.bolum.malgun.asama >= 3', null, 4); // geçiş (2,5 sn) bitince aşama 3
    await ev(() => { window.__d.savBas = window.oyun.savunma.sayac['savuşturdun']; });
  }
  // Aşama 3: kör hücum; tökezleyince vurulur. Hücumdan yana çekilerek kaçılır (deneme: hücum başında oyuncu yana ışınlanır).
  let tokezle = false, hasar3 = false;
  await ev(() => { window.__mcan = window.bolum.malgun.can; });
  for (let i = 0; i < 4 && a3 && !hasar3; i++) {
    if (!(await bekle(`window.bolum.malgun.durum === 'hucum'`, null, 10))) break;
    await ev(() => { const o = window.oyun, p = o.govde.position, m = window.bolum.malgun; const yx = Math.cos(m.bakis), yz = -Math.sin(m.bakis); o.konumKoy({ x: Math.min(178, Math.max(162, p.x + yx * 3)), z: Math.max(-62, Math.min(-57, p.z + yz * 3)), yon: 0 }); });
    tokezle = await bekle(`window.bolum.malgun.durum === 'tokezle'`, null, 4) || tokezle;
    if (!tokezle) continue;
    await ev(() => { const o = window.oyun, m = window.bolum.malgun, k = m.konum; o.konumKoy({ x: k.x, z: k.z + 1.6, yon: Math.PI }); o.savas.hedef = m; o.savas.dokunarakSecildi = true; });
    for (let j = 0; j < 2; j++) { await dokun('.tus-vurus'); await sn(0.4); }
    hasar3 = await ev(() => window.bolum.malgun.can < window.__mcan);
  }
  // Son: canı bitir (kısayol: diz çökmeye bir vuruş kala), tökezlemede vur; diz çöker; Vuruş'a dokun (bitirici).
  await ev(() => { window.bolum.malgun.can = 1; });
  let diz = false;
  for (let i = 0; i < 4 && a3 && !diz; i++) {
    if (!(await bekle(`window.bolum.malgun.durum === 'tokezle' || window.bolum.malgun.durum === 'diz'`, null, 14))) break;
    await ev(() => { const o = window.oyun, m = window.bolum.malgun, k = m.konum; o.konumKoy({ x: k.x, z: k.z + 1.6, yon: Math.PI }); o.savas.hedef = m; o.savas.dokunarakSecildi = true; });
    await dokun('.tus-vurus'); await sn(0.5);
    diz = await ev(() => window.bolum.malgun.durum === 'diz');
    if (!diz) await ev(() => { const o = window.oyun; o.konumKoy({ x: 170, z: -57, yon: Math.PI }); });
  }
  if (diz) { await ev(() => { window.oyun.savas.hedef = window.bolum.malgun; window.oyun.savas.dokunarakSecildi = true; }); await dokun('.tus-vurus'); await sn(1); }
  const yenildi = await ev(() => !window.bolum.malgun.canli);
  const z = await ev(() => { window.__arenaAcik = false; return { ...window.__arena, e: window.__d.enCokEkranda, s: Math.max(window.__d.enCokSaldiran, window.__arena.saldiran) }; });
  const ok = korUyandi && a2 && hasar2 && a3 && tokezle && yenildi && z.supurmeDuvar >= 0 && z.disari === 0 && z.e <= 6 && z.s <= 2 && z.yFark < 0.01 && kamera.uzak >= 12.5 && kamera.yuk >= 8 && Math.abs(kamera.egim - 0.61) < 0.05;
  yaz(62, 'Sarı-Bel arena: Malgun üç aşamayla oynanır ve yenilir; süpürme duvara girmez; ekranda ≤6, saldıran ≤2 (d)', ok,
    `korumalar kapıda ${korUyandi ? 'uyandı' : 'uyanmadı'}; aşama 2 ${a2 ? 'geldi' : 'gelmedi'} (göz hasarı ${hasar2}); aşama 3 ${a3 ? 'geldi' : 'gelmedi'}, tökezleme ${tokezle}, hasar ${hasar3}; diz ${diz}, ${yenildi ? 'yenildi' : 'yenilmedi'} (${await ev(() => window.bolum.malgun.durumSatiri())}); Malgun duvara en yakın ${z.enYakinDuvar.toFixed(2)} m, süpürme ucu duvara ${z.supurmeDuvar === Infinity ? '—' : z.supurmeDuvar.toFixed(2)} m, arena dışı ${z.disari}; ekranda en çok ${z.e}, saldıran ${z.s}; patron kamerası odaktan ${kamera.uzak.toFixed(1)} m, oyuncudan ${kamera.yuk.toFixed(1)} m yukarıda, eğim ${(kamera.egim * 180 / Math.PI).toFixed(0)}°`);
}

async function sb3Olum() {
  // (e) Patronda (aşama 2) ölünce K3'ten doğulur, aşamadan devam eder (aşama başı canı); aşama 1'de ölünce korumalar dirilir.
  await sb3Hazir();
  await konum(170, -58, Math.PI); await sn(0.5);
  await ev(() => { for (const y of window.bolum.korumalar) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await bekle(`window.bolum.malgun.asama >= 2 && window.bolum.malgun.durum !== 'gecis'`, null, 8);
  await ev(() => { window.bolum.malgun.can = 250; window.__d.koru = false; window.oyun.savunma.can = 1; window.oyun.savunma.canHedef = 1; });
  // Malgun vurana dek bekle; düşüş (2 sn karartma) ve yeniden başlama.
  await ev(() => { const o = window.oyun; o.savunma.acik = true; o.savunma.coz(false, 1, 0, 0, 99, 'deneme', 5); });
  await bekle(`window.oyun.savunma.can > 50`, null, 8);
  await sn(0.5);
  const r = await ev(() => { const o = window.oyun, p = o.govde.position, k = window.bolum.harita.KAYIT_NOKTALARI.K3, m = window.bolum.malgun; return { yer: Math.hypot(p.x - k.x, p.z - k.z), asama: m.asama, can: m.can, korumaCanli: window.bolum.korumalar.filter((y) => y.canli).length }; });
  await ev(() => { window.__d.koru = true; window.oyun.savunma.acik = false; });
  // Aşama 1'de ölüm: korumalar dirilir, Malgun uyur.
  await sb3Hazir();
  await konum(170, -58, Math.PI); await sn(0.5);
  await ev(() => { window.bolum.korumalar[0].vurul({ x: 0, y: 1 }, 1, 9999, 0); window.oyun.yenidenBasla(); });
  await sn(0.5);
  const r1 = await ev(() => ({ korumaCanli: window.bolum.korumalar.filter((y) => y.canli).length, asama: window.bolum.malgun.asama, durum: window.bolum.malgun.durum }));
  const ok = r.yer < 1 && r.asama === 2 && r.can === 300 && r.korumaCanli === 0 && r1.korumaCanli === 2 && r1.asama === 1;
  yaz(63, 'Sarı-Bel patronda ölüm: K3\'ten doğulur, aşamadan devam eder; aşama 1\'de korumalar dirilir (e)', ok,
    `aşama 2'de düşüş: K3'e ${r.yer.toFixed(2)} m, Malgun aşama ${r.asama}, can ${r.can} (aşama başı), canlı koruma ${r.korumaCanli}; aşama 1'de: canlı koruma ${r1.korumaCanli}, Malgun aşama ${r1.asama} (${r1.durum})`);
}

async function sb3Son() {
  // (f) Malgun yenilince Kırk Çilten verilir, "Sarı-Bel tamamlandı" yazısı, kayda girer; sayfa yeniden açılınca kayıt durur.
  // Önce: Sarı-Bel'de Kırk Çilten kilitli (Kut dolu iken Kut'a dokunmak çağırmaz).
  await sb3Hazir();
  await ev(() => { const o = window.oyun; o.savas.kut = o.savas.kutEn; });
  await dokun('#hud .kut'); await sn(0.3);
  const kilit = await ev(() => ({ kilitli: window.oyun.cilten.kilitli, aktif: window.oyun.cilten.aktif }));
  await ev(() => { const o = window.oyun; o.savas.kut = 0; });
  await konum(170, -58, Math.PI); await sn(0.5);
  await ev(() => { for (const y of window.bolum.korumalar) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  await bekle(`window.bolum.malgun.asama >= 2 && window.bolum.malgun.durum !== 'gecis'`, null, 8);
  await ev(() => { window.bolum.malgun.asamayaGec(3); window.bolum.malgun.can = 0.5; });
  // Kısayol: diz çöktür (vurul yolu: tökezleme anında), sonra bitirici Vuruş dokunuşla.
  const tok = await bekle(`window.bolum.malgun.durum === 'tokezle'`, null, 20);
  if (tok) await ev(() => { const m = window.bolum.malgun; m.vurul({ x: 0, y: -1 }, 1, 10); });
  await ev(() => { const o = window.oyun, m = window.bolum.malgun, k = m.konum; o.konumKoy({ x: k.x, z: k.z + 1.6, yon: Math.PI }); o.savas.hedef = m; o.savas.dokunarakSecildi = true; });
  await dokun('.tus-vurus'); await sn(1);
  const yazilar = [];
  for (let i = 0; i < 24; i++) { await sn(0.5); const y = await ev(() => [window.oyun.savunma.yazi.style.opacity > 0.3 ? window.oyun.savunma.yazi.textContent : '', window.hud.yerMetni]); for (const t of y) if (t && !yazilar.includes(t)) yazilar.push(t); }
  const r = await ev(() => ({ tamam: window.bolum.tamam, kilitli: window.oyun.cilten.kilitli, kut: window.oyun.savas.kut >= window.oyun.savas.kutEn }));
  await ev(() => { const o = window.oyun; o.kirkCilten(); });
  const cagrildi = await ev(() => window.oyun.cilten.aktif);
  await sn(0.5);
  const kayit = await ev(() => { for (const a of ['kokcal.kayit.0', 'kokcal.kayit.1']) { const z = localStorage.getItem(a); if (z) { const v = JSON.parse(JSON.parse(z).veri); if (v.saribel?.tamam) return { tamam: true, yetenek: v.yetenekler.includes('kirk-cilten') }; } } return { tamam: false }; });
  // Sayfa yeniden açılır: kayıt durur, Malgun kurulmaz, Kırk Çilten açık.
  await p.reload();
  const t0 = Date.now();
  let hazir = false;
  while (!hazir && Date.now() - t0 < 120000) {
    hazir = await ev(() => { if (window.__adim) window.__adim(1); return window.oyun?.model?.hazir === true && !!window.bolum; }).catch(() => false);
    if (!hazir) await uyu(20);
  }
  await izleyiciKur();
  await ev((dt) => { window.__d.kare = dt; }, DT);
  await bekle('window.bolum.tamam === true', null, 10);
  await sn(1);
  const sonra = await ev(() => ({ tamam: window.bolum.tamam, kn: window.bolum.kayitNoktasi, kilitli: window.oyun.cilten.kilitli, malgun: !!window.bolum.malgun }));
  const tamamYazi = yazilar.some((t) => t.includes('Sarı-Bel tamamlandı'));
  const ciltenYazi = yazilar.some((t) => t.includes('Kırk Çilten'));
  const ok = kilit.kilitli && !kilit.aktif && r.tamam && !r.kilitli && r.kut && cagrildi && tamamYazi && ciltenYazi && kayit.tamam && kayit.yetenek && sonra.tamam && !sonra.kilitli && !sonra.malgun;
  yaz(64, 'Sarı-Bel sonu: Malgun yenilince Kırk Çilten verilir, "Sarı-Bel tamamlandı" kayda girer, sayfa yeniden açılınca durur (f)', ok,
    `önce Kırk Çilten ${kilit.kilitli ? 'kilitli' : 'açık'} (Kut dokunuşu ${kilit.aktif ? 'çağırdı' : 'çağırmadı'}); sonra: tamam ${r.tamam}, kilitli ${r.kilitli}, Kut dolu ${r.kut}, çağrıldı ${cagrildi}; yazılar: ${yazilar.join(' / ')}; kayıt tamam ${kayit.tamam}, yetenek ${kayit.yetenek}; yeniden açılınca: tamam ${sonra.tamam}, kayıt ${sonra.kn}, Kırk Çilten ${sonra.kilitli ? 'kilitli' : 'açık'}, Malgun ${sonra.malgun ? 'kuruldu' : 'yok'}`);
  // Sonraki maddeler için kayıt temizlenir (tamam değil).
  await ev(() => { const b = window.bolum; b.tamam = false; b.kayitNoktasi = 'K1'; b.kaydetIste(); });
}

async function sb3Katir() {
  // (g) Katır çizgisi (duvara paralel, duvardan 4 m, ~21 m) boş: üzerinde statik engel, kaya, kemik yok.
  await sb3Hazir();
  const r = await ev(() => {
    const b = window.bolum, h = b.harita, K = h.KATIR_CIZGISI, o = window.oyun;
    let engel = 0, kaya = 0, yurunmez = 0, nesne = 0;
    const n = 43;
    for (let i = 0; i < n; i++) {
      const x = K.x1 + ((K.x2 - K.x1) * i) / (n - 1), z = K.z;
      for (const c of o.carpismalar ?? []) { if (c.tur === 'daire' && c !== b.malgun?.carp && c.r > 0 && Math.hypot(c.x - x, c.z - z) < c.r + 0.5) engel++; }
      for (const [kx, kz, boy] of [...h.SUS_KAYALAR2, ...h.SUS_KAYALAR3]) if (Math.hypot(kx - x, kz - z) < boy * 0.6 + 1) kaya++;
      if (!h.icinde(x, z, 0.5)) yurunmez++;
    }
    // Parça 3 ağlarının (kemik süsü, çevre taşları, kayalar) çizgiye 1 m yakın köşesi var mı (duvar hariç).
    let grup = null; window.oyun.govde.parent.traverse((x) => { if (x.name === 'Parça 3') grup = x; });
    if (grup) grup.traverse((m) => {
      if (!m.isMesh || m.name === 'arena duvarı' || m.name === 'yol') return;
      m.updateWorldMatrix(true, false);
      const pos = m.geometry.attributes.position, v = m.position.clone();
      for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); if (v.x > K.x1 - 1 && v.x < K.x2 + 1 && Math.abs(v.z - K.z) < 1 && v.y > h.ARENA.y + 0.05) { nesne++; break; } }
    });
    return { engel, kaya, yurunmez, nesne, boy: K.x2 - K.x1, duvar: K.z - h.ARENA.z, grup: !!grup };
  });
  const ok = r.grup && r.engel === 0 && r.kaya === 0 && r.yurunmez === 0 && r.nesne === 0 && Math.abs(r.duvar - 4) < 0.01 && r.boy >= 20;
  yaz(65, 'Sarı-Bel arena: katır çizgisi boş (duvara paralel, duvardan 4 m, ~21 m; engel yok) (g)', ok,
    `çizgi ${r.boy} m, duvardan ${r.duvar} m; çarpışma ${r.engel}, kaya ${r.kaya}, yürünmez nokta ${r.yurunmez}, süs ağı ${r.nesne} (Malgun'un kendisi sayılmaz: plan gereği çizgide durur)`);
}

async function sb3Isik() {
  // (h) 4b → 4c ışık geçişi yumuşak: arena kapısında başlar, ~1,8 sn sürer; kare başına sis/arka rengi değişimi küçük (ani kesme yok).
  await sb3Hazir();
  await konum(170, -53, Math.PI); await sn(1);
  const r = await ev(() => {
    const s = window.oyun.govde.parent, o = window.oyun, b = window.bolum, f = s.fog, l = [];
    const once = { isik: b.isik, sis: f.color.getHex() };
    o.konumKoy({ x: 170, z: -58, yon: Math.PI });
    let enBuyuk = 0, onceki = f.color.clone(), oncekiNear = f.near;
    for (let i = 0; i < 90; i++) {
      window.__adim(1);
      const d = Math.abs(f.color.r - onceki.r) + Math.abs(f.color.g - onceki.g) + Math.abs(f.color.b - onceki.b);
      enBuyuk = Math.max(enBuyuk, d, Math.abs(f.near - oncekiNear) / 60);
      onceki = f.color.clone(); oncekiNear = f.near;
      l.push(b.isik);
    }
    const bitis = l.findIndex((x) => x >= 2);
    return { once, sonra: { isik: b.isik, sis: f.color.getHex(), near: f.near, far: f.far }, enBuyuk, bitisKare: bitis };
  });
  const sure = r.bitisKare * DT;
  const ok = r.once.isik === 1 && r.sonra.isik === 2 && sure >= 1.5 && sure <= 2.1 && r.enBuyuk < 0.08 && r.sonra.sis === 0xe8d9b0;
  yaz(66, 'Sarı-Bel arena: 4b → 4c ışık geçişi yumuşak (ani kesme yok) (h)', ok,
    `ışık ${r.once.isik} → ${r.sonra.isik}, geçiş ${sure.toFixed(2)} sn, kare başına en büyük renk değişimi ${r.enBuyuk.toFixed(3)}; sis #${r.sonra.sis.toString(16)} ${r.sonra.near}–${r.sonra.far} m`);
}

async function sb3Butce() {
  // (i) Bütçe: Parça 3 tek başına (arena; Malgun + korumalar uyanık) ve Parça 2+3 birlikte (boğaz, K3); en kötü kare: arenadan
  // dönüp Parça 2 kurulurken. Her kare çizilir.
  await sb3Hazir();
  const olc = async (yerler, uyandir = false) => {
    await ev(() => { window.__ciz = true; const d = window.__d; d.enCokCagri = 0; d.enCokUcgen = 0; });
    const parcalar = new Set();
    for (const [x, z] of yerler) {
      for (const yon of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) { await konum(x, z, yon); await sn(0.3); parcalar.add(await ev(() => window.bolum.parcalar.satir())); }
      if (uyandir) await sn(1.5);
    }
    await ev(() => { window.__ciz = false; });
    return { ...(await ev(() => ({ c: window.__d.enCokCagri, t: window.__d.enCokUcgen }))), parcalar: [...parcalar].join('/') };
  };
  const tek = await olc(SB3.butce3, true);
  const iki = await olc(SB3.butce23);
  // En kötü: arenadan K3 önüne dönüş, Parça 2 kurulum kuyruğu yürürken her kare.
  await konum(170, -60, Math.PI); await sn(0.5);
  await ev(() => { window.__ciz = true; const d = window.__d; d.enCokCagri = 0; d.enCokUcgen = 0; });
  await konum(166, -48.5, Math.PI / 2); await sn(1.5);
  const don = await ev(() => { window.__ciz = false; return { c: window.__d.enCokCagri, t: window.__d.enCokUcgen }; });
  const ok = [tek, iki, don].every((r) => r.c <= BUTCE.cagri && r.t <= BUTCE.ucgen) && !tek.parcalar.includes('2') && iki.parcalar.includes('2+3');
  yaz(67, `Sarı-Bel bütçe: Parça 3 tek başına ve Parça 2+3 birlikte (çizim ≤ ${BUTCE.cagri}, üçgen ≤ ${BUTCE.ucgen.toLocaleString('tr-TR')}) (i)`, ok,
    `Parça 3 tek (${tek.parcalar}): en çok ${tek.c} çağrı, ${tek.t.toLocaleString('tr-TR')} üçgen; Parça 2+3 (${iki.parcalar}): ${iki.c} çağrı, ${iki.t.toLocaleString('tr-TR')} üçgen; arenadan dönüş (Parça 2 kurulurken): ${don.c} çağrı, ${don.t.toLocaleString('tr-TR')} üçgen (gölge dahil; FPS iPhone'da ölçülmedi)`);
}

// ---------------------------------------------------------------- 68–76. Malgun'un boz katırı (Kart 21)
const KATIR = { malgunHiz: 1.04 * 1.6 + 0.01, uyari: 1.4, hasar: 25, yana: 1.3, pencere: 2.0, can: 90, cizgi: [3, 6.5], malgunPay: 4.5, yuruDogal: 3.25, kosDogal: 27.7, kayma: 0.3 };
const katirIfade = 'window.bolum.katir';

async function katirDenemeAlani() {
  // (a) Deneme alanındaki Malgun'da katır yok (Kart 21: yalnız Sarı-Bel arenası).
  const r = await ev(() => ({ var: !!window.oyun.malgun, katir: window.oyun.malgun ? window.oyun.malgun.katir : 'yok', hedef: window.oyun.savas.hedefler.some((h) => h.ad === 'Katır') }));
  yaz(68, 'Katır: deneme alanındaki Malgun\'da katır yok (a)', r.var && r.katir === null && !r.hedef, `deneme alanı Malgun ${r.var ? 'var' : 'yok'}, katır ${r.katir === null ? 'yok' : 'VAR'}, hedef listesinde katır ${r.hedef ? 'VAR' : 'yok'}`);
}

/** Sarı-Bel arenası, Malgun aşama 2'de (korumalar ölü), oyuncu arenada. can: Malgun'un canı. */
async function katirHazir(can = 190, oyuncuZ = -63.5) {
  await sb3Hazir();
  await konum(170, -58, Math.PI); await sn(0.3);
  await ev(() => { for (const y of window.bolum.korumalar) y.vurul({ x: 0, y: 1 }, 1, 9999, 0); });
  const a2 = await bekle(`window.bolum.malgun.asama >= 2 && window.bolum.malgun.durum !== 'gecis'`, null, 8);
  await ev((c) => { const m = window.bolum.malgun; m.can = c; m.asamaBasiCan = c; window.__d.koru = true; }, can);
  await konum(166, oyuncuZ, 0); await sn(0.2);
  return a2;
}
/** Malgun'u çağırmaya hazırla (iki yaya saldırı sayılmış, aralık dolmuş) ve katırın uyarısına dek bekle. */
async function katirCagir() {
  await ev(() => { const m = window.bolum.malgun; m.yayaSayac = 2; m.sonCagri = -Infinity; if (m.durum !== 'bekle') m.durumaGec('bekle'); });
  return bekle(`${katirIfade}.durum === 'uyari'`, null, 10);
}

async function katirCagri() {
  // (a) Katır yalnız Aşama 2'nin ikinci yarısında çağrılır (iki yaya saldırıdan sonra, kendiliğinden); %66 üstünde ve
  // Aşama 3'te çağrılmaz; Aşama 3'e geçişte ürker ve çöker (arenada kalır).
  await katirHazir(250);
  await sn(14); // %66 üstü: Malgun saldırır ama çağırmaz
  const ust = await ev(() => ({ d: window.bolum.katir.durum, c: window.bolum.malgun.cagriSayisi }));
  await ev(() => { const m = window.bolum.malgun; m.can = 190; m.asamaBasiCan = 190; });
  const t0 = await ev(() => performance.now());
  const geldi = await bekle(`window.bolum.malgun.cagriSayisi >= 1`, null, 25);
  const r1 = await ev((t0) => ({ sure: (performance.now() - t0) / 1000, d: window.bolum.katir.durum, gorunur: window.bolum.katir.grup.visible }), t0);
  // Aşama 3: can eşiğe çekilir, geçiş göz vuruşuyla (kısayol: vurul açıkken).
  await bekle(`['bekle','donus'].includes(${katirIfade}.durum)`, null, 12);
  await ev(() => { const m = window.bolum.malgun; m.can = 101; m.durumaGec('gozAcik'); m.vurul({ x: 0, y: 1 }, 1, 10); });
  const a3 = await bekle('window.bolum.malgun.asama >= 3', null, 4);
  await sn(1);
  const r3 = await ev(() => { const k = window.bolum.katir, h = window.bolum.harita; return { d: k.durum, canli: k.canli, ic: h.arenada(k.konum.x, k.konum.z), c: window.bolum.malgun.cagriSayisi }; });
  await ev(() => { const m = window.bolum.malgun; m.yayaSayac = 9; m.sonCagri = -Infinity; });
  await sn(15);
  const c3 = await ev(() => window.bolum.malgun.cagriSayisi);
  const ok = ust.c === 0 && ust.d === 'yok' && geldi && r1.gorunur && a3 && !r3.canli && r3.d === 'yerde' && r3.ic && c3 === r3.c;
  yaz(69, 'Katır: yalnız Sarı-Bel Aşama 2\'nin ikinci yarısında çağrılır; %66 üstünde ve Aşama 3\'te yok (a)', ok,
    `%66 üstünde 14 sn: çağrı ${ust.c}, katır ${ust.d}; %66 altında ilk çağrı ${geldi ? r1.sure.toFixed(1) + ' sn' : 'gelmedi'} (iki yaya saldırıdan sonra); aşama 3 ${a3 ? 'geldi' : 'gelmedi'}: katır ${r3.d}, arenada ${r3.ic}; aşama 3'te 15 sn ek çağrı ${c3 - r3.c}`);
}

async function katirUyari() {
  // (b) Uyarı 1,4 sn, kırmızı şerit (uyarı 3,0 m, hasar alanı 2,4 m, ≥30 px kalın); şeritte kalan 25 hasar alır,
  // ≥1,3 m yana çıkan almaz; dokunmatikle Kaçın'a basan (tap) kurtulur.
  await katirHazir(190);
  await ev(() => { window.__d.koru = false; window.oyun.savunma.can = 100; window.oyun.savunma.canHedef = 100; });
  if (!(await katirCagir())) { yaz(70, 'Katır: uyarı ve şerit (b)', false, 'katır uyarısı gelmedi'); return; }
  const t0 = await ev(() => performance.now());
  // Şerit kalınlığı ekranda (874×402): çizginin ortasında şeridin iki kenarı.
  await sn(0.7);
  const px = await ev(() => {
    const k = window.bolum.katir, c = window.oyun.kamera, V = k.konum.clone();
    const orta = (k.yon > 0 ? 1 : -1);
    const x = window.oyun.govde.position.x; void orta; // oyuncunun hizasında (şerit oyuncunun önünden geçer)
    const a = V.clone().set(x, k.konum.y + 0.05, k.cizgiZ - 1.2).project(c), b = V.clone().set(x, k.konum.y + 0.05, k.cizgiZ + 1.2).project(c);
    const ua = V.clone().set(x, k.konum.y + 0.05, k.cizgiZ - 1.5).project(c), ub = V.clone().set(x, k.konum.y + 0.05, k.cizgiZ + 1.5).project(c);
    return { hasar: Math.abs(a.y - b.y) * 201, uyari: Math.abs(ua.y - ub.y) * 201, serit: k.serit.visible };
  });
  const hucum = await bekle(`${katirIfade}.durum === 'hucum'`, null, 2);
  const sure = await ev((t0) => (performance.now() - t0) / 1000, t0);
  // Uyarı sonunda yön kilitli: oyuncu şeridin ortasına (önünde) konur → 25 hasar.
  await ev(() => { const k = window.bolum.katir; window.oyun.konumKoy({ x: window.bolum.harita.ARENA.x + 2 * k.yon, z: k.cizgiZ, yon: 0 }); window.__can0 = window.oyun.savunma.can; });
  await bekle(`${katirIfade}.durum === 'sendele'`, null, 4);
  const r1 = await ev(() => ({ s: window.bolum.katir.sonSonuc, d: window.__can0 - window.oyun.savunma.can }));
  // İkinci hücum: oyuncu şerit ortasından 1,4 m yanda.
  await bekle(`${katirIfade}.durum === 'bekle'`, null, 10);
  await ev(() => { window.oyun.savunma.can = 100; window.oyun.savunma.canHedef = 100; window.bolum.malgun.sonCagri = -Infinity; });
  await katirCagir();
  await bekle(`${katirIfade}.durum === 'hucum'`, null, 2);
  await ev(() => { const k = window.bolum.katir; window.oyun.konumKoy({ x: window.bolum.harita.ARENA.x, z: k.cizgiZ + 1.4, yon: 0 }); window.__can0 = window.oyun.savunma.can; });
  await bekle(`${katirIfade}.durum === 'sendele'`, null, 4);
  const r2 = await ev(() => ({ s: window.bolum.katir.sonSonuc, d: window.__can0 - window.oyun.savunma.can }));
  // Üçüncü: şeridin ortasında, katır yaklaşınca Kaçın'a dokunulur (yana yuvarlanma / dokunulmazlık).
  await bekle(`${katirIfade}.durum === 'bekle'`, null, 10);
  await ev(() => { window.oyun.savunma.can = 100; window.oyun.savunma.canHedef = 100; window.bolum.malgun.sonCagri = -Infinity; });
  await katirCagir();
  await bekle(`${katirIfade}.durum === 'hucum'`, null, 2);
  await ev(() => { const k = window.bolum.katir; window.oyun.konumKoy({ x: window.bolum.harita.ARENA.x + 2 * k.yon, z: k.cizgiZ, yon: 0 }); window.__can0 = window.oyun.savunma.can; });
  await bekle(`Math.abs(window.oyun.govde.position.x - ${katirIfade}.konum.x) < 5.5`, null, 2);
  await dokun('.tus-kacin');
  await bekle(`${katirIfade}.durum === 'sendele'`, null, 4);
  const r3 = await ev(() => ({ s: window.bolum.katir.sonSonuc, d: window.__can0 - window.oyun.savunma.can }));
  await ev(() => { window.__d.koru = true; window.oyun.savunma.yenile(); });
  const ok = hucum && Math.abs(sure - KATIR.uyari) <= DT + 1e-6 && px.serit && px.hasar >= 30 && r1.s === 'darbe aldın' && r1.d === KATIR.hasar && r2.s === null && r2.d === 0 && r3.d === 0;
  yaz(70, 'Katır: uyarı 1,4 sn ve kırmızı şerit; şeritte kalan 25 hasar alır, yana çıkan ve Kaçın\'a dokunan almaz (b)', ok,
    `uyarı ${sure.toFixed(2)} sn; şerit ekranda hasar alanı ${px.hasar.toFixed(0)} px, uyarı ${px.uyari.toFixed(0)} px; şeritte: ${r1.s} (${r1.d}); 1,4 m yanda: ${r2.s ?? 'kurtuldu'} (${r2.d}); Kaçın (tap, yana adım): ${r3.s ?? 'kurtuldu'} (${r3.d})`);
}

async function katirPencere() {
  // (c) Koşu sonunda 2 sn sendeleme (vurma penceresi): katıra vurulur (tap), Malgun bu sürede saldırı başlatmaz.
  await katirHazir(190);
  await katirCagir();
  await bekle(`${katirIfade}.durum === 'sendele'`, null, 6);
  await ev(() => {
    const k = window.bolum.katir, m = window.bolum.malgun;
    window.__pen = { malgun: new Set(), t: 0 };
    const f = () => { if (k.durum === 'sendele') { window.__pen.malgun.add(m.durum); window.__pen.t = k.t; requestAnimationFrame(f); } };
    requestAnimationFrame(f);
    window.oyun.konumKoy({ x: k.konum.x - 2.2 * k.yon, z: k.konum.z + 1.5, yon: 0 });
    window.oyun.savas.hedef = k; window.oyun.savas.dokunarakSecildi = true; window.__kcan = k.can;
  });
  for (let j = 0; j < 3; j++) { await dokun('.tus-vurus'); await sn(0.45); }
  await bekle(`${katirIfade}.durum !== 'sendele'`, null, 3);
  const r = await ev(() => ({ sure: window.__pen.t, malgun: [...window.__pen.malgun], hasar: window.__kcan - window.bolum.katir.can }));
  const saldiri = r.malgun.filter((d) => ['uyari', 'saldir', 'cagir', 'hucumUyari', 'hucum'].includes(d));
  const ok = Math.abs(r.sure + DT - KATIR.pencere) <= 2 * DT && saldiri.length === 0 && r.hasar > 0;
  yaz(71, 'Katır: koşu sonrası 2 sn vurma penceresi; vurulur (tap), Malgun bu sürede saldırı başlatmaz (c)', ok,
    `pencere ${(r.sure + DT).toFixed(2)} sn; katıra ${r.hasar.toFixed(0)} hasar; Malgun durumları ${r.malgun.join(', ')}`);
}

async function katirOlum() {
  // (d) Katır 90 canla yere serilir (yan yatar, yerde kalır, arenadan çıkmaz); kalan hücumlar gelmez.
  await katirHazir(190);
  await katirCagir();
  await bekle(`${katirIfade}.durum === 'sendele'`, null, 6);
  const can0 = await ev(() => window.bolum.katir.can);
  let vurus = 0;
  for (let i = 0; i < 40 && (await ev(() => window.bolum.katir.canli)); i++) {
    await ev(() => { const k = window.bolum.katir; window.oyun.konumKoy({ x: k.konum.x + (k.durum === 'donus' ? 2.6 : -2.6) * k.yon, z: k.konum.z + 1.5, yon: 0 }); window.oyun.savas.hedef = k; window.oyun.savas.dokunarakSecildi = true; });
    await dokun('.tus-vurus'); await sn(0.45); vurus++;
  }
  await sn(1.5);
  const r = await ev(() => { const k = window.bolum.katir, h = window.bolum.harita; return { d: k.durum, canli: k.canli, ic: h.arenada(k.konum.x, k.konum.z), gorunur: k.grup.visible, yatis: k.yatis, c: window.bolum.malgun.cagriSayisi }; });
  await ev(() => { const m = window.bolum.malgun; m.yayaSayac = 9; m.sonCagri = -Infinity; });
  await sn(15);
  const c2 = await ev(() => window.bolum.malgun.cagriSayisi);
  const ok = can0 === KATIR.can && r.d === 'yerde' && !r.canli && r.ic && r.gorunur && r.yatis === 1 && c2 === r.c;
  yaz(72, 'Katır: 90 canla yere serilir (yan yatar, yerde kalır, arenada); kalan hücumlar gelmez (d)', ok,
    `can ${can0}, ${vurus} dokunuşla ${r.d}; yatış ${r.yatis}, görünür ${r.gorunur}, arenada ${r.ic}; sonra 15 sn ek çağrı ${c2 - r.c}`);
}

async function katirCizgi() {
  // (e) Çizgi oyuncunun hizasında, duvardan 3–6,5 m; Malgun şeritle çakışmaz (çizgi ortasından ≥4,5 m: şeritten ≥3 m).
  const sonuc = [];
  let ok = true;
  for (const [oz, aciklama] of [[-65.5, 'duvardan 3,0'], [-63.5, '5,0'], [-60, '8,5']]) {
    await katirHazir(190, oz);
    await ev(() => { window.__mz = Infinity; window.__mx = Infinity; window.__mv = 0; const k = window.bolum.katir, m = window.bolum.malgun, o = window.oyun; let once = null; const f = () => { if (k.durum === 'hucum' || k.durum === 'yavasla') { window.__mz = Math.min(window.__mz, Math.abs(m.konum.z - k.cizgiZ)); window.__mx = Math.min(window.__mx, Math.abs(m.konum.x - o.govde.position.x)); } const s = performance.now(); if (once && s > once.t) window.__mv = Math.max(window.__mv, Math.hypot(m.konum.x - once.x, m.konum.z - once.z) / ((s - once.t) / 1000)); once = { x: m.konum.x, z: m.konum.z, t: s }; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await katirCagir();
    await bekle(`${katirIfade}.durum === 'hucum'`, null, 3);
    const r = await ev(() => { const k = window.bolum.katir, h = window.bolum.harita; return { d: k.cizgiD, oyuncu: window.oyun.govde.position.z - h.ARENA.z, malgun: window.bolum.malgun.konum.z - h.ARENA.z }; });
    await bekle(`${katirIfade}.durum === 'sendele'`, null, 4);
    const [mz, mx, mv] = await ev(() => [window.__mz, window.__mx, window.__mv]);
    const bekl = Math.min(Math.max(Math.min(r.oyuncu, r.malgun - KATIR.malgunPay), KATIR.cizgi[0]), KATIR.cizgi[1]);
    const iyi = mv <= KATIR.malgunHiz && r.d >= KATIR.cizgi[0] - 1e-6 && r.d <= KATIR.cizgi[1] + 1e-6 && Math.abs(r.d - bekl) < 0.3 && mz >= KATIR.malgunPay - 0.05;
    ok &&= iyi;
    sonuc.push(`oyuncu ${r.oyuncu.toFixed(1)} m → çizgi ${r.d.toFixed(2)} m, Malgun çizgiden en az ${mz.toFixed(2)} m, oyuncudan yana ${mx.toFixed(1)} m, en hızlı ${mv.toFixed(2)} m/sn${iyi ? '' : ' ✗'}`);
  }
  yaz(73, 'Katır: hücum çizgisi oyuncunun hizasında, duvardan 3–6,5 m; Malgun şeritle çakışmaz (e)', ok, sonuc.join('; '));
}

async function katirE3() {
  // (f) Katır hücumu sürerken ekranda ≤6, saldıran ≤2 (Malgun + katır).
  await katirHazir(190);
  await ev(() => {
    const d = window.__d; d.enCokEkranda = 0;
    window.__k3 = { s: 0, e: 0 };
    const k = window.bolum.katir, m = window.bolum.malgun, o = window.oyun;
    const f = () => {
      const s = (['uyari', 'saldir', 'hucumUyari', 'hucum'].includes(m.durum) ? 1 : 0) + (k.saldiriyor ? 1 : 0) + window.bolum.korumalar.filter((y) => y.canli && ['uyari', 'savur', 'atil', 'saldir'].includes(y.durum)).length;
      window.__k3.s = Math.max(window.__k3.s, s);
      const v = o.kamera.position.clone();
      const e = [m, k, ...window.bolum.korumalar].filter((y) => y.canli && y.grup.visible && (v.copy(y.konum).setY(y.konum.y + 1).project(o.kamera), v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1)).length;
      window.__k3.e = Math.max(window.__k3.e, e + (d.enCokEkranda ?? 0) * 0);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  for (let i = 0; i < 2; i++) { await ev(() => { window.bolum.malgun.sonCagri = -Infinity; }); await katirCagir(); await bekle(`${katirIfade}.durum === 'bekle'`, null, 12); }
  await sn(4);
  const r = await ev(() => ({ ...window.__k3, genel: window.__d.enCokEkranda }));
  const ok = r.s <= 2 && r.e <= 6 && r.genel <= 6;
  yaz(74, 'Katır: hücum sürerken ekranda ≤6, saldıran ≤2 (f)', ok, `saldıran en çok ${r.s} (Malgun + katır), arena düşmanı ekranda en çok ${r.e}, genel sayaç ${r.genel}`);
}

async function katirKayma() {
  // (g) Ayak kayması: koşu ve yürüyüşte klip hızı × oynatma ≈ gerçek hız (±%30, rig-animasyon); oynatma sınır içinde.
  await katirHazir(190);
  await ev(() => {
    window.__ky = { kos: [], yuru: [] };
    const k = window.bolum.katir;
    const f = () => {
      const kr = k.model.k;
      if (kr) {
        const e = kr.eylem;
        if (k.durum === 'hucum') window.__ky.kos.push([k.hiz, e.get('kos').timeScale, kr.agirlik.get('kos') ?? 0]);
        if (k.durum === 'donus' || k.durum === 'gelis') window.__ky.yuru.push([k.hiz, e.get('yuru').timeScale, kr.agirlik.get('yuru') ?? 0, e.get('kos').timeScale]);
      }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await katirCagir();
  await bekle(`${katirIfade}.durum === 'bekle'`, null, 12);
  const r = await ev(() => window.__ky);
  const kos = r.kos.filter((x) => x[0] > 1 && x[2] > 0.5).map(([h, ts]) => Math.abs(ts * KATIR.kosDogal - h) / h);
  // Yürüyüş/geliş: yürü klibi baskınken (ağırlık > 0,9; geçiş kareleri hariç) klip hızı.
  const yuru = r.yuru.filter((x) => x[0] > 1 && x[2] > 0.9).map(([h, ts]) => Math.abs(ts * KATIR.yuruDogal - h) / h);
  const enKos = kos.length ? Math.max(...kos) : 1, enYuru = yuru.length ? Math.max(...yuru) : 1;
  const ok = kos.length > 10 && yuru.length > 10 && enKos <= KATIR.kayma && enYuru <= KATIR.kayma;
  yaz(75, 'Katır: ayak kayması (koşu ve yürüyüş klip hızı) eşik içinde (±%30) (g)', ok,
    `koşu ${kos.length} kare, en büyük sapma %${(enKos * 100).toFixed(0)} (oynatma ${r.kos[0]?.[1]?.toFixed(2)}); yürüyüş/geliş ${yuru.length} kare, en büyük sapma %${(enYuru * 100).toFixed(0)}`);
}

async function katirButce() {
  // (h) Bütçe: arenada katır hücumu sürerken (Parça 3 + katır) ve Parça 2+3 birlikte katır görünürken; her kare çizilir.
  await katirHazir(190);
  await ev(() => { window.__ciz = true; const d = window.__d; d.enCokCagri = 0; d.enCokUcgen = 0; });
  await katirCagir();
  await bekle(`${katirIfade}.durum === 'sendele'`, null, 4);
  const arena = await ev(() => { window.__ciz = false; return { c: window.__d.enCokCagri, t: window.__d.enCokUcgen, p: window.bolum.parcalar.satir() }; });
  // Parça 2+3: K3 önünden arenaya bakarken katır görünür (uyarıda).
  await ev(() => { const k = window.bolum.katir; k.grup.visible = true; });
  await ev(() => { window.__ciz = true; const d = window.__d; d.enCokCagri = 0; d.enCokUcgen = 0; });
  // Madde 67'nin Parça 2+3 noktaları (dört yön) + arenaya bakan noktalar.
  for (const [x, z] of SB3.butce23) for (const yon of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) { await konum(x, z, yon); await sn(0.3); }
  for (const [x, z, yon] of [[166, -48.5, Math.PI], [170, -51.5, Math.PI], [163, -46, Math.PI * 0.85]]) { await konum(x, z, yon); await sn(0.4); }
  const iki = await ev(() => { window.__ciz = false; return { c: window.__d.enCokCagri, t: window.__d.enCokUcgen, p: window.bolum.parcalar.satir() }; });
  const ok = [arena, iki].every((r) => r.c <= BUTCE.cagri && r.t <= BUTCE.ucgen);
  yaz(76, `Katır: bütçe arenada (hücum sürerken) ve Parça 2+3 ile (çizim ≤ ${BUTCE.cagri}, üçgen ≤ ${BUTCE.ucgen.toLocaleString('tr-TR')}) (h)`, ok,
    `arena (${arena.p}) + katır: ${arena.c} çağrı, ${arena.t.toLocaleString('tr-TR')} üçgen; Parça ${iki.p} + katır: ${iki.c} çağrı, ${iki.t.toLocaleString('tr-TR')} üçgen (gölge dahil; FPS iPhone'da ölçülmedi)`);
}


// ---------------------------------------------------------------- Kart 23: oyun saati ve oyuncu menüsü
/** 77a) Oyun saati: sanal saatte ilerler; duraklatma bayrağı açıkken kuklanın kurma zamanlayıcısı ve yağmacılar ilerlemez;
 *  bayrak kalkınca kurma kaldığı yerden sürer, darbe hemen inmez. */
async function oyunSaatiMaddesi() {
  await kuklaSahnesi();
  const t0 = await ev(() => window.__saat.oyunSaati());
  await sn(0.5);
  const t1 = await ev(() => window.__saat.oyunSaati());
  const ilerledi = Math.abs(t1 - t0 - 500) < 1;
  const geldi = await bekle(`o.savunma.durum === 'uyari' && o.savunma.t > 0.1 && o.savunma.t < ${UYARI_SURE} - 0.3`, null, 8);
  const anlik = () => ev(() => {
    const o = window.oyun;
    return { saat: window.__saat.oyunSaati(), durum: o.savunma.durum, t: o.savunma.t, can: o.savunma.can, sayac: JSON.stringify(o.savunma.sayac),
      y: o.yagmacilar.map((y) => `${y.durum}:${(y.t ?? 0).toFixed(4)}:${y.konum.x.toFixed(4)},${y.konum.z.toFixed(4)}`).join('|'),
      m: `${o.govde.position.x.toFixed(4)},${o.govde.position.z.toFixed(4)}` };
  });
  const once = await anlik();
  await ev(() => window.__saat.duraklat('menu'));
  await sn(1);
  const durgun = await anlik();
  const bayrak = await ev(() => window.__saat.menuDuraklatti());
  await ev(() => window.__saat.surdur('menu'));
  const kalkti = await ev(() => !window.__saat.menuDuraklatti());
  await sn(0.1);
  const sonra = await anlik();
  await ev(() => { window.oyun.savunma.acik = false; });
  const dondu = durgun.saat === once.saat && durgun.t === once.t && durgun.durum === once.durum && durgun.can === once.can && durgun.y === once.y && durgun.m === once.m && durgun.sayac === once.sayac;
  const surdu = sonra.durum === 'uyari' && sonra.t > once.t && sonra.t - once.t < 0.2 && sonra.sayac === once.sayac && Math.abs(sonra.saat - once.saat - 100) < 1;
  const ok = ilerledi && geldi && bayrak && kalkti && dondu && surdu;
  yaz('77a', 'Oyun saati: sanal saatte ilerler; duraklatılınca kurma ve düşmanlar durur, sonra kaldığı yerden sürer (darbe hemen inmez)', ok,
    `0,5 sn'de saat +${(t1 - t0).toFixed(0)} ms · uyarı ${geldi ? 'geldi' : 'gelmedi'} · duraklamada (1 sn) kurma t ${once.t.toFixed(3)} → ${durgun.t.toFixed(3)}, saat ${dondu ? 'dondu' : 'İLERLEDİ'} · devamda 0,1 sn sonra t ${sonra.t.toFixed(3)} (${sonra.durum}), sayaç ${sonra.sayac === once.sayac ? 'aynı' : 'DEĞİŞTİ'}`);
}


/** Menü sürgüsüne değer koyar (sürgü sürüklemenin yerine: input olayı, oyunun dinlediği olay). */
const surguKoy = (yer, ad, deger) => ev(({ yer, ad, deger }) => {
  const g = document.querySelector(`${yer} [data-ayar="${ad}"] input`);
  g.value = String(deger); g.dispatchEvent(new Event('input', { bubbles: true }));
  return Number(g.value);
}, { yer, ad, deger });
const surguOku = (yer, ad) => ev(({ yer, ad }) => Number(document.querySelector(`${yer} [data-ayar="${ad}"] input`).value), { yer, ad });
const gorunur = (secici) => ev((s) => { const e = document.querySelector(s); if (!e || e.closest('[hidden]')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, secici);
async function menuAc() { if (await ev(() => document.getElementById('menu').hidden)) await tikla('#menu-ac'); }
async function menuKapat() { if (!(await ev(() => document.getElementById('menu').hidden))) await tikla('#devam'); }
const anlikDurum = () => ev(() => {
  const o = window.oyun;
  return { saat: window.__saat.oyunSaati(), m: `${o.govde.position.x.toFixed(4)},${o.govde.position.z.toFixed(4)}`, kt: o.savunma.t, kd: o.savunma.durum,
    y: o.yagmacilar.map((y) => `${y.durum}:${(y.t ?? 0).toFixed(4)}:${y.konum.x.toFixed(4)},${y.konum.z.toFixed(4)}`).join('|') };
});

/** 77b) Menü açılır ve oyun durur; Devam ile sürer. */
async function menuDurur() {
  await kuklaSahnesi();
  await sn(0.5);
  await tikla('#menu-ac');
  const acildi = await gorunur('#menu') && await ev(() => window.__saat.menuDuraklatti());
  const once = await anlikDurum();
  await sn(1);
  const sonra = await anlikDurum();
  const dondu = JSON.stringify(once) === JSON.stringify(sonra);
  await tikla('#devam');
  const kapandi = await ev(() => document.getElementById('menu').hidden && !window.__saat.menuDuraklatti());
  await sn(0.5);
  const devam = await anlikDurum();
  await ev(() => { window.oyun.savunma.acik = false; });
  const ok = acildi && dondu && kapandi && Math.abs(devam.saat - sonra.saat - 500) < 1 && devam.y !== sonra.y;
  yaz('77b', 'Menü: ⏸ ile açılır, oyun durur (Manas, yağmacılar, kurma 1 sn değişmez); Devam ile kapanır ve oyun sürer', ok,
    `açıldı ${acildi} · 1 sn'de ${dondu ? 'hiçbir şey değişmedi' : `DEĞİŞTİ (${once.m} → ${sonra.m}, kukla t ${once.kt} → ${sonra.kt})`} · Devam: kapandı ${kapandi}, 0,5 sn'de saat +${(devam.saat - sonra.saat).toFixed(0)} ms, yağmacılar ${devam.y !== sonra.y ? 'hareket etti' : 'DURUYOR'}`);
}

async function menuJoystick() {
  try { await menuJoystickIc(); } finally { await menuKapat().catch(() => {}); }
}
/** 77c) Joystick basılıyken menü açılır: Devam'dan sonra Manas kendiliğinden yürümez; menü açıkken sol yarı joystick başlatmaz. */
async function menuJoystickIc() {
  const iz = (m) => { if (process.env.DENEME_AYRINTI) console.log('  77c:', m); };
  await temiz();
  const joy = { x: 160, y: 260, id: 5 };
  const g = await ev(() => window.__girdi);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [joy] });
  await girdiBekle(g + 1);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...joy, y: 200 }] });
  await sn(0.3);
  const yurudu = await ev(() => window.kontrol.hareket.y > 0.5);
  iz(`yürüdü ${yurudu}`);
  // İkinci parmak ⏸'ya dokunur (joystick parmağı basılı kalır).
  const { x, y } = await kutu('#menu-ac');
  const g0 = await ev(() => window.__girdi);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...joy, y: 200 }, { x, y, id: 6 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x, y, id: 6 }] }); // yalnız ⏸ parmağı kalkar
  await girdiBekle(g0 + 2);
  const ikiParmak = await ev(() => !document.getElementById('menu').hidden);
  const yol = ikiParmak ? 'iki parmak (joystick basılı)' : 'İKİ PARMAKLA AÇILMADI';
  iz(yol);
  if (await ev(() => document.getElementById('menu').hidden)) await tikla('#menu-ac');
  iz('menü açık');
  const birakildi = await ev(() => window.kontrol.hareket.x === 0 && window.kontrol.hareket.y === 0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...joy, y: 150 }] });
  await sn(0.1);
  const tasimadi = await ev(() => window.kontrol.hareket.y === 0);
  const g1 = await ev(() => window.__girdi);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await girdiBekle(g1 + 1);
  // Menü açıkken sol yarıya yeni dokunuş: joystick başlamaz.
  const g2 = await ev(() => window.__girdi);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 330, id: 8 }] });
  await girdiBekle(g2 + 1);
  iz('sol yarı');
  const joyYok = await ev(() => window.kontrol.joyId === null && window.kontrol.hareket.y === 0 && document.querySelector('.joy-taban').hidden);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: 120, y: 330, id: 8 }] });
  await girdiBekle(g2 + 2);
  await tikla('#devam');
  await sn(0.5); // menü açılmadan önceki hızın yavaşlaması (durma 0,1 sn) biter
  const m0 = await ev(() => window.oyun.govde.position.clone());
  await sn(1);
  const kaydi = await ev((m0) => Math.hypot(window.oyun.govde.position.x - m0.x, window.oyun.govde.position.z - m0.z), m0);
  const ok = yurudu && ikiParmak && birakildi && tasimadi && joyYok && kaydi < 0.05;
  yaz('77c', 'Menü: joystick basılıyken açılınca bırakılır; Devam\'dan sonra Manas kendiliğinden yürümez; menü açıkken sol yarı joystick başlatmaz', ok,
    `önce yürüdü ${yurudu} · ⏸ (${yol}) · açılınca bırakıldı ${birakildi}, parmak oynayınca ${tasimadi ? 'kımıldamadı' : 'YÜRÜDÜ'} · menüde sol yarı joystick ${joyYok ? 'başlatmadı' : 'BAŞLATTI'} · Devam'dan sonra (0,5–1,5 sn) ${kaydi.toFixed(3)} m kaydı`);
}

/** 77d) Sekme geçişi: her sekmede içerik görünür, öteki sekmeler gizli. */
async function menuSekmeler() {
  await menuAc();
  const sonuc = [];
  let ok = await ev(() => !document.querySelector('#menu section[data-icerik="oyun"]').hidden); // her açılış Oyun'da
  for (const s of ['goruntu', 'kontrol', 'oyun']) {
    await tikla(`#menu [data-sekme="${s}"]`);
    const r = await ev((s) => {
      const b = [...document.querySelectorAll('#menu section[data-icerik]')];
      const bu = b.find((x) => x.dataset.icerik === s);
      return { gorunur: !bu.hidden && bu.getBoundingClientRect().height > 40 && bu.querySelectorAll('button, input').length > 0, digerGizli: b.filter((x) => x !== bu).every((x) => x.hidden) };
    }, s);
    sonuc.push(`${s}: ${r.gorunur ? 'içerik var' : 'BOŞ'}${r.digerGizli ? '' : ', öteki sekme AÇIK'}`);
    ok &&= r.gorunur && r.digerGizli;
  }
  await menuKapat();
  yaz('77d', 'Menü: Oyun / Görüntü / Kontrol sekmeleri dokunuşla geçer, yalnız seçilen sekme görünür', ok, sonuc.join(' · '));
}

/** 77e) Ayar değişir, saklanır ve yeniden açılışta korunur; Görüntü 'varsayılana döndür' yalnız kendi ayarlarını döndürür. */
async function menuAyarSaklanir() {
  await menuAc();
  await tikla('#menu [data-sekme="goruntu"]');
  // Sürgüye dokunmatik dokunuş: değer dokunulan yere atlar (sol uca yakın).
  const sb = await p.locator('#menu [data-ayar="sarsinti"] input').boundingBox();
  await p.locator('#menu [data-ayar="sarsinti"] input').tap({ position: { x: Math.round(sb.width * 0.2), y: Math.round(sb.height / 2) } });
  await sn(0.1);
  const yeni = await surguOku('#menu', 'sarsinti');
  const sakli = await ev(() => JSON.parse(localStorage.getItem('kokcal.ince.1') ?? '{}').sarsinti);
  // Yeniden açılış: aynı tarayıcıda ikinci sayfa (kayıt yuvalarına yazmaz), menüdeki sürgü saklanan değerle gelir.
  const p2 = await p.context().newPage();
  await p2.addInitScript(() => { const y = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (!String(k).startsWith('kokcal.kayit')) y.call(this, k, v); }; });
  await p2.goto(ADRES);
  await p2.waitForSelector('#menu [data-ayar="sarsinti"] input', { state: 'attached', timeout: 60000 });
  const yeniden = await p2.evaluate(() => Number(document.querySelector('#menu [data-ayar="sarsinti"] input').value));
  await p2.close();
  // Varsayılana döndür: sarsıntı, efekt, görüş açısı döner; ses ve kamera hassasiyeti kalır.
  await surguKoy('#menu', 'fov', 70);
  await surguKoy('#menu', 'efektYogunluk', 0.5);
  await surguKoy('#menu', 'ses', 0.5);
  await surguKoy('#menu', 'kamHassas', 1.5);
  await tikla('#menu section[data-icerik="goruntu"] .m-sifir');
  const d = {};
  for (const k of ['sarsinti', 'efektYogunluk', 'fov', 'ses', 'kamHassas']) d[k] = await surguOku('#menu', k);
  const dondu = d.sarsinti === 60 && d.efektYogunluk === 1 && d.fov === 55 && d.ses === 0.5 && d.kamHassas === 1.5;
  // Geri: varsayılanlar.
  await surguKoy('#menu', 'ses', 0.8);
  await tikla('#menu [data-sekme="kontrol"]');
  await tikla('#menu section[data-icerik="kontrol"] .m-sifir');
  const son = await ev(() => JSON.parse(localStorage.getItem('kokcal.ince.1')));
  await menuKapat();
  const ok = yeni !== 60 && sakli === yeni && yeniden === yeni && dondu && son.ses === 0.8 && son.kamHassas === 1 && son.sarsinti === 60;
  yaz('77e', 'Menü: ekran sarsıntısı dokunuşla değişir, saklanır, yeniden açılışta korunur; Görüntü sekmesini döndürmek yalnız kendi ayarlarını döndürür', ok,
    `sarsıntı 60 → ${yeni}, saklanan ${sakli}, yeniden açılışta ${yeniden} · döndürünce ${JSON.stringify(d)} · sonda varsayılan ${son.ses === 0.8 && son.kamHassas === 1 && son.sarsinti === 60}`);
}

/** 77f) Zorluk menüden: Zorlu → saklanır, savuşturma penceresi ve İnce ayar görüntüsü eşitlenir; sonra Dengeli. */
async function menuZorluk() {
  await menuAc();
  await tikla('#menu [data-z="zorlu"]');
  const z = await ev(() => ({ s: localStorage.getItem('kokcal.zorluk'), b: document.querySelector('#menu [data-z="zorlu"]').textContent, c: document.querySelector('#menu [data-z="zorlu"]').classList.contains('secili') }));
  const zp = await surguOku('#panel', 'savusturPencere');
  await tikla('#menu [data-z="dengeli"]');
  const dp = await surguOku('#panel', 'savusturPencere');
  const ds = await ev(() => localStorage.getItem('kokcal.zorluk'));
  await menuKapat();
  const ok = z.s === 'zorlu' && z.c && z.b.includes('✓') && zp === 0.2 && ds === 'dengeli' && dp === SAVUSTUR_PENCERE;
  yaz('77f', 'Menü: zorluk seçilir (altın çerçeve + ✓), saklanır; savuşturma penceresi ve İnce ayar sürgüsü eşitlenir; Dengeli\'ye dönülür', ok,
    `Zorlu: saklanan ${z.s}, düğme "${z.b}", pencere ${zp} sn · Dengeli: saklanan ${ds}, pencere ${dp} sn`);
}

/** 77g) Kamera uzaklığı çarpanı: 1'de uzaklık değişmez; 1,2'de keşif uzaklığı ×1,2; sonra 1. */
async function menuKamera() {
  await temiz();
  await sn(3);
  const u1 = await ev(() => window.oyun.uzak);
  await menuAc();
  await tikla('#menu [data-sekme="kontrol"]');
  await surguKoy('#menu', 'kamCarpan', 1.2);
  await menuKapat();
  await sn(4);
  const u2 = await ev(() => window.oyun.uzak);
  await menuAc();
  await tikla('#menu [data-sekme="kontrol"]');
  await surguKoy('#menu', 'kamCarpan', 1);
  await menuKapat();
  await sn(4);
  const u3 = await ev(() => window.oyun.uzak);
  const ok = Math.abs(u1 - 4.5) < 0.05 && Math.abs(u2 / u1 - 1.2) < 0.02 && Math.abs(u3 - u1) < 0.02;
  yaz('77g', 'Menü: kamera uzaklığı çarpanı 1 iken keşif uzaklığı 4,5 m (değişmez); 1,2 yapınca ×1,2; 1\'e dönünce eski yerinde', ok,
    `1: ${u1.toFixed(3)} m · 1,2: ${u2.toFixed(3)} m (oran ${(u2 / u1).toFixed(3)}) · yeniden 1: ${u3.toFixed(3)} m`);
}

/** 77h) Yeni oyun: tek dokunuş silmez ('Emin misin'); 4 sn içinde ikinci dokunuş kaydı siler; zorluk ve ayarlar kalır. */
async function menuYeniOyun() {
  await ev(() => window.dispatchEvent(new Event('pagehide'))); // kayıt yazılsın (oyunun kendi kaydetme yolu)
  await uyu(300);
  const once = await ev(() => ['kokcal.kayit.0', 'kokcal.kayit.1'].filter((k) => localStorage.getItem(k) !== null));
  await menuAc();
  await tikla('#yenioyun');
  const ilk = await ev(() => ({ y: document.getElementById('yenioyun').textContent, k: ['kokcal.kayit.0', 'kokcal.kayit.1'].filter((k) => localStorage.getItem(k) !== null) }));
  await tikla('#yenioyun');
  let silindi = true;
  try { await p.waitForFunction(() => localStorage.getItem('kokcal.kayit.0') === null && localStorage.getItem('kokcal.kayit.1') === null, null, { polling: 20, timeout: 3000 }); } catch { silindi = false; }
  const kalan = await ev(() => ({ z: localStorage.getItem('kokcal.zorluk'), a: localStorage.getItem('kokcal.ince.1') !== null, y: document.getElementById('yenioyun').textContent }));
  await menuKapat();
  const ok = once.length > 0 && ilk.y.includes('Emin misin') && ilk.k.length === once.length && silindi && kalan.z === 'dengeli' && kalan.a && kalan.y === 'Yeni oyun';
  yaz('77h', 'Menü: Yeni oyun iki dokunuşla onaylanır; kayıt silinir, zorluk ve ayarlar kalır', ok,
    `önce yuva: ${once.join(', ') || 'yok'} · ilk dokunuş: "${ilk.y}", yuva ${ilk.k.length} · ikinci: kayıt ${silindi ? 'silindi' : 'SİLİNMEDİ'} · zorluk ${kalan.z}, ayarlar ${kalan.a ? 'duruyor' : 'SİLİNDİ'}`);
}

/** 77i) Erişilebilirlik (874×402): menüde her düğme, sekme ve sürgü ≥44×44 ve ekran içinde; yatay taşma yok; etiketler ≥15 px; ⏸ ≥44 ve tulumdan ≥12 px. */
async function menuOlcu() {
  await menuAc();
  const hatalar = [];
  let sayi = 0;
  for (const s of ['oyun', 'goruntu', 'kontrol']) {
    await tikla(`#menu [data-sekme="${s}"]`);
    const ogeler = p.locator('#menu button:visible, #menu input[type=range]:visible');
    const n = await ogeler.count();
    for (let i = 0; i < n; i++) {
      const o = ogeler.nth(i);
      await o.scrollIntoViewIfNeeded();
      const k = await o.boundingBox();
      const ad = await o.evaluate((e) => e.id || e.dataset.sekme || e.dataset.z || e.closest('[data-ayar]')?.dataset.ayar || e.textContent.trim().slice(0, 20));
      sayi++;
      if (!k || k.width < 44 || k.height < 44 || k.x < 0 || k.y < 0 || k.x + k.width > 874.5 || k.y + k.height > 402.5) hatalar.push(`${s}/${ad} ${k ? `${k.width.toFixed(0)}×${k.height.toFixed(0)} @${k.x.toFixed(0)},${k.y.toFixed(0)}` : 'yok'}`);
    }
    const r = await ev(() => {
      const ic = document.querySelector('#menu .m-icerik');
      const m = document.getElementById('menu');
      const enKucuk = Math.min(...[...document.querySelectorAll('#menu section:not([hidden]) .m-etiket span')].map((e) => parseFloat(getComputedStyle(e).fontSize)));
      return { tasma: ic.scrollWidth > ic.clientWidth || m.scrollWidth > m.clientWidth, enKucuk };
    });
    if (r.tasma) hatalar.push(`${s}: yatay taşma`);
    if (r.enKucuk < 15) hatalar.push(`${s}: etiket ${r.enKucuk} px`);
  }
  await menuKapat();
  const d = await ev(() => { const a = document.getElementById('menu-ac').getBoundingClientRect(); const t = document.querySelector('#hud .tulum').getBoundingClientRect(); const c = document.querySelector('#hud .cubuklar').getBoundingClientRect(); return { w: a.width, h: a.height, x: a.left, y: a.top, aralik: Math.min(t.left - a.right, c.left - a.right) }; });
  if (d.w < 44 || d.h < 44 || d.aralik < 12) hatalar.push(`⏸ ${d.w}×${d.h}, aralık ${d.aralik} px`);
  yaz('77i', 'Menü ölçüsü (874×402): her düğme, sekme ve sürgü ≥44×44 ve ekranda; yatay taşma yok; etiket ≥15 px; ⏸ ≥44 ve komşusundan ≥12 px', hatalar.length === 0,
    hatalar.length ? hatalar.slice(0, 6).join('; ') : `${sayi} öğe ölçüldü · ⏸ ${d.w}×${d.h} @${d.x.toFixed(0)},${d.y.toFixed(0)}, komşuya ${d.aralik.toFixed(0)} px`);
}

/** 77j) Geliştirici paneli: #bilgi ile açılır (Sahne), #bilgi örtülmez, eylem paneli kapatmaz, sekmeler geçer, oyun sürer. */
async function gelistiriciPaneli() {
  if (!(await ev(() => document.getElementById('panel').hidden))) await tikla('#bilgi');
  await tikla('#bilgi');
  const acik = await ev(() => !document.getElementById('panel').hidden && !document.querySelector('#panel section[data-icerik="sahne"]').hidden);
  const ortulmez = await ev(() => { const r = document.getElementById('bilgi').getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#bilgi'); });
  await tikla('#panel button', 'Kut\'u doldur');
  const acikKaldi = await ev(() => !document.getElementById('panel').hidden);
  const s0 = await ev(() => window.__saat.oyunSaati());
  await sn(0.5);
  const s1 = await ev(() => window.__saat.oyunSaati());
  const sekmeler = [];
  for (const s of ['olcum', 'ince', 'sahne']) {
    await tikla(`#panel [data-sekme="${s}"]`);
    sekmeler.push(await ev((s) => !document.querySelector(`#panel section[data-icerik="${s}"]`).hidden && [...document.querySelectorAll('#panel section[data-icerik]')].filter((x) => !x.hidden).length === 1, s));
  }
  await tikla('#bilgi');
  const kapandi = await ev(() => document.getElementById('panel').hidden);
  const ok = acik && ortulmez && acikKaldi && Math.abs(s1 - s0 - 500) < 1 && sekmeler.every(Boolean) && kapandi;
  yaz('77j', 'Geliştirici paneli: FPS kutusuyla Sahne sekmesinde açılır, kutuyu örtmez; Kut\'u doldur paneli kapatmaz; Ölçüm ve İnce ayar geçer; oyun sürer; kutuyla kapanır', ok,
    `açıldı ${acik} · #bilgi örtülmedi ${ortulmez} · eylemden sonra açık ${acikKaldi} · panel açıkken 0,5 sn'de saat +${(s1 - s0).toFixed(0)} ms · sekmeler ${sekmeler.join('/')} · kapandı ${kapandi}`);
}

/** 77k) Raporu kopyala her sekmede görünür; dokununca 'Kopyalandı' ya da #rapor dolu açılır. */
async function raporKopyala() {
  await tikla('#bilgi');
  const gorunen = [];
  for (const s of ['sahne', 'olcum', 'ince']) {
    await tikla(`#panel [data-sekme="${s}"]`);
    gorunen.push(await ev(() => { const r = document.getElementById('kopyala').getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.id === 'kopyala'; }));
  }
  await tikla('#kopyala');
  let sonuc = 'yok';
  try {
    await p.waitForFunction(() => document.getElementById('kopyala').textContent.includes('Kopyalandı') || (!document.getElementById('rapor').hidden && document.getElementById('rapor').value.length > 200), null, { polling: 20, timeout: 3000 });
    sonuc = await ev(() => (document.getElementById('kopyala').textContent.includes('Kopyalandı') ? 'pano: Kopyalandı' : `#rapor açıldı (${document.getElementById('rapor').value.split('\n').length} satır)`));
  } catch { sonuc = 'yok: ' + JSON.stringify(await ev(() => [document.getElementById('kopyala').textContent, document.getElementById('rapor').hidden, document.getElementById('rapor').value.length])); }
  await ev(() => { document.getElementById('rapor').hidden = true; });
  await tikla('#bilgi');
  const ok = gorunen.every(Boolean) && !sonuc.startsWith('yok');
  yaz('77k', 'Raporu kopyala: her sekmede başlıkta görünür (2 dokunuş); dokununca kopyalanır ya da rapor kutusu dolu açılır', ok, `görünür ${gorunen.join('/')} · ${sonuc}`);
}

/** 77l) İnce ayarları sıfırla: zorlu seçiliyken sıfırlama sonrası pencere zorlu değerinde kalır; oyuncu ayarı (ses) değişmez. */
async function inceSifirla() {
  await menuAc();
  await tikla('#menu [data-z="zorlu"]');
  await surguKoy('#menu', 'ses', 0.5);
  await menuKapat();
  await tikla('#bilgi');
  await tikla('#panel [data-sekme="ince"]');
  await surguKoy('#panel', 'savusturPencere', 0.4);
  await surguKoy('#panel', 'yurume', 3);
  await tikla('#incesifir');
  const r = { p: await surguOku('#panel', 'savusturPencere'), y: await surguOku('#panel', 'yurume'), s: await surguOku('#menu', 'ses'), z: await ev(() => localStorage.getItem('kokcal.zorluk')) };
  await tikla('#bilgi');
  // Geri: Dengeli, ses varsayılan.
  await menuAc();
  await tikla('#menu [data-z="dengeli"]');
  await surguKoy('#menu', 'ses', 0.8);
  await menuKapat();
  const son = await surguOku('#panel', 'savusturPencere');
  const ok = r.p === 0.2 && r.y === 2 && r.s === 0.5 && r.z === 'zorlu' && son === SAVUSTUR_PENCERE;
  yaz('77l', 'İnce ayarları sıfırla: sürgüler döner, seçili zorluk (Zorlu) yeniden uygulanır, oyuncu ayarı (ses) değişmez', ok,
    `sıfırlamadan sonra pencere ${r.p} sn (Zorlu 0,2), yürüme ${r.y}, ses ${r.s}, zorluk ${r.z} · sonda Dengeli, pencere ${son} sn`);
}

/** 77m) İlk açılış (zorluk seçilmemiş, ayrı bağlam): yalnız zorluk sorulur; seçilince katman kalkar, ⏸ görünür. */
async function ilkAcilis() {
  const b = await tarayici.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true });
  const q = await b.newPage();
  try {
    await q.goto(ADRES);
    await q.waitForSelector('#zorluk-sec button[data-z]', { timeout: 60000 });
    const r = await q.evaluate(() => { const k = document.getElementById('zorluk-sec'); return { bolum: k.querySelectorAll('[data-bolum]').length, z: k.querySelectorAll('button[data-z]').length, yazi: k.textContent.includes('⏸ menüsünden') }; });
    await q.locator('#zorluk-sec button[data-z="dengeli"]').tap();
    await q.waitForFunction(() => !document.getElementById('zorluk-sec'), null, { polling: 20, timeout: 10000 });
    const sonra = await q.evaluate(() => { const a = document.getElementById('menu-ac').getBoundingClientRect(); return { z: localStorage.getItem('kokcal.zorluk'), gorunur: !!document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2)?.closest('#menu-ac') }; });
    const ok = r.bolum === 0 && r.z === 3 && r.yazi && sonra.z === 'dengeli' && sonra.gorunur;
    yaz('77m', 'İlk açılış: yalnız zorluk sorulur (bölüm düğmesi yok); seçilince katman kalkar ve ⏸ görünür', ok,
      `bölüm düğmesi ${r.bolum}, zorluk düğmesi ${r.z}, '⏸ menüsünden' yazısı ${r.yazi} · seçim ${sonra.z}, ⏸ ${sonra.gorunur ? 'görünür' : 'ÖRTÜLÜ'}`);
  } finally { await b.close(); }
}

// ---------------------------------------------------------------- ana akış
let sunucu, tarayici;
try {
  derleme();
  sunucu = await sunucuAc();
  tarayici = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true });
  await baglam.addInitScript(({ tohum, dt, cizAralik }) => {
    try { localStorage.setItem('kokcal.zorluk', 'dengeli'); } catch { /* */ }
    let a = tohum >>> 0;
    window.__tohumla = (t) => { a = t >>> 0; };
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // Sanal saat: performance.now, olay damgası ve kare döngüsü denemenin elinde (bkz. "sayfa yardımcıları").
    let T = 1000, kare = 0;
    performance.now = () => T;
    Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get: () => T });
    const kuyruk = new Map();
    let no = 0;
    window.requestAnimationFrame = (f) => { kuyruk.set(++no, f); return no; };
    window.cancelAnimationFrame = (i) => { kuyruk.delete(i); };
    window.__girdi = 0; window.__tik = 0;
    addEventListener('pointerdown', () => { window.__girdi++; }, true);
    addEventListener('pointerup', () => { window.__girdi++; }, true);
    addEventListener('click', () => { window.__tik++; }, true);
    window.__ciz = false; // true: her kare çizilir (bütçe ölçümü)
    window.__adim = (n = 1) => {
      for (let i = 0; i < n; i++) {
        T += dt * 1000; kare++;
        const c = window.cizer;
        if (c && !c.__sarili) {
          // Çizim yalnız her cizAralik karede bir (yazılımsal çizim yavaş). Çizilmeyen karede çizimin yaptığı dünya
          // matrisi güncellemesi yine yapılır: oyun mantığı her kare aynı durumu görür.
          const ciz = c.render.bind(c);
          c.__sarili = true;
          c.render = (sahne, kam) => {
            if (window.__ciz || kare % cizAralik === 0) return ciz(sahne, kam);
            if (sahne.matrixWorldAutoUpdate) sahne.updateMatrixWorld();
            if (kam.parent === null && kam.matrixWorldAutoUpdate) kam.updateMatrixWorld();
          };
        }
        const cb = [...kuyruk.values()];
        kuyruk.clear();
        for (const f of cb) { try { f(T); } catch (e) { setTimeout(() => { throw e; }); } }
      }
      return T;
    };
  }, { tohum: TOHUM, dt: DT, cizAralik: CIZ_ARALIK });
  p = await baglam.newPage();
  cdp = await baglam.newCDPSession(p);
  // Yavaş makine taklidi: DENEME_YAVAS=3 npm run deneme (tarayıcı CPU'su 3 kat kısılır).
  if (YAVAS > 1) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: YAVAS }); console.log(`   (CPU ${YAVAS} kat kısıldı)`); }
  p.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text()); });
  p.on('pageerror', (e) => hatalar.push(String(e)));
  if (await acilis()) {
    for (const [no, ad, f] of [[10, 'Bütçe', butce], [3, 'Manas', manas], [4, 'Yağmacı grubu', yagmacilar], [5, 'Okçu ve tüfekçi', uzakcilar], [6, 'Kurt, gözcü, kalkanlı', digerleri], [7, 'Patronlar', patronlar], [8, 'Almambet', almambet], [9, 'Kut', kut], [11, 'Duvar çarpışması', duvarCarpismasi], [12, 'Kişilik ve eşzamansız saldırı', kisilik], [15, 'Malgun aşama 1', malgunAsama1], [16, 'Kırmızı saldırıdan kaçınma', kirmiziKacinma], [17, 'Savuşturma penceresi', savusturmaPenceresi], [18, 'Gözcü görüş konisi', gozcuKonisi], [19, 'Kurt ve kalkanlı', kurtKalkanli], [20, 'Duraksama', tepkiDuraksama], [21, 'Kaçmaz', tepkiKacmaz], [22, 'Tepkilerle uyarı arası', tepkiUyariAra], [23, 'Kalkanlı yön', kalkanliYon], [24, 'Hareket doğallığı', hareketDogalligi], [25, 'Yada taşı moral', yadaTasiMoral], [26, 'Ayak kayması', ayakKaymasi], [27, 'Tüfekçinin dibine girme', tufekciDibe], [28, 'Gözcü gizlenme penceresi', gozcuPencere], [29, 'En çok 2 saldıran', ikiSaldiran], [30, 'Yağmacı gizlenme', yagmaciGizlenme], [31, 'Kurt rüzgârı', kurtRuzgar], [32, 'Son görülen yer', sonGorulenYer], [33, 'İşaret sınırı', isaretSiniri], [34, 'Tüfekçi dipçiği', tufekciDipcik], [35, 'Kıvılcım', efektKivilcim], [36, 'Toz', efektToz], [37, 'Namlu dumanı', efektNamlu], [38, 'Parçacık bütçesi', efektButce], [39, 'Efekt havuzu', efektHavuz], [40, 'Malgun çift yere vurma tozu', efektMalgunIkinci], [68, 'Deneme alanında katır yok', katirDenemeAlani], ['77a', 'Oyun saati', oyunSaatiMaddesi], ['77b', 'Menü durur', menuDurur], ['77c', 'Menü joystick', menuJoystick], ['77d', 'Menü sekmeleri', menuSekmeler], ['77e', 'Menü ayar saklanır', menuAyarSaklanir], ['77f', 'Menü zorluk', menuZorluk], ['77g', 'Menü kamera', menuKamera], ['77h', 'Menü yeni oyun', menuYeniOyun], ['77i', 'Menü ölçüsü', menuOlcu], ['77j', 'Geliştirici paneli', gelistiriciPaneli], ['77k', 'Raporu kopyala', raporKopyala], ['77l', 'İnce ayar sıfırla', inceSifirla], ['77m', 'İlk açılış', ilkAcilis]]) {
      if (SADECE && no && !SADECE.includes(no)) continue;
      try { await f(); } catch (e) { yaz(no, ad, false, `deneme çöktü: ${String(e.message ?? e).split('\n')[0]}`); }
    }
    if (hatalar.length) yaz(2, 'Açılış: deneme boyunca konsol hatası', false, hatalar.slice(0, 3).join(' | '));
    // Kart 17: Sarı-Bel (deneme alanından sonra, panelden dokunarak geçilir).
    const sbMaddeler = [[42, 'Sarı-Bel yürüyüş', sbYuruyus], [43, 'Sarı-Bel kovalama', sbKovalama], [44, 'Sarı-Bel E.3', sbE3], [47, 'Sarı-Bel koşu', sbKosu], [48, 'Sarı-Bel K2 doğuş', sbK2Dogus], [45, 'Sarı-Bel bütçe', sbButce], [46, 'Sarı-Bel gizli yer ve parça', sbGizliParca], [49, 'Sarı-Bel Parça 2 yükleme', sb2Parca], [51, 'Parça 2 yürüyüş', sb2Yuruyus], [52, 'Parça 2 yolda kalma', sb2YoldaKalir], [53, 'Balbal düzlüğü', sb2Balbal], [54, 'Parça 2 E.3', sb2E3], [55, 'Dere kokusu', sb2Koku], [56, 'Gİ3', sb2Gi3], [57, 'Ateş kesme', sb2Ates], [58, 'Parça 2 bütçe', sb2Butce], [59, 'Parça 3 yükleme', sb3Parca], [60, 'Parça 3 yürüyüş', sb3Yuruyus], [61, 'Kemik boğazı', sb3Bogaz], [62, 'Malgun arenası', sb3Malgun], [63, 'Patronda ölüm', sb3Olum], [65, 'Katır çizgisi', sb3Katir], [66, '4c ışığı', sb3Isik], [67, 'Parça 3 bütçe', sb3Butce], [69, 'Katır çağrısı', katirCagri], [70, 'Katır uyarısı', katirUyari], [71, 'Katır vurma penceresi', katirPencere], [72, 'Katırın yıkılışı', katirOlum], [73, 'Katır çizgisi', katirCizgi], [74, 'Katır E.3', katirE3], [75, 'Katır ayak kayması', katirKayma], [76, 'Katır bütçesi', katirButce], [64, 'Sarı-Bel sonu (sayfayı yeniden açar)', sb3Son], [50, 'Ara sahne (sayfayı yeniden açar)', sb2AraSahne]];
    if (!SADECE || SADECE.some((n) => n >= 41)) {
      const hata0 = hatalar.length;
      let acik = false;
      try { acik = await sbAcilis(); } catch (e) { yaz(41, 'Sarı-Bel açılış', false, `deneme çöktü: ${String(e.message ?? e).split('\n')[0]}`); }
      for (const [no, ad, f] of sbMaddeler) {
        if (SADECE && !SADECE.includes(no)) continue;
        if (!acik) { yaz(no, `${ad}: denenemedi (Sarı-Bel açılmadı)`, false); continue; }
        try { await f(); } catch (e) { yaz(no, ad, false, `deneme çöktü: ${String(e.message ?? e).split('\n')[0]}`); }
      }
      if (hatalar.length > hata0) yaz(41, 'Sarı-Bel: deneme boyunca konsol hatası', false, hatalar.slice(hata0, hata0 + 3).join(' | '));
    }
  } else for (const no of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 68]) yaz(no, 'denenemedi (açılış düştü)', false);
} catch (e) {
  yaz(0, 'Deneme seti kurulamadı', false, String(e.message ?? e));
} finally {
  await tarayici?.close().catch(() => {});
  if (sunucu) sunucuKapat(sunucu);
}

// ---------------------------------------------------------------- 11. Özet
const dusen = sonuclar.filter((s) => !s.gecti);
console.log('\n— Özet —');
for (const s of sonuclar) console.log(`${s.gecti ? '✅' : '❌'} ${s.no}. ${s.ad}`);
console.log(`Toplam süre: ${Math.round((Date.now() - basla) / 1000)} sn · ${sonuclar.length - dusen.length}/${sonuclar.length} geçti`);
// Parmak izi (Kart 08): ölçülen değerlerin özeti. Sanal saatle her makinede ve hızda aynı olmalı (açılış süresi hariç).
const iz = createHash('sha1').update(JSON.stringify(sonuclar.filter((s) => s.no > 2).map((s) => [s.no, s.gecti, s.not]))).digest('hex').slice(0, 12);
console.log(`Parmak izi: ${iz}`);
if (dusen.length) {
  for (const s of dusen) console.log(`DÜŞTÜ: ${s.no}. ${s.ad}${s.not ? ' (' + s.not + ')' : ''}`);
  process.exit(1);
}
process.exit(0);
