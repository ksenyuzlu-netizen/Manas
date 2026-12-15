// Kökcal deneme seti (Kart 01, Kural F.6): tek komutla oyundaki her sistemi dener.
// Kullanım: cd oyun && npm run deneme      (bir madde düşerse çıkış kodu 1)
// Yöntem: kendi geliştirme sunucusunu açar; Playwright, swiftshader, 874×402, dokunmatik taklit (tap / CDP dokunuş).
// Rastgelelik: Math.random sabit tohumla (mulberry32) değiştirilir; süreler OYUN saniyesiyle (kare dt toplamı) ölçülür.
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OYUN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.DENEME_PORT ?? 5199);
const ADRES = `http://localhost:${PORT}/`;
const TOHUM = 20261215;
const BUTCE = { cagri: 1000, ucgen: 750_000 }; // Kural E.1
const UYARI_SURE = 0.7; // dengeli zorluk (zorluk.ts)
const basla = Date.now();
// Geliştirirken yalnız bazı maddeler: DENEME_SADECE=3,7 npm run deneme
const YAVAS = Number(process.env.DENEME_YAVAS ?? 1);
const SADECE = process.env.DENEME_SADECE ? process.env.DENEME_SADECE.split(',').map(Number) : null;
const sonuclar = []; // { no, ad, gecti, not }

function yaz(no, ad, gecti, not = '') {
  sonuclar.push({ no, ad, gecti, not });
  console.log(`${gecti ? '✅' : '❌'} ${no}. ${ad}${not ? ' · ' + not : ''}`);
}
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- 1. Derleme
function derleme() {
  try {
    execSync('npx tsc --noEmit', { cwd: OYUN, stdio: 'pipe' });
    execSync('npx vite build', { cwd: OYUN, stdio: 'pipe' });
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
let p, cdp;
const hatalar = [];
const ev = (f, a) => p.evaluate(f, a);
/** Oyun saniyesiyle koşul bekler (in-page izleyicinin saati). */
async function bekle(kosul, arg, oyunSn, gercekMs = oyunSn * 4000 + 5000) {
  try {
    await p.waitForFunction(({ k, a, sn }) => {
      const d = window.__d;
      if (d.__bekleBas === undefined) d.__bekleBas = d.saat;
      if (new Function('o', 'd', 'a', `return (${k})`)(window.oyun, d, a)) { d.__bekleBas = undefined; return true; }
      if (d.saat - d.__bekleBas > sn) { d.__bekleBas = undefined; throw new Error('süre doldu'); }
      return false;
    }, { k: kosul, a: arg, sn: oyunSn }, { polling: 'raf', timeout: gercekMs });
    return true;
  } catch {
    await ev(() => { window.__d.__bekleBas = undefined; });
    return false;
  }
}
const sn = (oyunSn) => bekle('false', null, oyunSn); // yalnız bekler (hep "süre doldu")
/** Hızlı dokunuş (CDP dokunmatik olayı): Playwright tap'i önce iki kare bekler, yavaş taklitte çift dokunuş ve savuşturma geç kalır. */
const kutular = new Map();
async function dokun(secici, damga) {
  let k = kutular.get(secici);
  if (!k) { k = await p.locator(secici).boundingBox(); if (secici.startsWith('.tus-')) kutular.set(secici, k); }
  const x = k.x + k.width / 2, y = k.y + k.height / 2;
  // İki olay beklemeden art arda gönderilir; tarayıcı geliş anında damgalar. (Birincinin yanıtı beklenirse sayfa bir kare
  // çizene dek gecikiyor, damgalar ~200 ms ayrılıp kısa dokunuş "ağır vuruş" sayılıyordu. Elle damga ise saat kaymalı.)
  // damga verilirse (sn, çağ başından) iki olay ona göre damgalanır: yalnız aralarındaki farkın önemli olduğu yerde.
  const d = damga === undefined ? [{}, {}] : [{ timestamp: damga }, { timestamp: damga + 0.03 }];
  await Promise.all([
    cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 3 }], ...d[0] }),
    cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], ...d[1] }),
  ]);
}
/** Basılı tut (CDP dokunuşu): ağır vuruş, Güç. */
async function basiliTut(secici, ms) {
  const k = await p.locator(secici).boundingBox();
  const x = k.x + k.width / 2, y = k.y + k.height / 2;
  void cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 7 }] });
  await uyu(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
/** Gösterge panelindeki bir düğme (main.ts panel eylemleri). */
async function panel(yazi) {
  if (await ev(() => document.getElementById('panel').hidden)) await dokun('#bilgi');
  await p.locator('#panel button', { hasText: yazi }).first().tap();
  await dokun('#bilgi');
}
/** Temiz başlangıç: Yeni oyundaki gibi, düşmanlar başta; saldıran kukla kapalı, can korunur. */
async function temiz(kukla = false) {
  await ev((k) => { const o = window.oyun; o.yenidenBasla(); o.savunma.acik = k; o.savas.hedef = null; window.__d.koru = true; }, kukla);
  await sn(0.3);
}
const konum = (x, z, yon = 0) => ev(({ x, z, yon }) => window.oyun.konumKoy({ x, z, yon }), { x, z, yon });

// ---------------------------------------------------------------- izleyici (her kare)
function izleyiciKur() {
  return ev(() => {
    const o = window.oyun;
    const d = (window.__d = { saat: 0, koru: true, enCokSaldiran: 0, enCokHak: 0, enCokCagri: 0, enCokUcgen: 0, adimlar: [], turler: [], yuvarlandi: false, yagmaciSavurdu: false, kutEnCok: 0, sonAn: performance.now() });
    const yakinlar = () => [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar];
    const hepsi = () => [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar, ...o.gozculer];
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
    // Darbe bir sonraki karede: t + kare >= süre (kare ~ en çok 0,1 oyun sn).
    const geldi = await bekle(`(() => { const s = ${ifade}; return s.durum === 'uyari' && !s.kirmizi && s.sure - s.t <= 0.2; })()`, null, oyunSn);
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
  const hazir = await p.waitForFunction(() => window.oyun?.model?.hazir === true, null, { timeout: 120000 }).then(() => true, () => false);
  const bilgi = hazir ? await ev(() => ({ klip: window.oyun.model.eylem.size, adlar: [...window.oyun.model.eylem.keys()] })) : { klip: 0 };
  // Yazılımsal çizimde kare ~175 ms, dokunuş oyuna 250–500 ms geç ulaşıyor; oyunun gerçek saatle eskiyen pencereleri
  // (0,2 sn tampon, 0,25 sn savuşturma) kaçıyor. Çizim çözünürlüğü yarıya iner (tuval yine 874×402; çağrı/üçgen sayısı değişmez).
  if (hazir) await ev(() => window.cizer.setPixelRatio(0.5));
  await izleyiciKur().catch(() => {});
  // Kare süresini izleyiciye ekle (savuşturma zamanlaması için).
  await ev(() => { const d = window.__d; let son = performance.now(); const f = () => { const s = performance.now(); d.kare = Math.min((s - son) / 1000, 0.1); son = s; requestAnimationFrame(f); }; requestAnimationFrame(f); }).catch(() => {});
  await uyu(1500);
  const ok = hazir && bilgi.klip === 15 && hatalar.length === 0;
  yaz(2, 'Açılış (hatasız yükleme, Manas modeli ve 15 klip)', ok,
    !hazir ? 'Manas modeli 120 sn içinde yüklenmedi' : bilgi.klip !== 15 ? `klip sayısı ${bilgi.klip}/15` : hatalar.length ? `konsol hatası: ${hatalar[0]}` : `${((Date.now() - t0) / 1000).toFixed(1)} sn`);
  return hazir;
}

// ---------------------------------------------------------------- 3. Manas
async function manas() {
  const notlar = [];
  // a) Hafif zincir: kukla 1'in (0, 7) önünde üç dokunuş; 1-2-3 sırayla.
  // Zamanlamaya duyarlı (tampon 0,2 sn ve zincir arası 0,4 sn gerçek saatle): en çok 3 deneme.
  let z, zincirOk = false;
  for (let deneme = 0; deneme < 3 && !zincirOk; deneme++) {
    await temiz();
    await konum(0, 5.6, 0);
    await ev(() => { const d = window.__d; d.adimlar = []; d.turler = []; window.__isabet0 = window.oyun.savas.isabet; });
    for (let i = 1; i <= 3; i++) {
      await dokun('.tus-vurus');
      // Sonraki dokunuş iptal anından hemen önce (tampon gerçek saniyeyle eskir; yavaş taklitte erken basış düşer).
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
  await basiliTut('.tus-vurus', 450);
  await sn(1.5);
  const agir = await ev(() => window.__d.turler.includes('agir'));
  if (!agir) notlar.push('ağır vuruş başlamadı');

  // d) Yuvarlanma: Kaçın'a çift dokunuş.
  // İkinci dokunuş, ilki oyuna ulaşınca (kaçınma başladı) hemen gönderilir: ayrı karede ve 0,3 sn çift dokunma aralığında.
  // Yavaş taklitte iki dokunuş aynı kareye düşerse tek sayılır (kontrol.ts tuş başına tek kayıt); en çok 3 deneme.
  let yuv = false;
  for (let i = 0; i < 3 && !yuv; i++) {
    await ev(() => { window.__d.yuvarlandi = false; });
    // Damgalar açık verilir: iki dokunuş arası tam 150 ms (yalnız fark önemli; saat kayması etkisiz). İkincisi ilk dokunuş
    // oyuna ulaştıktan sonra gönderilir: ayrı karede işlenir. Böylece makine hızından bağımsız.
    const t = Date.now() / 1000;
    await dokun('.tus-kacin', t);
    await bekle('o.kacinSure > 0', null, 2);
    await dokun('.tus-kacin', t + 0.15);
    await sn(0.8);
    yuv = await ev(() => window.__d.yuvarlandi);
    if (!yuv) await sn(0.6);
  }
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
    await basiliTut('.tus-guc', 150);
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
  const doldu = await ev(() => window.__d.kutEnCok > 0); // önceki vuruş/savuşturmalarla doldu mu
  await temiz();
  await panel('Kut\'u doldur');
  const tam = await ev(() => window.oyun.savas.kut >= window.oyun.savas.kutEn);
  await dokun('#hud .kut');
  const cagrildi = await bekle('o.cilten.aktif', null, 2);
  yaz(9, 'Kut (vuruşla dolar, Kırk Çilten çağrılır)', doldu && tam && cagrildi, `dövüşte en çok %${Math.round(await ev(() => window.__d.kutEnCok))} · panelle dolu ${tam} · çağrıldı ${cagrildi}`);
  await sn(1);
}

// ---------------------------------------------------------------- 10. Bütçe
async function butce() {
  // Her bölgede birer kare ölç (izleyici en yüksekleri tutar); patron arenaları dahil.
  await temiz();
  for (const [x, z] of [[0, 3], [-30, 20], [25, 22], [-5, 50], [12, -2]]) { await konum(x, z, 0); await sn(1); }
  const r = await ev(() => ({ c: window.__d.enCokCagri, t: window.__d.enCokUcgen }));
  yaz(10, `Bütçe (çizim ≤ ${BUTCE.cagri}, üçgen ≤ ${BUTCE.ucgen.toLocaleString('tr-TR')}, E.1)`, r.c <= BUTCE.cagri && r.t <= BUTCE.ucgen,
    `en çok ${r.c} çağrı, ${r.t.toLocaleString('tr-TR')} üçgen`);
}

/** Bütçe ölçüldükten sonra: gölge haritası kapanır. Yazılımsal çizimde kare ~90 → ~60 ms, dokunuş gecikmesi 250 ms
 *  savuşturma penceresinin altına iner. Yalnız çizim değişir; oyun mantığı, süreler, girdiler aynı. */
async function golgeKapat() {
  await ev(() => { window.cizer.shadowMap.enabled = false; });
  await ev(() => { const o = window.oyun; let s = o.govde; while (s.parent) s = s.parent; s.traverse((m) => { const ml = m.material; if (ml) for (const x of Array.isArray(ml) ? ml : [ml]) x.needsUpdate = true; }); });
  await sn(2);
  const olc = () => ev(() => new Promise((r) => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
  let fps = await olc();
  // Makine yavaşsa çözünürlük kademeli iner (dokunuş gecikmesi, oyunun gerçek saatli pencerelerinin altında kalsın).
  for (const oran of [0.35, 0.25, 0.15]) {
    if (fps >= 12) break;
    await ev((x) => window.cizer.setPixelRatio(x), oran);
    await sn(1);
    fps = await olc();
    console.log(`   (yavaş: çözünürlük ${oran})`);
  }
  console.log(`   (deneme kare hızı, gölgesiz: ${fps.toFixed(1)} kare/sn)`);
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

// ---------------------------------------------------------------- ana akış
let sunucu, tarayici;
try {
  derleme();
  sunucu = await sunucuAc();
  tarayici = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const baglam = await tarayici.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true });
  await baglam.addInitScript((tohum) => {
    try { localStorage.setItem('kokcal.zorluk', 'dengeli'); } catch { /* */ }
    let a = tohum >>> 0;
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, TOHUM);
  p = await baglam.newPage();
  cdp = await baglam.newCDPSession(p);
  // Yavaş makine taklidi: DENEME_YAVAS=3 npm run deneme (tarayıcı CPU'su 3 kat kısılır).
  if (YAVAS > 1) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: YAVAS }); console.log(`   (CPU ${YAVAS} kat kısıldı)`); }
  p.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text()); });
  p.on('pageerror', (e) => hatalar.push(String(e)));
  if (await acilis()) {
    // Bütçe önce, gölgeler açıkken ölçülür; sonra gölgeler kapanır (bkz. golgeKapat).
    for (const [no, ad, f] of [[10, 'Bütçe', butce], [0, '', golgeKapat], [3, 'Manas', manas], [4, 'Yağmacı grubu', yagmacilar], [5, 'Okçu ve tüfekçi', uzakcilar], [6, 'Kurt, gözcü, kalkanlı', digerleri], [7, 'Patronlar', patronlar], [8, 'Almambet', almambet], [9, 'Kut', kut], [11, 'Duvar çarpışması', duvarCarpismasi], [12, 'Kişilik ve eşzamansız saldırı', kisilik]]) {
      if (SADECE && no && !SADECE.includes(no)) continue;
      try { await f(); } catch (e) { yaz(no, ad, false, `deneme çöktü: ${String(e.message ?? e).split('\n')[0]}`); }
    }
    if (hatalar.length) yaz(2, 'Açılış: deneme boyunca konsol hatası', false, hatalar.slice(0, 3).join(' | '));
  } else for (const no of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) yaz(no, 'denenemedi (açılış düştü)', false);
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
if (dusen.length) {
  for (const s of dusen) console.log(`DÜŞTÜ: ${s.no}. ${s.ad}${s.not ? ' (' + s.not + ')' : ''}`);
  process.exit(1);
}
process.exit(0);
