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

// ---------------------------------------------------------------- Kart 18: Parça 2 (③ balbal düzlüğü, ④ bakış noktası, ⑤ sırt geçidi)
// Yerleşim savaş tasarımcısının (Kart 18 planı): balbal sırası R3'e ≥30 m; iki yol arasında ~20 m yatay, ≥4,5 m dikey fark.
/** ③ Balbal düzlüğü (nefes alanı, düşmansız). */
export const BALBAL_DUZLUGU: Dikdortgen = { ad: 'balbal düzlüğü', x1: 58, x2: 88, z1: -54, z2: -34, y: 24 };
/** ④ Bakış noktası çıkıntısı (sırtın kenarı); görüş çizgisi DKD. */
export const BAKIS: Dikdortgen = { ad: 'bakış noktası', x1: 84, x2: 90, z1: -60, z2: -53, y: 24 };
export const BAKIS_MERKEZ = { x: 87, z: -57 };
/** Görüş çizgisi DKD (doğu-kuzeydoğu): birim yön (x doğu, z güney). */
export const DKD = { x: Math.sin((67.5 * Math.PI) / 180), z: -Math.cos((67.5 * Math.PI) / 180) };
/** 5 balbal: tek sıra, düzlüğün kuzey kenarında, yüzleri doğuya (uyarlama, B.7). [x, z, boy, eğim] */
export const BALBALLAR: [number, number, number, number][] = [
  [70, -51, 1.45, 0], [73.5, -51.2, 1.32, 0.05], [77, -51, 1.58, 0], [80.5, -50.9, 1.38, 0], [84, -51.1, 1.5, -0.04],
];
/** ⑤ Açık sırt yolu (bakış noktasından kemik boğazı girişine). */
export const SIRT: Nokta3[] = [
  { x: 87, z: -57, y: 24 }, // bakış noktası
  { x: 100, z: -52, y: 25 },
  { x: 122, z: -54, y: 25.5 },
  { x: 142, z: -48, y: 25 }, // J: kemik boğazı girişi
];
/** ⑤ Otlu dere yolu (düzlüğün güneydoğu köşesinden aşağı, otlu dere düzlüğünden kemik boğazı girişine). */
export const DERE: Nokta3[] = [
  { x: 88, z: -40, y: 24 }, // çatal F
  { x: 100, z: -29, y: 20 },
  { x: 114, z: -27, y: 20 },
  { x: 130, z: -30, y: 20 },
  { x: 142, z: -46, y: 25 }, // J
];
export const DERE_DUZLUGU: Dikdortgen = { ad: 'otlu dere', x1: 100, x2: 128, z1: -35, z2: -18, y: 20 };
/** Tüfekçinin kaya üstü (yoldan +2,5 m); arkadan dar rampayla çıkılır. */
// Kart 18 (sinematograf denemesi): kaya sırtın güney yanında; kuzeydeyken tepesi bakış noktasının vadi görüşünü kapatıyordu.
// Görüş çizgisinden ~24 m; dereden 8 m yüksekte (ALGI_DIKEY ve ateş kesme: dereyi görmez, ateş etmez).
export const TUFEKCI_KAYASI: Dikdortgen = { ad: 'tüfekçi kayası', x1: 114, x2: 122, z1: -47, z2: -43, y: 28 };
const TUFEKCI_RAMPA: Kapsul = { a: { x: 125, z: -52, y: 25.4 }, b: { x: 121, z: -46.5, y: 28 }, w: 1.2 };
/** Kemik boğazı girişi (J): iki yol burada birleşir; Parça 3 sınırı (Kart 19). */
export const KEMIK_GIRISI: Dikdortgen = { ad: 'kemik boğazı girişi', x1: 140, x2: 148, z1: -52, z2: -42, y: 25 };
/** Gİ3 kovuğu: dere düzlüğünün doğu ucundan dar patika (yalnız dere yolundan). */
const GI3_PATIKA: Kapsul = { a: { x: 127, z: -21, y: 20 }, b: { x: 134, z: -21, y: 20 }, w: 1.2 };
const K2_BAGLANTI: Kapsul = { a: { x: 52, z: -34, y: 24 }, b: { x: 60, z: -38, y: 24 }, w: 2.5 };
/** Balbal düzlüğü koruması (savaş tasarımcısı): düzlük + 2 m ve bakış çıkıntısı; düşman girmez, oyuncu buradayken peş bırakılır. */
export const KORUNAK: { x1: number; x2: number; z1: number; z2: number }[] = [
  { x1: 56, x2: 90, z1: -56, z2: -32 },
  { x1: 82, x2: 92, z1: -62, z2: -54 },
];
export function korunakta(x: number, z: number): boolean {
  for (const r of KORUNAK) if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return true;
  return false;
}
/** Grup bölgeleri (Parça 2; oyuncu bölge dışındayken grup algılamaz). */
export const BOLGE2 = {
  acik: { x1: 94, x2: 140, z1: -64, z2: -44 },
  dere: { x1: 96, x2: 132, z1: -36, z2: -17 },
} as const;

// ---------------------------------------------------------------- Kart 19: Parça 3 (⑥ kemik boğazı, ⑦ Malgun arenası)
// Yerleşim: kemik boğazı J'nin doğusunda (tek yol, düşmansız); K3 gözcü devriye ucuna ≥25 m (plan §2). Arena boğazın
// kuzeydoğusunda: yarım daire, kuzeyde düz yüksek kaya duvarı, tek giriş güneyde (4 m). Hepsi düz, y 25.
const J_BOGAZ: Kapsul = { a: { x: 144, z: -47, y: 25 }, b: { x: 153, z: -47, y: 25 }, w: YOL_YARI_EN };
/** ⑥ Kemik boğazı (~12 × 8 m, nefes alanı, düşmansız). */
export const KEMIK_BOGAZI: Dikdortgen = { ad: 'kemik boğazı', x1: 152, x2: 164, z1: -51, z2: -43, y: 25 };
/** ⑦ Malgun arenası: yarım daire (merkez = kuzey duvarın ortası), güney yarısı yürünebilir. */
export const ARENA = { x: 170, z: -68.5, r: 12.5, y: 25, kapiEn: 4 } as const;
/** Arena kapısı (güney ucu) ve boğazdan kapıya yol. */
export const ARENA_KAPI = { x: ARENA.x, z: ARENA.z + ARENA.r } as const;
export const ARENA_YOLU: Nokta3[] = [
  { x: 160, z: -47, y: 25 },
  { x: 166, z: -48.5, y: 25 },
  { x: 170, z: -51.5, y: 25 },
  { x: ARENA_KAPI.x, z: ARENA_KAPI.z + 0.5, y: 25 },
];
/** Katır koşu çizgisi (#104, plan §2): duvara paralel, duvardan 4 m, ~21 m. Bu kartta yalnız BOŞ tutulur (engel yok). */
export const KATIR_CIZGISI = { z: ARENA.z + 4, x1: ARENA.x - 10.5, x2: ARENA.x + 10.5 } as const;
/** Arena bölgesi (korumalar ve Malgun için; kapı dahil). */
export const ARENA_BOLGE = { x1: ARENA.x - ARENA.r - 1.5, x2: ARENA.x + ARENA.r + 1.5, z1: ARENA.z - 1.5, z2: ARENA_KAPI.z + 1 } as const;
/** Oyuncu arenanın içinde mi (yarım daire; kapı ağzı dahil). */
export function arenada(x: number, z: number): boolean {
  return z >= ARENA.z && Math.hypot(x - ARENA.x, z - ARENA.z) <= ARENA.r + 0.5;
}
/** Kemik boğazı ve J–boğaz yolu: düşman giremez (bölge kuralı; korunak değil: oyuncu görünmez olmaz). */
export const DUSMANSIZ: { x1: number; x2: number; z1: number; z2: number }[] = [
  { x1: 149, x2: 166, z1: -52, z2: -42 },
];
export function dusmansiz(x: number, z: number): boolean {
  for (const r of DUSMANSIZ) if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return true;
  return false;
}

const KAPSULLER: Kapsul[] = [];
for (let i = 0; i + 1 < YOL.length; i++) KAPSULLER.push({ a: YOL[i], b: YOL[i + 1], w: YOL_YARI_EN });
KAPSULLER.push(PATIKA);
for (const c of [SIRT, DERE]) for (let i = 0; i + 1 < c.length; i++) KAPSULLER.push({ a: c[i], b: c[i + 1], w: YOL_YARI_EN });
KAPSULLER.push(TUFEKCI_RAMPA, GI3_PATIKA, K2_BAGLANTI, J_BOGAZ);
for (let i = 0; i + 1 < ARENA_YOLU.length; i++) KAPSULLER.push({ a: ARENA_YOLU[i], b: ARENA_YOLU[i + 1], w: ARENA.kapiEn / 2 });
const DIKDORTGENLER = [...ALANLAR, SEKI, BALBAL_DUZLUGU, BAKIS, DERE_DUZLUGU, TUFEKCI_KAYASI, KEMIK_GIRISI, KEMIK_BOGAZI];

/** Yarım daire (arena): noktaya en yakın iç nokta (pay kadar içeride) ve kenar uzaklığı. */
function arenaYakin(x: number, z: number, pay: number): { d: number; qx: number; qz: number } {
  const R = Math.max(0.01, ARENA.r - pay);
  let qx = x, qz = Math.max(z, ARENA.z + pay);
  const dx = qx - ARENA.x, dz = qz - ARENA.z, L = Math.hypot(dx, dz);
  if (L > R) { qx = ARENA.x + (dx / L) * R; qz = ARENA.z + (dz / L) * R; }
  return { d: Math.hypot(x - qx, z - qz), qx, qz };
}

export const KAYIT_NOKTALARI = {
  K1: { x: -28, z: 36, yon: Math.atan2(16, -14) },
  K2: { x: 48, z: -34, yon: Math.PI / 2 },
  K3: { x: 162.5, z: -46, yon: 1.9 }, // Kart 19: kemik boğazının doğu ucu, boğaz boyunca arena yoluna (doğu) bakar
} as const;
export const GIZLI_YERLER = [
  { ad: 'Gİ1', x: -33.5, z: 12 }, // çayırın batı kenarı, kaya arkası
  { ad: 'Gİ2', x: 56, z: -2 }, // kıvrım 1'in altı, sekide
  { ad: 'Gİ3', x: 133.5, z: -21 }, // Kart 18: dere düzlüğünün doğu ucu, kaya kovuğu (yalnız dere yolundan)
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
  out.push({ d: arenaYakin(x, z, 0).d, y: ARENA.y });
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
  const ek1 = Math.max(0, kuzey - y * 0.4) * 0.6 + dalga;
  // Kart 18 (Parça 2, x > 56'dan yumuşak geçiş): sırtın kuzeyi (bakış noktasının DKD'si) vadiye iner ki uzak sur görünsün;
  // derenin güneyi hafif iner; kemik boğazının doğusu (kuzey vadiye değil) yükselir.
  const p2 = Math.min(1, Math.max(0, (x - 56) / 16));
  if (p2 <= 0) return y + uzak * ek1;
  const kuzeyDus = -Math.min(30, Math.max(0, -z - 56) * 1.0);
  const guneyDus = -Math.min(10, Math.max(0, z + 14) * 0.35);
  const doguYuk = Math.min(22, Math.max(0, x - 150) * 0.45) * Math.min(1, Math.max(0, (z + 75) / 20));
  let ek2 = kuzeyDus + guneyDus + doguYuk + dalga * 0.7;
  // Kart 19: arena çevresinde (merkezden 14 → 32 m) yükselti eki bastırılır: doğudaki tepe arena kamerasını örtmesin.
  // Duvarın arkası (kuzey) bastırılmaz: vadiye iner. Yanlarda alçak, hafif dalgalı çayır.
  const ar = Math.hypot(x - ARENA.x, z - (ARENA.z + 4));
  // Teknik sanatçı: kemik boğazının yamaçları bastırılmaz (kaya duvarı süsü havada kalmasın): yalnız x > 165 ya da z < −53.
  const w = Math.max(Math.min(1, Math.max(0, (x - 163) / 4)), Math.min(1, Math.max(0, (-z - 52) / 3)));
  if (z > ARENA.z - 3 && w > 0) {
    const b = 1 - (1 - Math.min(1, Math.max(0, (ar - 14) / 18))) * w;
    ek2 = ek2 * b + (1 - b) * (dalga * 0.25 - 0.3);
  }
  return y + uzak * ((1 - p2) * ek1 + p2 * ek2);
}

// ---------------------------------------------------------------- ön hesaplı ızgara (O(1) bilineer)
/** Zemin ağının sınırı (Kart 18: Parça 2 ve sise kadar uzanan vadi için genişledi). */
export const SINIR = { x1: -70, x2: 240, z1: -140, z2: 70 };
/** Ön hesaplı ızgaranın sınırı: yürünebilir alan + pay (dışı seyrek çağrılır, doğrudan hesaplanır). */
const IZ = { x1: -70, x2: 190, z1: -84, z2: 70 }; // Kart 19: Parça 3 (arena) dahil (teknik sanatçı: ~161 bin hücre)
const ADIM = 0.5;
const NX = Math.round((IZ.x2 - IZ.x1) / ADIM) + 1;
const NZ = Math.round((IZ.z2 - IZ.z1) / ADIM) + 1;
let izgara: Float32Array | null = null;

function izgaraKur(): Float32Array {
  const g = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) g[j * NX + i] = zeminHesap(IZ.x1 + i * ADIM, IZ.z1 + j * ADIM);
  return g;
}

export function zeminY(x: number, z: number): number {
  if (x < IZ.x1 || x > IZ.x2 || z < IZ.z1 || z > IZ.z2) return zeminHesap(x, z);
  const g = izgara ?? (izgara = izgaraKur());
  const fx = Math.min(NX - 1.0001, Math.max(0, (x - IZ.x1) / ADIM));
  const fz = Math.min(NZ - 1.0001, Math.max(0, (z - IZ.z1) / ADIM));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = g[j * NX + i], b = g[j * NX + i + 1], c = g[(j + 1) * NX + i], d = g[(j + 1) * NX + i + 1];
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

// ---------------------------------------------------------------- yürünebilir alan
/** r yarıçaplı daire yürünebilir alanın içinde mi (pay: kenardan bu kadar içeride). */
export function icinde(x: number, z: number, pay: number): boolean {
  for (const k of KAPSULLER) if (kapsulYakin(k, x, z).d <= k.w - pay) return true;
  for (const r of DIKDORTGENLER) if (x >= r.x1 + pay && x <= r.x2 - pay && z >= r.z1 + pay && z <= r.z2 - pay) return true;
  return arenaYakin(x, z, pay).d <= 1e-6;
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
  { const a = arenaYakin(p.x, p.z, r); if (a.d < en) { ex = a.qx; ez = a.qz; } }
  p.x = ex;
  p.z = ez;
}

// ---------------------------------------------------------------- yol izleme (düğümler)
function birikim(c: Nokta3[]): number[] {
  const b = [0];
  for (let i = 1; i < c.length; i++) b.push(b[i - 1] + Math.hypot(c[i].x - c[i - 1].x, c[i].z - c[i - 1].z));
  return b;
}
const YOL_BIRIKIM = birikim(YOL);
/**
 * Kart 18: yol düğümleri üç çizgidir. Parça 1'in YOL'u aynen; Parça 2 için K2'den sırta ve K2'den dereye iki kol.
 * Çizgi, yürüyenin kendi yerine göre seçilir (teknik sanatçı: F/J yakınında iki çizgi arasında gidip gelmesin):
 * x < 55 → YOL; Parça 2'de z < −42 → sırt, değilse dere.
 */
const K2_NOKTA: Nokta3 = { x: 48, z: -34, y: 24 };
const SIRT_TAM: Nokta3[] = [K2_NOKTA, { x: 60, z: -38, y: 24 }, { x: 80, z: -50, y: 24 }, ...SIRT];
const DERE_TAM: Nokta3[] = [K2_NOKTA, { x: 60, z: -38, y: 24 }, ...DERE];
/** Kart 19: Parça 3 çizgisi: J → kemik boğazı → arena kapısı → arena ortası. */
const ARENA_TAM: Nokta3[] = [{ x: 142, z: -47, y: 25 }, { x: 153, z: -47, y: 25 }, ...ARENA_YOLU, { x: ARENA.x, z: ARENA.z + 6, y: 25 }];
const CIZGILER = [
  { c: YOL, b: YOL_BIRIKIM },
  { c: SIRT_TAM, b: birikim(SIRT_TAM) },
  { c: DERE_TAM, b: birikim(DERE_TAM) },
  { c: ARENA_TAM, b: birikim(ARENA_TAM) },
];
/** Çizgiye yatay + dikey (×2) uzaklık. */
function cizgiUzak(ci: (typeof CIZGILER)[number], x: number, z: number): number {
  const { c } = ci;
  let en = Infinity;
  for (let i = 0; i + 1 < c.length; i++) {
    const k = kapsulYakin({ a: c[i], b: c[i + 1], w: 0 }, x, z);
    en = Math.min(en, k.d + Math.abs(zeminY(x, z) - (c[i].y + (c[i + 1].y - c[i].y) * k.t)) * 2);
  }
  return en;
}
/**
 * Kart 19 (Kart 18 teknik küçüğü: sınır histerezisi): sırt/dere sınırında (z −42 ± 3 m) çizgi keskin eşikle değil,
 * iki çizgiye uzaklıkla seçilir; seçim 1,5 m'den büyük farkla değişir (son seçim kalır). J'nin doğusu (x > 146) Parça 3.
 */
let sonSirtDere = 1;
function cizgiSec(x: number, z: number): (typeof CIZGILER)[number] {
  if (x < 55) return CIZGILER[0];
  if (x > 146) return CIZGILER[3];
  if (Math.abs(z + 42) > 3) { sonSirtDere = z < -42 ? 1 : 2; return CIZGILER[sonSirtDere]; }
  const ds = cizgiUzak(CIZGILER[1], x, z), dd = cizgiUzak(CIZGILER[2], x, z);
  if (ds + 1.5 < dd) sonSirtDere = 1;
  else if (dd + 1.5 < ds) sonSirtDere = 2;
  return CIZGILER[sonSirtDere];
}
function cizgiParam(ci: (typeof CIZGILER)[number], x: number, z: number): number {
  const { c, b } = ci;
  let en = Infinity, s = 0;
  for (let i = 0; i + 1 < c.length; i++) {
    const k = kapsulYakin({ a: c[i], b: c[i + 1], w: 0 }, x, z);
    const d = k.d + Math.abs(zeminY(x, z) - (c[i].y + (c[i + 1].y - c[i].y) * k.t)) * 2;
    if (d < en) { en = d; s = b[i] + k.t * (b[i + 1] - b[i]); }
  }
  return s;
}
function cizgiNoktasi(ci: (typeof CIZGILER)[number], s: number): { x: number; z: number } {
  const { c, b } = ci;
  for (let i = 0; i + 1 < c.length; i++) {
    if (s <= b[i + 1] || i + 2 === c.length) {
      const t = Math.max(0, Math.min(1, (s - b[i]) / (b[i + 1] - b[i])));
      return { x: c[i].x + (c[i + 1].x - c[i].x) * t, z: c[i].z + (c[i + 1].z - c[i].z) * t };
    }
  }
  return c[c.length - 1];
}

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
  // Parça 1'de (x < 55) Kart 17'deki hesap aynen (yolParam, yolNoktasi); Parça 2'de yürüyenin çizgisi.
  const ci = cizgiSec(x, z);
  const p1 = ci === CIZGILER[0];
  const s = p1 ? yolParam(x, z) : cizgiParam(ci, x, z), sh = p1 ? yolParam(hx, hz) : cizgiParam(ci, hx, hz);
  if (Math.abs(sh - s) < 1) return null;
  const hs = s + Math.sign(sh - s) * Math.min(4, Math.abs(sh - s));
  const n = p1 ? yolNoktasi(hs) : cizgiNoktasi(ci, hs);
  const dx = n.x - x, dz = n.z - z, d = Math.hypot(dx, dz);
  if (d < 0.05) return null;
  return { x: dx / d, z: dz / d };
}
