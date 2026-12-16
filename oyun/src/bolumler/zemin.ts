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

/** Yükseklik farkı bundan büyükse düşman oyuncuyu algılamaz, ok atmaz (savaş tasarımcısı; üst üste kollar). */
export const ALGI_DIKEY = 4;
export function uyuyor(ben: object): boolean { return !!etkin?.uyuyor?.(ben); }
/** Algı için uzaklık: deneme alanında aynen döner; bölümde uyuyan ya da çok farklı yükseklikteyse sonsuz. */
export function algiUzak(ben: object, benY: number, oyuncuY: number, uzak: number): number {
  if (!etkin) return uzak;
  if (etkin.uyuyor?.(ben) || Math.abs(benY - oyuncuY) > ALGI_DIKEY) return Infinity;
  return uzak;
}
