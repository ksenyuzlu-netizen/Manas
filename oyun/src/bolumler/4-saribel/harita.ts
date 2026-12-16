/**
 * Kart 17: Sarı-Bel haritası (plan: docs/mekan/9.2-saribel-harita.md). Yalnız veri ve geometri hesabı; sahne yok.
 * Eksenler: x doğu, z güney (kuzey = −z), metre. Destandan uyarlama, gerçek yer doğrulanmadı (B.7).
 *
 * Yürünebilir alan = yol düğümleri çizgisi boyunca kapsüller (yol eni 5 m) + dikdörtgenler (çayır, kıvrım cepleri, K2 düzlüğü).
 * zeminY: yürünebilir alanın içinde o şeklin yüksekliği; dışında şekillerin kenarlarına uzaklıkla ağırlıklı karışım
 * (kenarda süreklidir). Sık çağrıldığı için açılışta 0,5 m ızgaraya önceden hesaplanır (teknik sanatçı).
 */

export interface Nokta3 { x: number; z: number; y: number }
export interface Dikdortgen { x1: number; x2: number; z1: number; z2: number; y: number; ad: string }
interface Kapsul { a: Nokta3; b: Nokta3; w: number }

/** Ana yol: K1 → çayır → rampa (3 kol, 2 kıvrım) → K2. Yol izleme (düğüm düğüm) bu çizgiyi kullanır. */
export const YOL: Nokta3[] = [
  { x: -28, z: 36, y: 0 }, // K1
  { x: -12, z: 22, y: 0 },
  { x: 0, z: 4, y: 0 },
  { x: 0, z: -10, y: 0 }, // rampa dibi
  { x: 40, z: -10, y: 8 }, // kol 1 sonu
  { x: 45, z: -16, y: 8 }, // kıvrım 1
  { x: 40, z: -22, y: 8 }, // kol 2 başı
  { x: 0, z: -22, y: 16 }, // kol 2 sonu
  { x: -5, z: -28, y: 16 }, // kıvrım 2
  { x: 0, z: -34, y: 16 }, // kol 3 başı
  { x: 40, z: -34, y: 24 }, // kol 3 sonu
  { x: 48, z: -34, y: 24 }, // K2
];
export const YOL_YARI_EN = 2.5;

/** Gİ2 patikası: kıvrım 1'in güneydoğu köşesinden aşağı inen dar yol. */
const PATIKA: Kapsul = { a: { x: 48, z: -9, y: 8 }, b: { x: 55, z: -2.5, y: 5 }, w: 1.2 };

export const ALANLAR: Dikdortgen[] = [
  { ad: 'çayır', x1: -35, x2: 35, z1: 2, z2: 47, y: 0 },
  { ad: 'kıvrım 1', x1: 40, x2: 50, z1: -24.5, z2: -7.5, y: 8 },
  { ad: 'kıvrım 2', x1: -10, x2: 0, z1: -36.5, z2: -19.5, y: 16 },
  { ad: 'K2 düzlüğü', x1: 40, x2: 54, z1: -39, z2: -29, y: 24 }, // Parça 2 (balbal düzlüğü) girişi; ötesi Kart 18
];
/** Gİ2 sekisi (patikanın sonu). */
const SEKI: Dikdortgen = { ad: 'Gİ2 sekisi', x1: 53.5, x2: 58, z1: -4, z2: 0, y: 5 };

const KAPSULLER: Kapsul[] = [];
for (let i = 0; i + 1 < YOL.length; i++) KAPSULLER.push({ a: YOL[i], b: YOL[i + 1], w: YOL_YARI_EN });
KAPSULLER.push(PATIKA);
const DIKDORTGENLER = [...ALANLAR, SEKI];

export const KAYIT_NOKTALARI = { K1: { x: -28, z: 36, yon: Math.atan2(16, -14) }, K2: { x: 48, z: -34, yon: Math.PI / 2 } } as const;
export const GIZLI_YERLER = [
  { ad: 'Gİ1', x: -33.5, z: 12 }, // çayırın batı kenarı, kaya arkası
  { ad: 'Gİ2', x: 56, z: -2 }, // kıvrım 1'in altı, sekide
];
/** Parça sınırları (Parça 2, K2'nin arkasında başlar; plan §5, §7). */
export const PARCA2_SINIRI = { x: 46 }; // kol 3 sonundan sonra, K2 düzlüğünde

// ---------------------------------------------------------------- şekil hesapları
function kapsulYakin(k: Kapsul, x: number, z: number): { d: number; t: number; px: number; pz: number } {
  const dx = k.b.x - k.a.x, dz = k.b.z - k.a.z;
  const L2 = dx * dx + dz * dz || 1e-6;
  const t = Math.max(0, Math.min(1, ((x - k.a.x) * dx + (z - k.a.z) * dz) / L2));
  const px = k.a.x + dx * t, pz = k.a.z + dz * t;
  return { d: Math.hypot(x - px, z - pz), t, px, pz };
}

/** Bir şekle kenar uzaklığı (içeride 0) ve o şeklin bu noktadaki yüksekliği. */
function sekilUzak(x: number, z: number, out: { d: number; y: number }[]): void {
  out.length = 0;
  for (const k of KAPSULLER) {
    const c = kapsulYakin(k, x, z);
    out.push({ d: Math.max(0, c.d - k.w), y: k.a.y + (k.b.y - k.a.y) * c.t });
  }
  for (const r of DIKDORTGENLER) {
    const dx = Math.max(r.x1 - x, 0, x - r.x2), dz = Math.max(r.z1 - z, 0, z - r.z2);
    out.push({ d: Math.hypot(dx, dz), y: r.y });
  }
}

const _s: { d: number; y: number }[] = [];
/** Hesaplanan (ızgarasız) yükseklik: içeride şeklin yüksekliği, dışında ağırlıklı karışım + kuzeyde dağ. */
export function zeminHesap(x: number, z: number): number {
  sekilUzak(x, z, _s);
  let enAz = Infinity;
  for (const s of _s) if (s.d < enAz) enAz = s.d;
  if (enAz <= 0) {
    // Birden çok şeklin içindeyse (kavşak) en yükseği değil ortalaması: kol uçları ceple aynı yükseklikte.
    let t = 0, n = 0;
    for (const s of _s) if (s.d <= 0) { t += s.y; n++; }
    return t / n;
  }
  let tw = 0, ty = 0;
  for (const s of _s) { const w = 1 / (s.d * s.d * s.d + 1e-4); tw += w; ty += w * s.y; }
  let y = ty / tw;
  // Yürünebilir alandan uzaklaştıkça doğal yamaç: kuzeye (−z) doğru dağ yükselir, güneyde düzlük; hafif dalga.
  const uzak = Math.min(1, Math.max(0, (enAz - 2) / 10));
  const kuzey = Math.max(0, (-z - 10) * 0.55) + Math.max(0, (x - 55) * 0.4) * (z < 5 ? 1 : 0.3) + Math.max(0, (-x - 38) * 0.5);
  const dalga = Math.sin(x * 0.21) * Math.cos(z * 0.17) * 1.2 + Math.sin(x * 0.07 + z * 0.11) * 1.5;
  y += uzak * (Math.max(0, kuzey - y * 0.4) * 0.6 + dalga);
  return y;
}

// ---------------------------------------------------------------- ön hesaplı ızgara (O(1) bilineer)
export const SINIR = { x1: -70, x2: 90, z1: -80, z2: 70 };
const ADIM = 0.5;
const NX = Math.round((SINIR.x2 - SINIR.x1) / ADIM) + 1;
const NZ = Math.round((SINIR.z2 - SINIR.z1) / ADIM) + 1;
let izgara: Float32Array | null = null;

function izgaraKur(): Float32Array {
  const g = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) g[j * NX + i] = zeminHesap(SINIR.x1 + i * ADIM, SINIR.z1 + j * ADIM);
  return g;
}

export function zeminY(x: number, z: number): number {
  const g = izgara ?? (izgara = izgaraKur());
  const fx = Math.min(NX - 1.0001, Math.max(0, (x - SINIR.x1) / ADIM));
  const fz = Math.min(NZ - 1.0001, Math.max(0, (z - SINIR.z1) / ADIM));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = g[j * NX + i], b = g[j * NX + i + 1], c = g[(j + 1) * NX + i], d = g[(j + 1) * NX + i + 1];
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

// ---------------------------------------------------------------- yürünebilir alan
/** r yarıçaplı daire yürünebilir alanın içinde mi (pay: kenardan bu kadar içeride). */
export function icinde(x: number, z: number, pay: number): boolean {
  for (const k of KAPSULLER) if (kapsulYakin(k, x, z).d <= k.w - pay) return true;
  for (const r of DIKDORTGENLER) if (x >= r.x1 + pay && x <= r.x2 - pay && z >= r.z1 + pay && z <= r.z2 - pay) return true;
  return false;
}

/**
 * Dışarıdaysa en yakın iç noktaya iter. En yakın iç noktaya dik izdüşüm, kenar boyunca kaymayı (teğet bileşeni) korur:
 * duvara sürtünen oyuncu ve düşman köşede yapışmaz (teknik sanatçı koşulu).
 */
export function sinirla(p: { x: number; z: number }, r: number): void {
  if (icinde(p.x, p.z, r)) return;
  let ex = p.x, ez = p.z, en = Infinity;
  for (const k of KAPSULLER) {
    const c = kapsulYakin(k, p.x, p.z);
    const ic = Math.max(0.01, k.w - r);
    let qx = p.x, qz = p.z;
    if (c.d > ic) { qx = c.px + ((p.x - c.px) / c.d) * ic; qz = c.pz + ((p.z - c.pz) / c.d) * ic; }
    const d = Math.hypot(qx - p.x, qz - p.z);
    if (d < en) { en = d; ex = qx; ez = qz; }
  }
  for (const k of DIKDORTGENLER) {
    const qx = Math.min(Math.max(p.x, k.x1 + r), k.x2 - r), qz = Math.min(Math.max(p.z, k.z1 + r), k.z2 - r);
    const d = Math.hypot(qx - p.x, qz - p.z);
    if (d < en) { en = d; ex = qx; ez = qz; }
  }
  p.x = ex;
  p.z = ez;
}

// ---------------------------------------------------------------- yol izleme (düğümler)
const YOL_BIRIKIM: number[] = [0];
for (let i = 1; i < YOL.length; i++) YOL_BIRIKIM.push(YOL_BIRIKIM[i - 1] + Math.hypot(YOL[i].x - YOL[i - 1].x, YOL[i].z - YOL[i - 1].z));

/** Noktanın yol çizgisi üzerindeki yeri (m, K1'den). */
export function yolParam(x: number, z: number): number {
  let en = Infinity, s = 0;
  for (let i = 0; i + 1 < YOL.length; i++) {
    const c = kapsulYakin({ a: YOL[i], b: YOL[i + 1], w: 0 }, x, z);
    // Yükseklik farkı da sayılır: üst üste gelen kollarda yanlış kola yapışmasın.
    const d = c.d + Math.abs(zeminY(x, z) - (YOL[i].y + (YOL[i + 1].y - YOL[i].y) * c.t)) * 2;
    if (d < en) { en = d; s = YOL_BIRIKIM[i] + c.t * (YOL_BIRIKIM[i + 1] - YOL_BIRIKIM[i]); }
  }
  return s;
}

function yolNoktasi(s: number): { x: number; z: number } {
  for (let i = 0; i + 1 < YOL.length; i++) {
    if (s <= YOL_BIRIKIM[i + 1] || i + 2 === YOL.length) {
      const t = Math.max(0, Math.min(1, (s - YOL_BIRIKIM[i]) / (YOL_BIRIKIM[i + 1] - YOL_BIRIKIM[i])));
      return { x: YOL[i].x + (YOL[i + 1].x - YOL[i].x) * t, z: YOL[i].z + (YOL[i + 1].z - YOL[i].z) * t };
    }
  }
  return YOL[YOL.length - 1];
}

/** Doğru (1 m adımla) yürünebilir alanda kalıyor mu. */
export function dogruAcik(x1: number, z1: number, x2: number, z2: number, pay = 0.3): boolean {
  const L = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(1, Math.ceil(L));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (!icinde(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, pay)) return false;
  }
  return true;
}

/**
 * (x,z)'den (yx,yz) yönünde `kalan` m gidilecek. Doğru açıksa null (doğrudan git). Değilse yol çizgisinde hedefin
 * tarafına 4 m ilerideki noktaya yönelir (düğüm düğüm; kıvrımı dolaşır).
 */
export function yolYonu(x: number, z: number, yx: number, yz: number, kalan: number): { x: number; z: number } | null {
  if (!isFinite(kalan)) kalan = 20;
  kalan = Math.max(kalan, 0.5);
  const hx = x + yx * kalan, hz = z + yz * kalan;
  if (dogruAcik(x, z, hx, hz)) return null;
  const s = yolParam(x, z), sh = yolParam(hx, hz);
  if (Math.abs(sh - s) < 1) return null;
  const n = yolNoktasi(s + Math.sign(sh - s) * Math.min(4, Math.abs(sh - s)));
  const dx = n.x - x, dz = n.z - z, d = Math.hypot(dx, dz);
  if (d < 0.05) return null;
  return { x: dx / d, z: dz / d };
}
