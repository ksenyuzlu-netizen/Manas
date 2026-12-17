import * as THREE from 'three';
import type { Bolum } from '../bolum';
import type { Oyuncu } from '../../oyuncu';
import type { Kontrol } from '../../kontrol';
import { atesKesik, oyuncuKoy, zeminKur } from '../zemin';
import { ruzgarKoy } from '../../supheOrtak';
import { Yagmaci } from '../../dusman';
import { Kurt, Suru } from '../../kurt';
import { Kalkanli } from '../../kalkanli';
import { Uzakci } from '../../uzakci';
import { Gozcu } from '../../gozcu';
import {
  BAKIS, BALBALLAR, BOLGE2, DERE, DKD, GIZLI_YERLER, KAYIT_NOKTALARI, KEMIK_GIRISI, KORUNAK, SIRT, TUFEKCI_KAYASI, YOL,
  icinde, korunakta, sinirla, yolParam, yolYonu, zeminY,
} from './harita';
import { ParcaYukleyici, type ParcaKurulum } from './parca';
import { LEKE_EN_COK, SUS_KAYALAR2, parca1Kur, parca2Kur, ISIK_GECIS, type SaribelSahne } from './sahne';
import { AraSahne } from './araSahne';

/**
 * Kart 17–18: Bölüm 4 Sarı-Bel (yapımda).
 * Parça 1: ① çayır (kurt sürüsü), ② kıvrımlı rampa (R1, R2, R3). Parça 2: ③ balbal düzlüğü, ④ bakış noktası (ara sahne),
 * ⑤ sırt geçidi (açık sırt: 2 gözcü + tüfekçi; otlu dere: 2 kurt rüzgâr altında).
 * Yerleşim ve uyanma (9.3) savaş tasarımcısının kararı:
 *  - Hepsi baştan yerinde, boşta ('bos'); kendi algısıyla uyanır. Yükseklik farkı >4 m ise algılamaz, ok atmaz (zemin.ts).
 *  - R3 (kalkanlı + okçu) uyku kapısının ardında: R2'nin hepsi ölünce 1,5 sn sonra ya da oyuncu kol 3'te x>20 iken açılır.
 *  - Okçular ve tüfekçi çapalı: dar dikdörtgende kalır, yamaca yürümez.
 *  - Parça 2: zamanlayıcı yok; uyanma oyuncunun kendi bölge dikdörtgenine girişidir (açık yol / dere). Boru yalnız açık
 *    yoldaki tüfekçiyi uyandırır (ilk atış +1 sn); tüfekçi iki atış arası ≥4 sn.
 *  - Balbal düzlüğü (korunak): oyuncu buradayken kimse algılamaz, peştekiler bırakıp nöbete yürür; düşman giremez (B.6).
 */
export type KayitNoktasi = keyof typeof KAYIT_NOKTALARI;

const R3_GECIKME = 1.5;
const GI_YAKIN = 1.8;
const K2_YAKIN = 4;
const PESTE = { enCok: 4, uzak: 18, dikey: 3, yakin: 10 };
type Kutu = { x1: number; x2: number; z1: number; z2: number };
const CAYIR_KUTU: Kutu = { x1: -35, x2: 35, z1: 0, z2: 47 };
/** Kart 18: dere kurtlarının kutusu (savaş tasarımcısı; #96 kaçışı da içinde). */
const DERE_KUTU: Kutu = { x1: 98, x2: 134, z1: -37, z2: -16 };
/** Bölgeler: Parça 1 yol üzerindeki yer (m), Parça 2 dikdörtgen. */
const BOLGE = { kurt: [0, 60], R1: [57, 135], R2: [112, 185] } as const;
type Bolge = readonly [number, number] | Kutu;
const BOSTA = new Set(['bos', 'ara', 'don', 'olu', 'kacis']);
type Kovalayan = { canli: boolean; konum: THREE.Vector3 };
type Dusman = { canli: boolean; konum: THREE.Vector3; grup: THREE.Group; carp?: { x: number; z: number }; nobeteDon?(): void; durum?: string };
/** Parça sınırları (teknik sanatçı: histerezis): Parça 1 x > 90'da atılır, x < 73'te yeniden kurulur. */
const PARCA1_AT = 90, PARCA1_KUR = 73;
/** Rüzgâr (savaş tasarımcısı): düzlükte x 62 → 86 arası KD→GB'den doğuya yumuşak döner. */
const RUZGAR = { x1: 62, x2: 86, a1: -Math.PI / 4, a2: Math.PI / 2 };
/** Işık (sinematograf): x ≥ 84'te 4b, x < 78'de 4a. */
const ISIK_SINIR = { gir: 84, cik: 78 };

const icindeKutu = (r: Kutu, x: number, z: number) => x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2;

export class SaribelBolumu implements Bolum {
  readonly kimlik = 'saribel' as const;
  kayitNoktasi: KayitNoktasi = 'K1';
  buluntular: string[] = [];
  /** Kart 18: görülen ara sahneler (kayda girer; bir kez oynar). */
  gorulen: string[] = [];
  /** Kayıt noktasına varınca ya da gizli yer bulununca (main.ts hemen kaydeder). */
  kaydetIste: () => void = () => {};
  parcalar = new ParcaYukleyici();
  /** Deneme ve panel için harita işlevleri. */
  readonly harita = { zeminY, icinde, yolParam, korunakta, YOL, SIRT, DERE, KAYIT_NOKTALARI, GIZLI_YERLER, BALBALLAR, BAKIS, KEMIK_GIRISI, KORUNAK, BOLGE2, TUFEKCI_KAYASI, DKD, SUS_KAYALAR2, DERE_KUTU, atesKesik };
  private r2: { canli: boolean }[] = [];
  private r3: object[] = [];
  private kapiAcik = false;
  private kovalayanlar: Kovalayan[] = [];
  private vazgecen = new Set<object>();
  private bolge = new Map<object, Bolge>();
  private kutu = new Map<object, Kutu>();
  private kilit = new Map<object, number>();
  private zaman = 0;
  private oyuncuS = 0;
  private ox = 0;
  private oz = 0;
  peste = 0;
  enCokPeste = 0;
  private kapiSure = -1;
  private piriltiler = new Map<string, THREE.Object3D>();
  private sahne: SaribelSahne | null = null;
  private arac: Parameters<Bolum['dusmanKur']>[0] | null = null;
  /** Parça 1 ve Parça 2 düşmanları (parça atılınca sahneden çıkarılır). */
  private dusman1: Dusman[] = [];
  private dusman2: Dusman[] = [];
  private gozculer2: Gozcu[] = [];
  private tufekci: Uzakci | null = null;
  private boruOnce = false;
  /** Kart 18: 4a → 4b ışık karışımı (0..1, doğrusal; uygulanırken yumuşatılır). */
  isik = 0;
  private isikHedef = 0;
  private kemikte = false;
  /** Kart 18: bakış noktası ara sahnesi. */
  araSahne: AraSahne | undefined;
  /** Deneme için: ara sahne kaç kez başladı. */
  araSahneSayisi = 0;
  get r3Uyanik(): boolean { return this.kapiAcik; }
  /** Deneme için: bütün Sarı-Bel düşmanları (iki parça). */
  get dusmanlar(): Dusman[] { return [...this.dusman1, ...this.dusman2]; }
  get gozculer(): Gozcu[] { return this.gozculer2; }

  constructor() {
    zeminKur({
      y: zeminY,
      sinirla,
      yolYonu,
      uyuyor: (ben) => (!this.kapiAcik && this.r3.includes(ben)) || this.vazgecen.has(ben) || this.bolgeDisi(ben) || (this.kilit.get(ben) ?? -1) > this.zaman,
      korunak: korunakta,
    });
    ruzgarKoy(RUZGAR.a1); // KD → GB (plan §1, Kart 14 öğretimi: kurtlar rüzgâr üstünde)
  }

  /** Kart 18: sahne ve kontrol bağlanır (main.ts); Parça 1 hemen kurulur. */
  sahneBagla(s: SaribelSahne, kontrol: Kontrol): void {
    this.sahne = s;
    this.araSahne = new AraSahne(kontrol, s, this);
    this.parcalar = new ParcaYukleyici((no) => (no === 1 ? parca1Kur() : no === 2 ? parca2Kur() : null), s.scene, s.engeller, (no, k) => this.parcaKuruldu(no, k));
    this.parcalar.yuklendi(1, true);
  }

  private parcaKuruldu(no: number, k: ParcaKurulum | null): void {
    if (k) {
      // Pırıltılar kurulum adımlarında yaratılır: son adımdan sonra kaydet.
      k.adimlar.push(() => { for (const p of k.pirilti) { this.piriltiler.set(p.name, p); p.visible = !this.buluntular.includes(p.name); } });
    }
    if (no === 1) for (const d of this.dusman1) if (!d.grup.parent) this.arac?.sahne.add(d.grup);
    if (no === 2 && this.dusman2.length === 0) this.dusman2Kur();
    if (no === 2) for (const d of this.dusman2) if (!d.grup.parent) this.arac?.sahne.add(d.grup);
  }

  /** Eski arayüz (main.ts kayıttan sonra): pırıltıların görünürlüğü. */
  piriltiKoy(): void { for (const [ad, p] of this.piriltiler) p.visible = !this.buluntular.includes(ad); }

  dogusYeri(): { x: number; z: number; yon: number } { return { ...KAYIT_NOKTALARI[this.kayitNoktasi] }; }

  dusmanKur(a: Parameters<Bolum['dusmanKur']>[0]): void {
    const { oyuncu: o, sahne, carpismalar, kamera } = a;
    this.arac = a;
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
    for (const k of o.suru.kurtlar) { this.bolge.set(k, BOLGE.kurt); this.kutu.set(k, CAYIR_KUTU); }
    for (const y of o.yagmacilar) this.bolge.set(y, y.ad.startsWith('R1') ? BOLGE.R1 : BOLGE.R2);
    // R3: rampanın tepesinde kalkanlı + okçu (uyku kapısı).
    const ka = new Kalkanli('R3 kalkanlı', { x: 34, z: -34 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, o.yagmacilar);
    o.kalkanlilar.push(ka);
    const ok3 = new Uzakci('R3 okçu', 'okcu', { x: 40, z: -35 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.yagmacilar, o.hak);
    ok3.capa = { x1: 37, x2: 43, z1: -36.5, z2: -32.5 };
    o.uzakcilar.push(ok3);
    this.r3.push(ka, ok3);
    this.dusman1 = [...o.yagmacilar, ...o.suru.kurtlar, ...o.kalkanlilar, ...o.uzakcilar] as unknown as Dusman[];
  }

  /** Kart 18: Parça 2 düşmanları, Parça 2 ilk kurulduğunda bir kez (K1'deki 10 düşman ve Kart 17 maddeleri değişmesin). */
  private dusman2Kur(): void {
    const a = this.arac;
    if (!a) return;
    const { oyuncu: o, sahne, carpismalar, kamera } = a;
    // ⑤ Açık sırt yolu: 2 gözcü devriye, 1 tüfekçi kaya üstünde (çapalı; platformdan inmez).
    // Kart 18 (kural bekçisi): devriye uçları balbal sırasına ≥30 m (en yakın balbal (84,−51)).
    const g1 = new Gozcu('S gözcü 1', { x: 115, z: -53.6 }, { x: 123, z: -53.8 }, sahne, carpismalar, o.savas, o.yagmacilar, o.gozculer);
    const g2 = new Gozcu('S gözcü 2', { x: 127, z: -52.8 }, { x: 137, z: -49.8 }, sahne, carpismalar, o.savas, o.yagmacilar, o.gozculer);
    const t = new Uzakci('S tüfekçi', 'tufekci', { x: 118, z: -45 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.yagmacilar, o.hak);
    t.capa = { x1: 114.5, x2: 121.5, z1: -46.5, z2: -43.5 };
    t.enAzBekle = 4;
    o.uzakcilar.push(t);
    this.tufekci = t;
    this.gozculer2 = [g1, g2];
    // Otlu dere: 2 kurt (önder + kurt) rüzgâr altında, düzlüğün güney kenarında; ayrı sürü.
    const su = new Suru();
    new Kurt('dere önderi', true, { x: 114, z: -19 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, su);
    new Kurt('dere kurdu', false, { x: 119, z: -20.5 }, sahne, carpismalar, o.savas, o.savunma, kamera, o.hak, su);
    o.ekSuruler.push(su);
    for (const g of [g1, g2, t]) this.bolge.set(g, BOLGE2.acik);
    for (const k of su.kurtlar) { this.bolge.set(k, BOLGE2.dere); this.kutu.set(k, DERE_KUTU); }
    this.kovalayanlar.push(...su.kurtlar, t);
    this.dusman2 = [g1, g2, t, ...su.kurtlar] as unknown as Dusman[];
  }

  diril(d: { canli: boolean } | { kurtlar: { canli: boolean }[] }): boolean {
    if (this.kayitNoktasi === 'K1') return true;
    if ('kurtlar' in d) return d.kurtlar.some((k) => k.canli);
    return d.canli;
  }

  sifirla(): void {
    this.vazgecen.clear();
    this.kilit.clear();
    if (this.r2.some((d) => d.canli)) { this.kapiAcik = false; this.kapiSure = -1; }
    // Doğuşta parçalar hemen (yükleme görülmez: doğuş yeri kayıt noktası).
    const d = this.dogusYeri();
    this.parcaDuzen(d.x, d.z, true);
    this.isik = this.isikHedef = d.x >= ISIK_SINIR.gir ? 1 : 0;
    this.sahne?.isikKoy(this.isik);
    this.ruzgar(d.x);
  }

  /** Parça yükleme kuralları (sınır kayıt noktalarının arkasında). */
  private parcaDuzen(x: number, z: number, hemen = false): void {
    if (!this.sahne) return;
    const p = this.parcalar;
    // Parça 2: K2'ye yaklaşınca (rampanın tepesi) ya da Parça 2'de doğunca.
    if (!p.yukluMu(2) && (x > 55 || (x > 30 && zeminY(x, z) > 20))) p.yuklendi(2, hemen);
    // Parça 1: Parça 2 tamamen içerideyken atılır; geri dönerken K2'ye 25 m kala yeniden kurulur.
    if (p.yukluMu(1) && x > PARCA1_AT) { p.at(1); for (const d of this.dusman1) d.grup.removeFromParent(); }
    else if (!p.yukluMu(1) && x < PARCA1_KUR) p.yuklendi(1, hemen);
    p.adim();
  }

  /** Rüzgâr (savaş tasarımcısı): Parça 1 KD → GB, Parça 2'de doğuya (dere kurtları oyuncunun rüzgâr altında). */
  private ruzgar(x: number): void {
    const t = Math.min(1, Math.max(0, (x - RUZGAR.x1) / (RUZGAR.x2 - RUZGAR.x1)));
    ruzgarKoy(RUZGAR.a1 + (RUZGAR.a2 - RUZGAR.a1) * t);
  }

  /** Işık geçişi 4a ↔ 4b (1,8 sn, yumuşak; ani kesme yok). Ara sahne sırasında da sürer. */
  isikAdim(dt: number): void {
    if (this.isik === this.isikHedef) return;
    const d = dt / ISIK_GECIS;
    this.isik = this.isik < this.isikHedef ? Math.min(this.isikHedef, this.isik + d) : Math.max(this.isikHedef, this.isik - d);
    this.sahne?.isikKoy(0.5 - 0.5 * Math.cos(Math.PI * this.isik)); // easeInOutSine
  }
  isikHedefKoy(h: 0 | 1): void { this.isikHedef = h; }

  guncelle(dt: number, o: Oyuncu): void {
    this.zaman += dt;
    const p = o.konumAl();
    const y = zeminY(p.x, p.z);
    this.ox = p.x;
    this.oz = p.z;
    // Uyku kapısı (R3).
    if (!this.kapiAcik) {
      if (p.x > 20 && y > 20) this.kapiAcik = true;
      else if (this.r2.every((d) => !d.canli)) {
        if (this.kapiSure < 0) this.kapiSure = R3_GECIKME;
        this.kapiSure -= dt;
        if (this.kapiSure <= 0) this.kapiAcik = true;
      }
    }
    this.parcaDuzen(p.x, p.z);
    this.ruzgar(p.x);
    if (p.x >= ISIK_SINIR.gir) this.isikHedef = 1;
    else if (p.x < ISIK_SINIR.cik) this.isikHedef = 0;
    this.isikAdim(dt);
    this.korunak(p.x, p.z);
    this.pesteGuncelle(p.x, p.z, y);
    this.boru();
    // K2: kayıt noktası; Parça 2 sınırı.
    const k2 = KAYIT_NOKTALARI.K2;
    if (this.kayitNoktasi !== 'K2' && Math.hypot(p.x - k2.x, p.z - k2.z) < K2_YAKIN) {
      this.kayitNoktasi = 'K2';
      o.savunma.metin('Kayıt: K2', '#efe4cc');
      this.parcalar.yuklendi(2);
      this.kaydetIste();
    }
    // ④ Bakış noktası: ilk girişte ara sahne (kayda girer, bir kez).
    if (this.araSahne && !this.gorulen.includes('Beejin') && p.x >= BAKIS.x1 && p.x <= BAKIS.x2 && p.z >= BAKIS.z1 && p.z <= BAKIS.z2 && o.savunma.can > 0) {
      this.gorulen.push('Beejin');
      this.araSahneSayisi++;
      this.isikHedef = 1;
      this.araSahne.basla();
      this.kaydetIste();
    }
    // Kemik boğazı girişi (J): Parça 3 sınırı (Kart 19).
    const kemik = icindeKutu(KEMIK_GIRISI, p.x, p.z);
    if (kemik && !this.kemikte) { o.savunma.metin('Kemik boğazı · Parça 3 yapımda', '#efe4cc'); this.parcalar.yuklendi(3); }
    this.kemikte = kemik;
    // Gizli yerler: yer tutucu yazı (asıl metin ayrı iş: kültür danışmanı + kullanıcı onayı).
    for (const g of GIZLI_YERLER) {
      if (this.buluntular.includes(g.ad) || Math.hypot(p.x - g.x, p.z - g.z) > GI_YAKIN) continue;
      this.buluntular.push(g.ad);
      o.savunma.metin('Destandan bir parça (yapımda)', '#f2d37a');
      const m = this.piriltiler.get(g.ad);
      if (m) m.visible = false;
      this.kaydetIste();
    }
    this.lekeGuncelle(o);
    if (this.sahne && this.arac) this.sahne.uzakGuncelle(this.arac.kamera, this.parcalar.yukluMu(2), this.gorulen.includes('Beejin'));
  }

  /** Kart 18 (savaş tasarımcısı): balbal düzlüğü koruması. */
  private korunak(x: number, z: number): void {
    const o = this.arac?.oyuncu;
    if (!o) return;
    const hepsi = [...this.dusman1, ...this.dusman2];
    const oyuncuIcerde = korunakta(x, z);
    for (const d of hepsi) {
      if (!d.canli) continue;
      // Oyuncu düzlükteyken peştekiler mesafe ne olursa olsun bırakır (gözcü aramayı bırakır; okçu/tüfekçi nişanı keser).
      if (oyuncuIcerde && d.durum !== undefined && !BOSTA.has(d.durum) && d.durum !== 'devriye') {
        if (this.kovalayanlar.includes(d)) this.vazgec(d); else d.nobeteDon?.();
      }
      // Hiçbir düşman düzlüğe (+2 m) girmez: içine düşen en yakın kenarın dışına itilir.
      const k = d.konum;
      for (const r of KORUNAK) {
        if (!icindeKutu(r, k.x, k.z)) continue;
        const sec = [[k.x - r.x1, r.x1 - 0.05, 0], [r.x2 - k.x, r.x2 + 0.05, 0], [k.z - r.z1, r.z1 - 0.05, 1], [r.z2 - k.z, r.z2 + 0.05, 1]] as const;
        const en = [...sec].sort((a, b) => a[0] - b[0])[0];
        if (en[2] === 0) k.x = en[1]; else k.z = en[1];
        if (d.carp) { d.carp.x = k.x; d.carp.z = k.z; }
        k.y = zeminY(k.x, k.z);
        d.nobeteDon?.();
      }
    }
  }

  /** Kart 18: gözcünün borusu açık yoldaki tüfekçiyi uyandırır (ilk atış +1 sn; savaş tasarımcısı). */
  private boru(): void {
    const caldi = this.gozculer2.some((g) => g.boruCaldiMi);
    if (caldi && !this.boruOnce && this.tufekci && icindeKutu(BOLGE2.acik, this.ox, this.oz) && !korunakta(this.ox, this.oz)) this.tufekci.uyandir(1);
    this.boruOnce = caldi;
  }

  /** Kart 18 (sinematograf): karakterlerin altında yumuşak gölge lekesi (oyuncu + yakındaki canlı düşmanlar). */
  private lekeGuncelle(o: Oyuncu): void {
    const l = this.sahne?.lekeler;
    if (!l) return;
    const m = new THREE.Matrix4(), p = o.yer;
    let n = 0;
    const koy = (x: number, z: number, cap: number) => {
      if (n >= LEKE_EN_COK) return;
      m.makeScale(cap, 1, cap).setPosition(x, zeminY(x, z) + 0.04, z);
      l.setMatrixAt(n++, m);
    };
    koy(p.x, p.z, 1.1);
    for (const d of [...this.dusman1, ...this.dusman2]) {
      if (!d.canli || !d.grup.parent || !d.grup.visible) continue;
      if (Math.abs(d.konum.x - p.x) > 40 || Math.abs(d.konum.z - p.z) > 40) continue;
      koy(d.konum.x, d.konum.z, 1.1);
    }
    l.count = n;
    l.instanceMatrix.needsUpdate = true;
  }

  private vazgec(d: Kovalayan): void {
    this.vazgecen.add(d);
    (d as unknown as { nobeteDon(): void }).nobeteDon();
  }

  /** Oyuncu bu düşmanın bölgesinin dışında mı (bölgesi olmayan için hayır). */
  private bolgeDisi(ben: object): boolean {
    const b = this.bolge.get(ben);
    if (!b) return false;
    if ('x1' in b) return !icindeKutu(b, this.ox, this.oz);
    return this.oyuncuS < b[0] || this.oyuncuS > b[1];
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
      const kutu = this.kutu.get(d);
      if (kutu) {
        // Kurtlar kendi kutusunda kalır (savaş tasarımcısı kural 8; #96 kaçışı da içinde).
        const k = d.konum, c = (d as unknown as { carp: { x: number; z: number } }).carp;
        k.x = c.x = Math.min(Math.max(k.x, kutu.x1), kutu.x2);
        k.z = c.z = Math.min(Math.max(k.z, kutu.z1), kutu.z2);
      }
      if (!d.canli || BOSTA.has(durum(d))) continue;
      const u = Math.hypot(d.konum.x - x, d.konum.z - z);
      if (u > PESTE.uzak || (u > PESTE.yakin && (Math.abs(d.konum.y - y) > PESTE.dikey || this.bolgeDisi(d)))) { this.vazgec(d); continue; }
      peste.push({ d, u });
    }
    peste.sort((a, b) => a.u - b.u);
    for (const { d } of peste.slice(PESTE.enCok)) this.vazgec(d);
    this.peste = Math.min(peste.length, PESTE.enCok);
    this.enCokPeste = Math.max(this.enCokPeste, this.peste);
  }

  satir(): string {
    return `Sarı-Bel: kayıt ${this.kayitNoktasi} · R3 ${this.kapiAcik ? 'uyanık' : 'uykuda'} · peşte ${this.peste} · parçalar ${this.parcalar.satir()} · ışık ${this.isik.toFixed(2)} · bulunan ${this.buluntular.join(', ') || 'yok'}`;
  }
}

export { DKD };
