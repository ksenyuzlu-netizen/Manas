/**
 * Kart 07 (U1): her düşmana küçük, rastgele kişilik farkı ("hep aynı hareket ediyorlar", Kart 04 G1, G2).
 * Kaynak: Butcher & Griesemer, "The Illusion of Intelligence" (Halo, GDC 2002): küçük farklar, okunur davranış.
 *
 * Değişmeyenler (savaş tasarımcısı koşulu): uyarı (windup) süresi, hasar, saldırı menzili. Kişilik yalnız
 * ne kadar hızlı yürüdüğünü, nereden yanaştığını, ne kadar yakında beklediğini ve ne kadar beklediğini değiştirir.
 * Kaçma yok (Karar #91).
 *
 * Rastgelelik Math.random'dan gelir: deneme seti onu sabit tohumla (mulberry32) değiştirir, sonuç tekrarlanır.
 */
export interface Kisilik {
  /** Yürüme/koşu çarpanı: 0,9–1,1. */
  hiz: number;
  /** 0 (çekingen) – 1 (cesur): cesur olan çemberde biraz daha yakın durur, sırasını daha az bekler. */
  cesaret: number;
  /** Bekleme ve sıra süreleri çarpanı: 0,8–1,25 (cesur olan kısa bekler). */
  bekle: number;
  /** Çember (bekleme) yarıçapına eklenen fark, m: −0,5 … +0,5 (cesur olan içeride). */
  cember: number;
  /** Tercih ettiği yanaşma açısı, rad: −0,6 … +0,6 (düz değil, yaydan gelir; yaklaştıkça düzelir). */
  aci: number;
  /** Yürüyüş/bekleme klibinin faz kayması: 0–1 (aynı anda aynı adımı atmasınlar). */
  faz: number;
  /** Fark ettikten sonra harekete geçme gecikmesi, sn: 0–0,3 (ayna simetrisini bozar). */
  tepki: number;
}

export function kisilikUret(): Kisilik {
  const r = Math.random;
  const cesaret = r();
  return {
    hiz: 0.9 + 0.2 * r(),
    cesaret,
    bekle: 0.8 + 0.45 * (0.6 * (1 - cesaret) + 0.4 * r()),
    cember: 0.35 * (2 * r() - 1) - 0.3 * (cesaret - 0.5),
    aci: 0.6 * (2 * r() - 1),
    faz: r(),
    tepki: 0.3 * r(),
  };
}

/** Yanaşma yönü: oyuncuya doğru birim yön (nx, nz), kişiliğin açısıyla döndürülür; hedefe yaklaştıkça (kalan < 3 m) düzelir. */
export function yanasmaYonu(nx: number, nz: number, kalan: number, k: Kisilik): { x: number; z: number } {
  const a = k.aci * Math.min(1, Math.max(0, kalan / 3));
  const c = Math.cos(a), s = Math.sin(a);
  return { x: nx * c + nz * s, z: -nx * s + nz * c };
}

/** Kart 07: iki düşmanın uyarı başlangıçları arasında en az bu kadar (sn). SaldiriHakki uygular. */
export const UYARI_ARA = 0.35;

/** Kart 05 savaş tasarımcısı notu: hak sahibi bu kadar süre oyuncuya yaklaşamazsa (duvara takıldı) hakkı bırakır. */
export const TAKILMA_SURE = 1.5;
const VERIM = 0.3; // istenen adımın bundan azı oyuncuya yaklaştırdıysa o kare "ilerlemedi" sayılır

/**
 * Hak sahibi yaklaşırken ilerleyip ilerlemediğini ölçer. Yalnız gerçekten yürümeye çalışırken çağrılır.
 * Savaş tasarımcısı düzeltmesi: oyuncuya uzaklığa değil düşmanın KENDİ adımının verimine bakar; oyuncu geri kaçarken
 * (uzaklık azalmasa da) düşman ilerliyor sayılır, hakkını boşuna bırakmaz.
 */
export class TakilmaOlcer {
  private sure = 0;
  sifirla(): void { this.sure = 0; }
  /** istenen: bu karede atılmak istenen adım (m); yaklasti: adım sonrası oyuncuya uzaklıktaki azalma (aynı oyuncu konumuyla). */
  guncelle(dt: number, istenen: number, yaklasti: number): boolean {
    if (yaklasti >= VERIM * istenen) { this.sure = 0; return false; }
    this.sure += dt;
    return this.sure >= TAKILMA_SURE;
  }
}
