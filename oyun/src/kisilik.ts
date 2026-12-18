import { oyunSaati } from './oyunSaati';
import { bagirisSesi } from './ses';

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

// ---------------------------------------------------------------- Kart 09 (U4): moral, duraksama, bağırış
// Sayılar savaş tasarımcısının kararı (Kart 09 Sonuç). Kaçma yok (Karar #91): düşük moral yalnız çemberi büyütür,
// sırayı uzatır; düşman dövüşten ayrılmaz.

export const MORAL = {
  esik: 0.35, // altı: düşük moral
  donus: 0.45, // histerezis: buna çıkınca düşük moral biter (titremesin)
  gelme: 0.03, // /sn: zamanla geri gelir
  olum: 0.25, olumMesafe: 10, // yakındaki arkadaş ölümü
  canDusuk: 0.2, canOran: 0.3, // kendi canı %30 altına ilk inişte (bir kez)
  kut: 0.3, kutMesafe: 12, // Manas'ın Kut'u (Kırk Çilten)
  bitirici: 0.2, bitiriciMesafe: 10,
  kalabalik: 3, kalabalikMesafe: 8, // 8 m içinde kendisi dahil ≥3 canlı düşman varsa düşük-moral davranışı yok
  duraksa: [0.4, 0.6] as const, bagisik: 2, // duraksama süresi; bitince 2 sn yeniden duraksamaz
  cember: 1.5, // m: düşük moralde çember büyür (geri adım bundan gelir)
  bekle: 1.6, // düşük moralde sıra bekleme çarpanı (uzakçıda 1,4)
  bekleUzak: 1.4,
  bagirOran: 0.3, bagirAra: 1.2, // saldırıya geçerken %30; iki bağırış arası en az 1,2 sn (aynı anda tek)
};

interface MoralSahibi { readonly konum: { x: number; z: number; distanceTo?: unknown }; readonly canli: boolean; readonly moral: Moral }
const kayitli = new Set<MoralSahibi>();
let sonBagiris = -Infinity;
/** Deneme okur: duraksama ve bağırış günlüğü (son 40). */
export const tepkiGunlugu: { ad: string; tur: 'duraksa' | 'bagir' | 'dusuk'; t: number }[] = [];
function gunluk(ad: string, tur: 'duraksa' | 'bagir' | 'dusuk'): void {
  tepkiGunlugu.push({ ad, tur, t: oyunSaati() / 1000 });
  if (tepkiGunlugu.length > 40) tepkiGunlugu.shift();
}
const uzaklik = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Kısa bağırış (yer tutucu); aynı anda en çok bir düşman, iki bağırış arası ≥1,2 sn. */
export function bagir(ad: string): boolean {
  const simdi = oyunSaati() / 1000;
  if (simdi - sonBagiris < MORAL.bagirAra) return false;
  sonBagiris = simdi;
  gunluk(ad, 'bagir');
  bagirisSesi();
  return true;
}
/** Saldırıya geçerken: %30 olasılıkla bağırır. */
export function saldiriBagirisi(ad: string): void { if (Math.random() < MORAL.bagirOran) bagir(ad); }

export class Moral {
  deger = 1;
  private bas: number;
  /** >0: duraksama isteği (sn); düşman yaklaş/dolaş/bekle durumundaysa uygular. */
  duraksaIste = 0;
  private bagisikSon = -Infinity; // sn: bu ana dek yeniden duraksamaz
  private canDustu = false;
  private dusukMu = false;
  constructor(private sahip: MoralSahibi & { readonly ad: string }, cesaret: number) {
    this.bas = 0.55 + 0.45 * cesaret;
    this.deger = this.bas;
    kayitli.add(sahip);
  }
  sifirla(): void { this.deger = this.bas; this.duraksaIste = 0; this.bagisikSon = -Infinity; this.canDustu = false; this.dusukMu = false; }
  dusur(n: number): void { this.deger = Math.max(0, this.deger - n); this.esikKontrol(); }
  private esikKontrol(): void {
    if (!this.dusukMu && this.deger < MORAL.esik) { this.dusukMu = true; gunluk(this.sahip.ad, 'dusuk'); }
    else if (this.dusukMu && this.deger >= MORAL.donus) this.dusukMu = false;
  }
  /** Her kare: moral yavaşça geri gelir; can %30 altına ilk inişte düşer. */
  guncelle(dt: number, canOran: number): void {
    if (!this.sahip.canli) return;
    if (!this.canDustu && canOran < MORAL.canOran) { this.canDustu = true; this.dusur(MORAL.canDusuk); }
    this.deger = Math.min(1, this.deger + MORAL.gelme * dt);
    this.esikKontrol();
  }
  /** Düşük moral davranışı (çember +1,5 m, uzun sıra): moral düşük VE yakında az arkadaş varken. */
  get dusuk(): boolean {
    if (!this.dusukMu || !this.sahip.canli) return false;
    let n = 0;
    for (const d of kayitli) if (d.canli && uzaklik(d.konum, this.sahip.konum) <= MORAL.kalabalikMesafe) n++;
    return n < MORAL.kalabalik;
  }
  /** Duraksama başlayınca düşman çağırır: süreyi verir, bağışıklığı kurar. */
  duraksamaBasla(): number {
    const s = this.duraksaIste;
    this.duraksaIste = 0;
    this.bagisikSon = oyunSaati() / 1000 + s + MORAL.bagisik;
    gunluk(this.sahip.ad, 'duraksa');
    return s;
  }
  /** Duraksaması uygulanamadı (uyarıda, saldırıda…): isteği düşür. */
  duraksamaVazgec(): void { this.duraksaIste = 0; }
  isteDuraksa(): boolean {
    if (oyunSaati() / 1000 < this.bagisikSon || this.duraksaIste > 0) return false;
    this.duraksaIste = MORAL.duraksa[0] + Math.random() * (MORAL.duraksa[1] - MORAL.duraksa[0]);
    return true;
  }
}

/** Bir düşman öldü: 10 m içindeki canlı arkadaşların morali düşer, duraksarlar; içlerinden biri bağırır. */
export function olumBildir(olen: MoralSahibi & { readonly ad: string }): void {
  let bagiran: string | null = null;
  for (const d of kayitli) {
    if (d === olen || !d.canli || uzaklik(d.konum, olen.konum) > MORAL.olumMesafe) continue;
    d.moral.dusur(MORAL.olum);
    if (d.moral.isteDuraksa() && !bagiran) bagiran = (d as unknown as { ad: string }).ad;
  }
  if (bagiran) bagir(bagiran);
}
/** Manas'ın Kut'u ya da bitirici vuruşu: yakındakilerin morali düşer (duraksama yok). */
export function korkuBildir(merkez: { x: number; z: number }, miktar: number, mesafe: number, haric?: unknown): void {
  for (const d of kayitli) if (d !== haric && d.canli && uzaklik(d.konum, merkez) <= mesafe) d.moral.dusur(miktar);
}
// Deneme seti okur (yalnız geliştirmede; üretimde yok).
if (import.meta.env.DEV) (window as unknown as { __tepki: unknown }).__tepki = tepkiGunlugu;
