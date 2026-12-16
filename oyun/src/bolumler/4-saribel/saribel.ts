import type * as THREE from 'three';
import type { Bolum } from '../bolum';
import type { Oyuncu } from '../../oyuncu';
import { oyuncuKoy, zeminKur } from '../zemin';
import { ruzgarKoy } from '../../supheOrtak';
import { Yagmaci } from '../../dusman';
import { Kurt } from '../../kurt';
import { Kalkanli } from '../../kalkanli';
import { Uzakci } from '../../uzakci';
import { GIZLI_YERLER, KAYIT_NOKTALARI, PARCA2_SINIRI, YOL, icinde, sinirla, yolParam, yolYonu, zeminY } from './harita';
import { ParcaYukleyici } from './parca';

/**
 * Kart 17: Bölüm 4 Sarı-Bel (yapımda). Parça 1: ① çayır (kurt sürüsü, gizlenme), ② kıvrımlı rampa (R1, R2, R3).
 * Yerleşim ve uyanma (9.3) savaş tasarımcısının kararı:
 *  - Hepsi baştan yerinde, boşta ('bos'); kendi algısıyla uyanır. Yükseklik farkı >4 m ise algılamaz, ok atmaz (zemin.ts).
 *  - R3 (kalkanlı + okçu) uyku kapısının ardında: R2'nin hepsi ölünce 1,5 sn sonra ya da oyuncu kol 3'te x>20 iken açılır
 *    (E.3: R2 ve R3 aynı anda saldırmaz).
 *  - Okçular çapalı: kol 3 boyunca dar dikdörtgende kalır, yamaca yürümez.
 */
export type KayitNoktasi = keyof typeof KAYIT_NOKTALARI;

const R3_GECIKME = 1.5;
const GI_YAKIN = 1.8;
const K2_YAKIN = 4;
/**
 * Savaş tasarımcısı (Kart 17 geri dönüşü, E.3 her durumda ≤6 ekranda): her grubun yol üzerinde bölgesi var (yolParam, m).
 * Oyuncu bölge dışındayken grup algılamaz. Peşteki düşman 18 m'den uzaklaşılınca ya da (bölge dışı ya da |Δy|>3 iken)
 * 10 m'den uzaktaysa peşi ANINDA bırakır ve son görülen yere bakmadan yürüyerek nöbet yerine döner (#105; can korunur;
 * "son görülen yere bakma" adımı oyuncunun yanına yürütüyordu). 10 m içindeki dövüş bırakılmaz. Peşte en çok 4.
 * Kurtlar çayır kutusundan çıkmaz (#96 kaçışı içinde).
 */
const PESTE = { enCok: 4, uzak: 18, dikey: 3, yakin: 10 };
const CAYIR_KUTU = { x1: -35, x2: 35, z1: 0, z2: 47 };
/** Bölgeler (yol üzerindeki yer, m; YOL_BIRIKIM: rampa dibi ≈57, kıvrım 1 ≈105, kıvrım 2 ≈160, kol 3 sonu ≈208). */
const BOLGE = { kurt: [0, 60], R1: [57, 135], R2: [112, 185] } as const;
const BOSTA = new Set(['bos', 'ara', 'don', 'olu', 'kacis']);
type Kovalayan = { canli: boolean; konum: THREE.Vector3 };

export class SaribelBolumu implements Bolum {
  readonly kimlik = 'saribel' as const;
  kayitNoktasi: KayitNoktasi = 'K1';
  buluntular: string[] = [];
  /** Kayıt noktasına varınca ya da gizli yer bulununca (main.ts hemen kaydeder). */
  kaydetIste: () => void = () => {};
  readonly parcalar = new ParcaYukleyici();
  /** Deneme ve panel için harita işlevleri. */
  readonly harita = { zeminY, icinde, yolParam, YOL, KAYIT_NOKTALARI, GIZLI_YERLER };
  private r2: { canli: boolean }[] = [];
  private r3: object[] = [];
  private kapiAcik = false;
  /** Yağmacı ve kurtlar (peşe takılanlar); vazgeçen düşman algılamaz, eve döner, boşa geçince yeniden algılar. */
  private kovalayanlar: Kovalayan[] = [];
  private vazgecen = new Set<object>();
  private bolge = new Map<object, readonly [number, number]>();
  /** Yerine varan bırakmış düşman 3 sn algılamaz (savaş tasarımcısı: yeniden uyan-bırak döngüsü olmasın). */
  private kilit = new Map<object, number>();
  private zaman = 0;
  private oyuncuS = 0;
  /** Deneme için: bu karede peşte olan sayısı ve en çoğu. */
  peste = 0;
  enCokPeste = 0;
  private kapiSure = -1;
  private pirilti: THREE.Object3D[] = [];
  /** Deneme ve panel için: R3 uyku kapısı açıldı mı. */
  get r3Uyanik(): boolean { return this.kapiAcik; }

  constructor() {
    zeminKur({
      y: zeminY,
      sinirla,
      yolYonu,
      uyuyor: (ben) => (!this.kapiAcik && this.r3.includes(ben)) || this.vazgecen.has(ben) || this.bolgeDisi(ben) || (this.kilit.get(ben) ?? -1) > this.zaman,
    });
    ruzgarKoy(-Math.PI / 4); // KD → GB (plan §1, Kart 14 öğretimi: kurtlar rüzgâr üstünde)
    this.parcalar.yuklendi(1);
  }

  piriltiKoy(p: THREE.Object3D[]): void {
    this.pirilti = p;
    for (const m of p) m.visible = !this.buluntular.includes(m.name);
  }

  dogusYeri(): { x: number; z: number; yon: number } { return { ...KAYIT_NOKTALARI[this.kayitNoktasi] }; }

  dusmanKur({ oyuncu: o, sahne, carpismalar, kamera }: Parameters<Bolum['dusmanKur']>[0]): void {
    o.savas.kuklalariKaldir();
    oyuncuKoy(o.yer); // yol izleme hedefi
    // ① Çayır: sürü 3 (önder dahil; öğretim alanı), ot öbeği O2'nin kuzeydoğusunda.
    for (const [i, ev] of ([[11, 5], [7, 3], [14, 2]] as const).entries()) {
      new Kurt(i === 0 ? 'boz önder' : `kurt ${i}`, i === 0, { x: ev[0], z: ev[1] }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.suru);
    }
    // ② R1: kıvrım 1 cebinde 2 yağmacı.
    for (const [i, ev] of ([[45, -12], [46, -18]] as const).entries()) {
      o.yagmacilar.push(new Yagmaci(`R1 yağmacı ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar));
    }
    // R2: kıvrım 2 cebinde 2 yağmacı + üst sette (kol 3 başı) okçu.
    for (const [i, ev] of ([[-5, -24], [-6, -30]] as const).entries()) {
      const y = new Yagmaci(`R2 yağmacı ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar);
      o.yagmacilar.push(y);
      this.r2.push(y);
    }
    const ok2 = new Uzakci('R2 okçu', 'okcu', { x: 6, z: -34 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.yagmacilar, o.hak);
    ok2.capa = { x1: 3, x2: 14, z1: -35.5, z2: -32.5 };
    o.uzakcilar.push(ok2);
    this.r2.push(ok2);
    this.kovalayanlar.push(...o.yagmacilar, ...o.suru.kurtlar);
    for (const k of o.suru.kurtlar) this.bolge.set(k, BOLGE.kurt);
    for (const y of o.yagmacilar) this.bolge.set(y, y.ad.startsWith('R1') ? BOLGE.R1 : BOLGE.R2);
    // R3: rampanın tepesinde kalkanlı + okçu (uyku kapısı).
    const ka = new Kalkanli('R3 kalkanlı', { x: 34, z: -34 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar);
    o.kalkanlilar.push(ka);
    const ok3 = new Uzakci('R3 okçu', 'okcu', { x: 40, z: -35 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.yagmacilar, o.hak);
    ok3.capa = { x1: 37, x2: 43, z1: -36.5, z2: -32.5 };
    o.uzakcilar.push(ok3);
    this.r3.push(ka, ok3);
  }

  /** Düşünce: K2'den doğuluyorsa arkada kalan (ölü) düşmanlar dirilmez. */
  diril(d: { canli: boolean } | { kurtlar: { canli: boolean }[] }): boolean {
    if (this.kayitNoktasi === 'K1') return true;
    if ('kurtlar' in d) return d.kurtlar.some((k) => k.canli);
    return d.canli;
  }

  sifirla(): void {
    this.vazgecen.clear();
    this.kilit.clear();
    if (this.r2.some((d) => d.canli)) { this.kapiAcik = false; this.kapiSure = -1; }
  }

  guncelle(dt: number, o: Oyuncu): void {
    this.zaman += dt;
    const p = o.konumAl();
    const y = zeminY(p.x, p.z);
    // Uyku kapısı (R3).
    if (!this.kapiAcik) {
      if (p.x > 20 && y > 20) this.kapiAcik = true;
      else if (this.r2.every((d) => !d.canli)) {
        if (this.kapiSure < 0) this.kapiSure = R3_GECIKME;
        this.kapiSure -= dt;
        if (this.kapiSure <= 0) this.kapiAcik = true;
      }
    }
    this.pesteGuncelle(p.x, p.z, y);
    // K2: kayıt noktası; Parça 2 sınırı (bu kartta yalnız yazı).
    const k2 = KAYIT_NOKTALARI.K2;
    if (this.kayitNoktasi !== 'K2' && Math.hypot(p.x - k2.x, p.z - k2.z) < K2_YAKIN) {
      this.kayitNoktasi = 'K2';
      o.savunma.metin('Kayıt: K2 · Parça 2 yapımda', '#efe4cc');
      this.parcalar.yuklendi(2);
      this.kaydetIste();
    } else if (p.x > PARCA2_SINIRI.x && this.parcalar.yukluMu(2) === false) this.parcalar.yuklendi(2);
    // Gizli yerler: yer tutucu yazı (asıl metin ayrı iş: kültür danışmanı + kullanıcı onayı).
    for (const g of GIZLI_YERLER) {
      if (this.buluntular.includes(g.ad) || Math.hypot(p.x - g.x, p.z - g.z) > GI_YAKIN) continue;
      this.buluntular.push(g.ad);
      o.savunma.metin('Destandan bir parça (yapımda)', '#f2d37a');
      const m = this.pirilti.find((x) => x.name === g.ad);
      if (m) m.visible = false;
      this.kaydetIste();
    }
  }

  /** Peşi bırakır: algılamaz, son görülen yere bakmadan yürüyerek nöbet yerine döner (#105; can korunur). */
  private vazgec(d: Kovalayan): void {
    this.vazgecen.add(d);
    (d as unknown as { nobeteDon(): void }).nobeteDon();
  }

  /** Oyuncu bu düşmanın bölgesinin dışında mı (bölgesi olmayan için hayır). */
  private bolgeDisi(ben: object): boolean {
    const b = this.bolge.get(ben);
    return !!b && (this.oyuncuS < b[0] || this.oyuncuS > b[1]);
  }

  private pesteGuncelle(x: number, z: number, y: number): void {
    this.oyuncuS = yolParam(x, z);
    const durum = (d: Kovalayan) => (d as unknown as { durum: string }).durum;
    const peste: { d: Kovalayan; u: number }[] = [];
    for (const d of this.kovalayanlar) {
      if (this.vazgecen.has(d)) {
        if (!d.canli || durum(d) === 'bos') { this.vazgecen.delete(d); if (d.canli) this.kilit.set(d, this.zaman + 3); continue; }
        continue; // yürüyerek nöbet yerine dönüyor; varınca ('bos') yeniden algılar
      }
      if (this.bolge.get(d) === BOLGE.kurt) {
        // Kurtlar çayır kutusunda kalır (savaş tasarımcısı kural 8).
        const k = d.konum, c = (d as unknown as { carp: { x: number; z: number } }).carp;
        k.x = c.x = Math.min(Math.max(k.x, CAYIR_KUTU.x1), CAYIR_KUTU.x2);
        k.z = c.z = Math.min(Math.max(k.z, CAYIR_KUTU.z1), CAYIR_KUTU.z2);
      }
      if (!d.canli || BOSTA.has(durum(d))) continue;
      const u = Math.hypot(d.konum.x - x, d.konum.z - z);
      if (u > PESTE.uzak || (u > PESTE.yakin && (Math.abs(d.konum.y - y) > PESTE.dikey || this.bolgeDisi(d)))) { this.vazgec(d); continue; }
      peste.push({ d, u });
    }
    // Sınırın üstündekiler: en uzaktakiler hemen vazgeçer.
    peste.sort((a, b) => a.u - b.u);
    for (const { d } of peste.slice(PESTE.enCok)) this.vazgec(d);
    this.peste = Math.min(peste.length, PESTE.enCok);
    this.enCokPeste = Math.max(this.enCokPeste, this.peste);
  }

  satir(): string {
    return `Sarı-Bel: kayıt ${this.kayitNoktasi} · R3 ${this.kapiAcik ? 'uyanık' : 'uykuda'} · peşte ${this.peste} · parçalar ${this.parcalar.satir()} · bulunan ${this.buluntular.join(', ') || 'yok'}`;
  }
}
