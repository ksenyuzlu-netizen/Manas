// Adım 6.5: kayıt sisteminin temeli (Karar #43).
// - Tek oyun, otomatik kayıt; elle kayıt yok.
// - İki yuva sırayla yazılır, her kayıtta doğrulama özeti var: biri bozulursa diğerinden açılır.
// - Kayıt biçiminin sürümü var; eski kayıtlar GOCLER ile yeni biçime çevrilir.
// - Depo katmanı: şimdi tarayıcı (localStorage); App Store sürümünde Capacitor Preferences ile değişecek.

export const KAYIT_SURUMU = 1;

export type Zorluk = 'hikaye' | 'dengeli' | 'zorlu';

export interface Kayit {
  surum: number;
  bolum: number;
  kayitNoktasi: string;
  yetenekler: string[];
  buluntular: string[];
  gelistirmeler: string[];
  oynamaSn: number;
  ayarlar: { zorluk: Zorluk; kameraUzaklik: number; sarsinti: number; fov: number };
  /** Yalnızca deneme sahnesi için: kapsülün yeri. */
  deneme: { x: number; z: number; yon: number };
  /** Kart 17: Sarı-Bel (yapımda): son kayıt noktası ve bulunan gizli yerler. Kart 18: görülen ara sahneler (bir kez oynar). Kart 19: K3, tamam (Malgun yenildi). */
  saribel: { kayitNoktasi: string; buluntular: string[]; gorulen: string[]; tamam?: boolean };
  zaman: number;
}

export function yeniKayit(): Kayit {
  return {
    surum: KAYIT_SURUMU,
    bolum: 1,
    kayitNoktasi: 'talas-baslangic',
    yetenekler: [],
    buluntular: [],
    gelistirmeler: [],
    oynamaSn: 0,
    ayarlar: { zorluk: 'dengeli', kameraUzaklik: 50, sarsinti: 100, fov: 55 },
    deneme: { x: 0, z: 3, yon: 0 },
    saribel: { kayitNoktasi: 'K1', buluntular: [], gorulen: [] },
    zaman: Date.now(),
  };
}

/** Kayıt biçimi değişince buraya "eski sürüm → yeni sürüm" çevirici eklenir. */
const GOCLER: Record<number, (eski: Record<string, unknown>) => Record<string, unknown>> = {};

export interface Depo {
  oku(anahtar: string): Promise<string | null>;
  yaz(anahtar: string, deger: string): Promise<void>;
  sil(anahtar: string): Promise<void>;
}

export class TarayiciDeposu implements Depo {
  async oku(a: string): Promise<string | null> {
    try { return localStorage.getItem(a); } catch { return null; }
  }
  async yaz(a: string, d: string): Promise<void> {
    localStorage.setItem(a, d); // hata yukarı gider: kayıt başarısız sayılır
  }
  async sil(a: string): Promise<void> {
    try { localStorage.removeItem(a); } catch { /* yoksa sorun değil */ }
  }
}

// FNV-1a: küçük ve hızlı doğrulama özeti (bozulmayı yakalamak için; güvenlik için değil).
function ozet(metin: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < metin.length; i++) {
    h ^= metin.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

interface Zarf { sayac: number; ozet: string; veri: string }
const YUVALAR = ['kokcal.kayit.0', 'kokcal.kayit.1'];

export type Kaynak = 'yeni oyun' | 'kayıt' | 'kopyalardan biri bozuktu, sağlam olan açıldı';

export class Kayitci {
  private sayac = 0;
  sonKayit: number | null = null;
  sonHata: string | null = null;
  kaynak: Kaynak = 'yeni oyun';
  silmeIzni: 'soruluyor' | 'verildi' | 'verilmedi' | 'desteklenmiyor' = 'soruluyor';

  constructor(private depo: Depo = new TarayiciDeposu()) {}

  /** iPhone'dan "verimi silme" izni ister (ana ekran uygulamalarında verilmeye daha yatkın). */
  async izinIste(): Promise<void> {
    const s = navigator.storage;
    if (!s?.persist) { this.silmeIzni = 'desteklenmiyor'; return; }
    try {
      const zaten = (await s.persisted?.()) ?? false;
      this.silmeIzni = zaten || (await s.persist()) ? 'verildi' : 'verilmedi';
    } catch {
      this.silmeIzni = 'verilmedi';
    }
  }

  async yukle(): Promise<Kayit> {
    const adaylar: { zarf: Zarf; kayit: Kayit }[] = [];
    let bozukVar = false;
    for (const yuva of YUVALAR) {
      const ham = await this.depo.oku(yuva);
      if (!ham) continue;
      try {
        const zarf = JSON.parse(ham) as Zarf;
        if (ozet(zarf.veri) !== zarf.ozet) throw new Error('özet tutmuyor');
        adaylar.push({ zarf, kayit: this.goc(JSON.parse(zarf.veri)) });
      } catch {
        bozukVar = true; // okunamayan ya da bozuk yuva atlanır
      }
    }
    if (!adaylar.length) {
      this.kaynak = 'yeni oyun';
      return yeniKayit();
    }
    adaylar.sort((a, b) => b.zarf.sayac - a.zarf.sayac);
    this.sayac = adaylar[0].zarf.sayac;
    this.kaynak = bozukVar ? 'kopyalardan biri bozuktu, sağlam olan açıldı' : 'kayıt';
    this.sonKayit = adaylar[0].kayit.zaman;
    return adaylar[0].kayit;
  }

  private goc(veri: Record<string, unknown>): Kayit {
    let v = veri;
    let surum = Number(v.surum ?? 1);
    while (surum < KAYIT_SURUMU) {
      const cevir = GOCLER[surum];
      if (!cevir) throw new Error(`sürüm ${surum} için çevirici yok`);
      v = cevir(v);
      surum++;
      v.surum = surum;
    }
    // Eksik alanları varsayılanla tamamla (biçime yeni alan eklenirse eski kayıt bozulmasın).
    const t = yeniKayit();
    const k = { ...t, ...v } as Kayit;
    k.ayarlar = { ...t.ayarlar, ...(v.ayarlar as object) };
    k.deneme = { ...t.deneme, ...(v.deneme as object) };
    k.saribel = { ...t.saribel, ...(v.saribel as object) };
    return k;
  }

  /** Sırayla iki yuvadan birine yazar; böylece önceki iyi kayıt hep durur. */
  async kaydet(k: Kayit): Promise<boolean> {
    try {
      k.zaman = Date.now();
      k.surum = KAYIT_SURUMU;
      const veri = JSON.stringify(k);
      const sayac = this.sayac + 1;
      const zarf: Zarf = { sayac, ozet: ozet(veri), veri };
      await this.depo.yaz(YUVALAR[sayac % 2], JSON.stringify(zarf));
      this.sayac = sayac;
      this.sonKayit = k.zaman;
      this.sonHata = null;
      return true;
    } catch (e) {
      this.sonHata = e instanceof Error ? e.message : String(e);
      return false;
    }
  }

  async sifirla(): Promise<void> {
    for (const y of YUVALAR) await this.depo.sil(y);
    this.sayac = 0;
    this.sonKayit = null;
    this.kaynak = 'yeni oyun';
  }
}
