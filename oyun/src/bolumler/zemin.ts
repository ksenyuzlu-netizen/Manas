/**
 * Kart 17: bölümün zemin kancaları. Deneme alanında kanca yoktur: zeminY = 0, alan sınırı ve yol izleme çalışmaz,
 * böylece deneme alanının davranışı birebir aynı kalır. Sarı-Bel gibi bölümler açılışta `zeminKur` ile kancayı koyar.
 */
export interface ZeminKancasi {
  /** Yerin yüksekliği (m). */
  y(x: number, z: number): number;
  /** r yarıçaplı daireyi yürünebilir alanın içine iter (p yerinde değişir). */
  sinirla(p: { x: number; z: number }, r: number): void;
  /** (x,z)'den (yx,yz) yönünde `kalan` m gidilecek; yol alan dışına çıkıyorsa yol düğümüne dönük yeni birim yön, yoksa null. */
  yolYonu(x: number, z: number, yx: number, yz: number, kalan: number): { x: number; z: number } | null;
  /** Uyanma kapısı (savaş tasarımcısı, 9.3): uyuyan düşman algılamaz, uyandırılamaz. */
  uyuyor?(ben: object): boolean;
  /** Kart 18: korunaklı alan (balbal düzlüğü): oyuncu buradayken hiçbir düşman algılamaz, mermi/ok buraya girince söner. */
  korunak?(x: number, z: number): boolean;
}

let etkin: ZeminKancasi | null = null;

export function zeminKur(k: ZeminKancasi | null): void { etkin = k; }
export function zeminVar(): boolean { return etkin !== null; }
export function zeminY(x: number, z: number): number { return etkin ? etkin.y(x, z) : 0; }
export function alanSinirla(p: { x: number; z: number }, r: number): void { if (etkin) etkin.sinirla(p, r); }
/** Oyuncunun yeri (bölümde her kare): oyuncuya doğru gidişte yol izleme hedefi uzatılmış nokta değil oyuncunun kendisidir. */
let oyuncu: { x: number; z: number } | null = null;
export function oyuncuKoy(p: { x: number; z: number }): void { oyuncu = p; }
export function yolYonu(x: number, z: number, yx: number, yz: number, kalan: number): { x: number; z: number } | null {
  if (!etkin) return null;
  if (oyuncu) {
    const dx = oyuncu.x - x, dz = oyuncu.z - z, d = Math.hypot(dx, dz);
    // Yanaşma yayı (Kart 07) ya da çember hedefi oyuncuya yakın yönlüyse asıl hedef oyuncudur.
    if (d > 0.5 && (dx * yx + dz * yz) / d > 0.6) return etkin.yolYonu(x, z, dx / d, dz / d, d);
  }
  return etkin.yolYonu(x, z, yx, yz, kalan);
}

/** Kart 18: oyuncuya göre düzeltmesiz yol izleme (gözcü devriyesi ve araması: hedef oyuncu değil, devriye ucu / son görülen yer). */
export function yolYonuHam(x: number, z: number, yx: number, yz: number, kalan: number): { x: number; z: number } | null {
  return etkin ? etkin.yolYonu(x, z, yx, yz, kalan) : null;
}

/** Yükseklik farkı bundan büyükse düşman oyuncuyu algılamaz, ok atmaz (savaş tasarımcısı; üst üste kollar). */
export const ALGI_DIKEY = 4;
export function uyuyor(ben: object): boolean { return !!etkin?.uyuyor?.(ben); }
/** Algı için uzaklık: deneme alanında aynen döner; bölümde uyuyan ya da çok farklı yükseklikteyse sonsuz. */
export function korunakta(x: number, z: number): boolean { return !!etkin?.korunak?.(x, z); }
export function algiUzak(ben: object, benY: number, oyuncuY: number, uzak: number): number {
  if (!etkin) return uzak;
  if (oyuncu && etkin.korunak?.(oyuncu.x, oyuncu.z)) return Infinity; // Kart 18: balbal düzlüğünde dövüş yok (B.6)
  if (etkin.uyuyor?.(ben) || Math.abs(benY - oyuncuY) > ALGI_DIKEY) return Infinity;
  return uzak;
}

/**
 * Kart 18 (Kart 17 notu, savaş tasarımcısı): okçu ve tüfekçi yükseklik farkı 3 m'den çok ve uzaklık 10 m'den çokken ateş etmez
 * (üst üste kollar, sırt ↔ dere). Deneme alanında hiç kesmez.
 */
export const ATES_KES = { dikey: 3, uzak: 10 };
export function atesKesik(benY: number, oyuncuY: number, uzak: number, onceki = false): boolean {
  if (!etkin) return false;
  const dy = Math.abs(benY - oyuncuY);
  // Histerezis (savaş tasarımcısı): |Δy| > 3'te keser, < 2,5'e inmeden yeniden başlamaz.
  return uzak > ATES_KES.uzak && (dy > ATES_KES.dikey || (onceki && dy >= ATES_KES.dikey - 0.5));
}
