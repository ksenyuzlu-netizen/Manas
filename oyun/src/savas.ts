import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { efekt } from './efektler';
import { zorluk } from './zorluk';
import type { Carpisma } from './sahne';
import { ayar } from './ayarlar';
import { savurusSesi, vurusSesi, sesDurumu, kalkanSesi } from './ses';
import { korkuBildir, MORAL } from './kisilik';

// Adım 7.2 (Karar #45, #46): hafif vuruş zinciri, basılı tut-bırak ağır vuruş, erken basma hafızası,
// vuruşta kısa donma, travma modeliyle ekran sarsıntısı, yer tutucu ses, deneme kuklaları.
// Hedefleme (Karar #46): görünür işaretli yumuşak kilit; gidilen yöndeki en yakın hedef seçilir,
// dokunulan hedef seçilir (4.6), vururken hedefe atılır, kamera hafifçe hedefe yönelir (4.7).

type Tur = 'hafif' | 'agir';
interface Zamanlama { sure: number; vurus: number; iptal: number; adim: number; menzil: number }
// sure: toplam; vurus: çarpma anı; iptal: sıradaki vuruşa geçilebilen an; adim: ileri atılma (m)
const HAFIF: Zamanlama[] = [
  { sure: 0.34, vurus: 0.11, iptal: 0.22, adim: 0.35, menzil: 1.9 },
  { sure: 0.34, vurus: 0.11, iptal: 0.22, adim: 0.35, menzil: 1.9 },
  { sure: 0.5, vurus: 0.16, iptal: 0.36, adim: 0.5, menzil: 2.0 },
];
const AGIR: Zamanlama = { sure: 0.6, vurus: 0.18, iptal: 0.45, adim: 0.7, menzil: 2.3 };
const ZINCIR_ARA = 0.4; // vuruş bittikten sonra zincirin sürdüğü süre (sn)
const VURUS_ACISI = (70 * Math.PI) / 180;
const TRAVMA_AZALMA = 1.6; // saniyede
const SARSINTI = { aci: 0.05, kayma: 0.12 }; // en fazla: radyan, metre

const HEDEF_MENZIL = 8; // m: bu uzaklıktaki hedefler seçilebilir
const DOKUNMA_MENZIL = 12; // m: dokunarak seçilen hedef bu uzaklığa kadar kalır
const HEDEF_ACI = (110 * Math.PI) / 180; // yürürken gidilen yöne bu açıdaki hedefler aday
const ATILMA_MENZIL = 6; // m: hedef bu uzaklıktaysa vururken ona atılır
const ATILMA_HIZ = 14; // m/sn
const VURUS_MESAFE = 1.25; // hedefe atılınca durulan uzaklık (merkezden merkeze)

interface Saldiri { tur: Tur; adim: number; son: boolean; z: Zamanlama; t: number; vurdu: boolean; hedef: Hedef | null; atilma: number; serbestYon: number | null; bitir: boolean }

export interface SavasCikti {
  dondu: boolean;
  saldiriyor: boolean;
  hareketCarpan: number;
  ileriHiz: number;
  yonHedef: number | null;
}

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

/** Hedef alınabilen ve vurulabilen her şey (kukla, düşman). Karar #46, #48. */
export interface Hedef {
  readonly ad: string;
  readonly konum: THREE.Vector3;
  readonly tutamak: THREE.Object3D;
  /** Ölüyse hedef alınmaz, vurulmaz. */
  readonly canli: boolean;
  /** 7.6c: görünmezken hedef alınmaz (Albarstı). */
  readonly gorunmez?: boolean;
  /** 7.7a: patron dövüşü bir bulmacadır; Kırk Çilten patrona saldırmaz. */
  readonly patron?: boolean;
  /** Dengesi bitmiş, sendeliyor: Vuruş'a dokununca bitirici (4.1). */
  readonly bitirilebilir: boolean;
  /** agir: basılı tutulan ağır vuruş (7.5c: kalkanı ağır vuruş kırar). 'kalkan' dönerse vuruş kalkana geldi, hasar yok. */
  vurul(yon: THREE.Vector2, guc: number, hasar: number, denge: number, agir?: boolean): void | 'kalkan';
  bitir(yon: THREE.Vector2): void;
}

/** 4.2: ağır ≈ hafifin 2,5 katı; denge hasarı ayrı. guc: 1 hafif, 2 ağır/zincir sonu, 3 hafif-hafif-ağır. */
const HASAR_CARPAN = { hafif: 1, hafifSon: 1.5, agir: 2.5, hha: 3 };
const DENGE_HASAR = { hafif: 8, hafifSon: 12, agir: 20, hha: 25 };

export class Kukla implements Hedef {
  readonly canli = true;
  readonly bitirilebilir = false;
  readonly grup = new THREE.Group();
  /** Gövde parçaları; y ekseninde döndürülerek kukla bir yöne bakar. */
  readonly ic = new THREE.Group();
  readonly tutamak: THREE.Mesh; // dokunmayı kolaylaştıran görünmez küre
  private govdeMat: THREE.MeshStandardMaterial;
  private egim = new THREE.Vector2();
  private egimHiz = new THREE.Vector2();
  private parlama = 0;
  /** Ek eğim (ör. sendeleme); sallanmaya eklenir. */
  ekEgim = 0;

  constructor(readonly ad: string, x: number, z: number, sahne: THREE.Scene, carpismalar: Carpisma[], renk = 0xe8dcc2, kolVar = true) {
    const agac = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 });
    this.govdeMat = new THREE.MeshStandardMaterial({ color: renk, roughness: 0.9, emissive: 0xa8322a, emissiveIntensity: 0 });
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 10), agac);
    direk.position.y = 0.95;
    const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.9, 14), this.govdeMat);
    govde.position.y = 1.15;
    const kol = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), agac);
    kol.rotation.z = Math.PI / 2;
    kol.position.y = 1.45;
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), this.govdeMat);
    bas.position.y = 1.8;
    for (const m of kolVar ? [direk, govde, kol, bas] : [direk, govde, bas]) { m.castShadow = true; this.ic.add(m); }
    this.grup.add(this.ic);
    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 1.1;
    this.grup.add(this.tutamak);
    this.grup.position.set(x, 0, z);
    sahne.add(this.grup);
    this.carp = { tur: 'daire', x, z, r: 0.3 };
    carpismalar.push(this.carp);
  }

  /** Yürüyen kuklalar için: yeri ve çarpışma dairesini birlikte taşır. */
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };
  tasi(x: number, z: number): void {
    this.grup.position.x = this.carp.x = x;
    this.grup.position.z = this.carp.z = z;
  }

  get konum(): THREE.Vector3 { return this.grup.position; }

  bitir(yon: THREE.Vector2): void { this.vurul(yon, 3); }

  vurul(yon: THREE.Vector2, guc: number): void {
    this.egimHiz.addScaledVector(yon, [0, 2.5, 4, 5.5][guc]);
    this.parlama = 1;
  }

  guncelle(dt: number): void {
    // Yaylı sallanma: vurulunca itilir, yerine döner.
    const ivme = this.egim.clone().multiplyScalar(-120).addScaledVector(this.egimHiz, -7);
    this.egimHiz.addScaledVector(ivme, dt);
    this.egim.addScaledVector(this.egimHiz, dt);
    this.grup.rotation.set(this.egim.y * 0.35 + this.ekEgim, 0, -this.egim.x * 0.35);
    this.parlama = Math.max(0, this.parlama - dt / 0.15);
    this.govdeMat.emissiveIntensity = this.parlama * 0.8;
  }
}

export class Savas {
  donma = 0;
  private travma = 0;
  private saldiri: Saldiri | null = null;
  private zincir = 0;
  private sonBitis = -Infinity; // sn
  private tampon: { tur: Tur; an: number } | null = null;
  private basmaAni: number | null = null;
  private sarj = false;

  /** Her kare sallanması güncellenen kuklalar. */
  kuklalar: Kukla[];
  /** Kart 17: deneme kuklaları yalnız deneme alanında; başka bölümde gizlenir, hedef ve engel olmaz. */
  kuklalariKaldir(): void {
    for (const k of this.kuklalar) { k.grup.visible = false; k.carp.r = 0; k.tasi(-9999, -9999); }
    this.hedefler = this.hedefler.filter((h) => !(this.kuklalar as Hedef[]).includes(h));
  }
  /** Hedef alınabilen her şey (kuklalar + düşmanlar). */
  hedefler: Hedef[];
  /** Seçili hedef (görünür işaretli). */
  hedef: Hedef | null = null;
  private dokunarakSecildi = false;
  private isaret: THREE.Mesh;
  private isin = new THREE.Raycaster();
  private isabet = 0;
  private sonVurus = '—';

  private iz: THREE.Mesh;
  private izMalzeme: THREE.MeshBasicMaterial;
  private izGrup = new THREE.Group();
  private izSure = 0;
  private sarjHalka: THREE.Mesh;
  /** 7.7a (Karar #58): Kut göstergesi 0..100. Vuruş +6, savuşturma +20, darbe +4; kendiliğinden boşalmaz. */
  kut = 0;
  private oncekiKut = 0; // Kart 09: Kut harcanışını yakalar
  readonly kutEn = 100;
  kutEkle(n: number): void { this.kut = Math.min(this.kutEn, this.kut + n); }

  constructor(sahne: THREE.Scene, carpismalar: Carpisma[], private kamera: THREE.Camera) {
    // Deneme kuklaları: başlangıçtan ileride, biri tam önde, ikisi yanlarda.
    this.kuklalar = [
      new Kukla('kukla 1', 0, 7, sahne, carpismalar),
      new Kukla('kukla 2', -3.5, 10, sahne, carpismalar),
      new Kukla('kukla 3', 3.5, 10.5, sahne, carpismalar),
    ];
    this.hedefler = [...this.kuklalar];

    // Hedef işareti: başın üstünde aşağı bakan beyaz üçgen; her şeyin önünde görünür.
    this.isaret = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.26, 3),
      new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.95 }),
    );
    this.isaret.rotation.x = Math.PI; // ucu aşağı
    this.isaret.renderOrder = 10;
    this.isaret.visible = false;
    sahne.add(this.isaret);

    // Savuruş izi: oyuncunun önünde yay.
    this.izMalzeme = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const genislik = 2.3;
    this.iz = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.25, 24, 1, -Math.PI / 2 - genislik / 2, genislik), this.izMalzeme);
    this.iz.visible = false;
    this.izGrup.add(this.iz);
    sahne.add(this.izGrup);

    // Ağır vuruş hazır işareti: ayak altında altın halka.
    this.sarjHalka = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.55, 40),
      new THREE.MeshBasicMaterial({ color: 0xf2c85b, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.sarjHalka.rotation.x = -Math.PI / 2;
    this.sarjHalka.visible = false;
    sahne.add(this.sarjHalka);
  }

  get saldiriyor(): boolean { return this.saldiri !== null; }
  /** 8.3: model hareketi için saldırının anlık durumu. */
  get saldiriDurumu(): { tur: Tur; adim: number; bitir: boolean; t: number; vurus: number; sure: number } | null {
    const s = this.saldiri;
    return s ? { tur: s.tur, adim: s.adim, bitir: s.bitir, t: s.t, vurus: s.z.vurus, sure: s.z.sure } : null;
  }
  get sarjda(): boolean { return this.sarj; }

  /** Başka adımların etkisi (7.3: savuşturma, darbe): donma ve sarsıntı. */
  etki(donma: number, travma: number): void {
    this.donma = Math.max(this.donma, donma);
    this.travma = Math.min(1, this.travma + travma);
  }

  /** Kaçınma saldırıyı keser. */
  iptal(): void {
    if (!this.saldiri) return;
    this.saldiri = null;
    this.sonBitis = oyunSaati() / 1000;
  }

  durumSatiri(konum: THREE.Vector3): string {
    const h = this.hedef
      ? `${this.hedef.ad} (${this.yatayUzaklik(konum, this.hedef).toFixed(1)} m${this.dokunarakSecildi ? ', dokunarak' : ''})`
      : 'yok';
    return `Vuruş: ${this.isabet} isabet · son: ${this.sonVurus} · hedef: ${h} · ses ${sesDurumu()}`;
  }

  private yatayUzaklik(konum: THREE.Vector3, k: Hedef): number {
    return Math.hypot(k.konum.x - konum.x, k.konum.z - konum.z);
  }

  /** Hedefin oyuncuya göre yönü (radyan); yoksa null. Kamera yönelmesi için. */
  hedefYonu(konum: THREE.Vector3, enCok = Infinity): number | null {
    if (!this.hedef || this.yatayUzaklik(konum, this.hedef) > enCok) return null;
    return Math.atan2(this.hedef.konum.x - konum.x, this.hedef.konum.z - konum.z);
  }

  guncelle(
    dt: number,
    basma: number | null,
    birakma: number | null,
    basili: number | null,
    dokunuslar: { x: number; y: number }[],
    konum: THREE.Vector3,
    yon: number,
    istekYon: THREE.Vector3 | null,
    gecikme: number[],
  ): SavasCikti {
    const simdi = oyunSaati();
    // Kart 09: Kut (Kırk Çilten) harcandıysa (dolu → boş) yakındaki düşmanların morali düşer.
    if (this.oncekiKut >= this.kutEn && this.kut < this.kutEn * 0.5) korkuBildir(konum, MORAL.kut, MORAL.kutMesafe);
    this.oncekiKut = this.kut;
    this.travma = Math.max(0, this.travma - TRAVMA_AZALMA * dt);
    for (const k of this.kuklalar) k.guncelle(dt);
    this.izGuncelle(dt, konum);

    for (const d of dokunuslar) this.dokunarakSec(d);
    // Ölen (ya da kaçan) hedef hemen bırakılır, dokunarak seçilmiş olsa bile; sıradaki canlı düşman seçilir.
    if (this.hedef && (!this.hedef.canli || this.hedef.gorunmez)) { this.hedef = null; this.dokunarakSecildi = false; }
    if (!this.saldiri || !this.hedef) this.hedefSec(konum, yon, istekYon);
    // Zincirin ortasında hedef öldüyse bu vuruş cesede atılmaz: olduğu yöne biter.
    if (this.saldiri?.hedef && !this.saldiri.hedef.canli) { this.saldiri.hedef = null; this.saldiri.serbestYon = yon; }
    this.isaretGuncelle(simdi);

    // Girdi: dokun = hafif; basılı tut (eşik) ve bırak = ağır.
    if (basma !== null) this.basmaAni = basma;
    this.sarj = basili !== null && simdi - basili >= ayar.agirEsik * 1000;
    if (birakma !== null && this.basmaAni !== null) {
      const tur: Tur = birakma - this.basmaAni >= ayar.agirEsik * 1000 ? 'agir' : 'hafif';
      this.tampon = { tur, an: birakma };
      this.basmaAni = null;
    }
    this.sarjHalka.visible = this.sarj;
    if (this.sarj) {
      this.sarjHalka.position.set(konum.x, 0.04, konum.z);
      this.sarjHalka.scale.setScalar(1 + 0.15 * Math.sin(simdi / 60));
    }

    if (this.donma > 0) {
      this.donma -= dt;
      return { dondu: true, saldiriyor: true, hareketCarpan: 0, ileriHiz: 0, yonHedef: null };
    }

    // Sıradaki vuruş: boştayken hemen, saldırı sırasında iptal anından sonra (tampon süresi içindeyse).
    const s0 = this.saldiri;
    if (this.tampon && (!s0 || s0.t >= s0.z.iptal)) {
      const bekledi = (simdi - this.tampon.an) / 1000;
      if (!s0 || bekledi <= ayar.tampon) {
        const hemen = !s0;
        this.baslat(this.tampon.tur, konum, istekYon);
        if (hemen) gecikme.push(this.tampon.an);
      }
      this.tampon = null;
    } else if (this.tampon && s0 && (simdi - this.tampon.an) / 1000 > ayar.tampon) {
      this.tampon = null; // eskidi
    }

    const s = this.saldiri;
    if (!s) return { dondu: false, saldiriyor: false, hareketCarpan: 1, ileriHiz: 0, yonHedef: null };

    // Hedefe dönük kal; çarpma anına kadar ileri atıl.
    const yonHedef = s.hedef ? Math.atan2(s.hedef.konum.x - konum.x, s.hedef.konum.z - konum.z) : s.serbestYon;
    let ileriHiz = 0;
    if (s.t < s.z.vurus) {
      if (s.hedef) {
        const kalan = this.yatayUzaklik(konum, s.hedef) - VURUS_MESAFE;
        ileriHiz = Math.max(0, Math.min(ATILMA_HIZ, kalan / Math.max(dt, 0.001)));
      } else ileriHiz = s.z.adim / s.z.vurus;
    }

    s.t += dt;
    if (!s.vurdu && s.t >= s.z.vurus) {
      s.vurdu = true;
      this.izGoster(s);
      // Kart 15: ağır vuruşta aybalta yere iner (isabete bakmaz): 1,2 m önde toz.
      if (s.tur === 'agir') { const y = yonHedef ?? yon; efekt.cikar('agirToz', { x: konum.x + Math.sin(y) * 1.2, y: 0, z: konum.z + Math.cos(y) * 1.2 }, y); }
      this.isabetDene(s, konum, yonHedef ?? yon);
    }
    if (s.t >= s.z.sure) {
      this.saldiri = null;
      this.sonBitis = simdi / 1000;
    }
    return { dondu: false, saldiriyor: true, hareketCarpan: 0.15, ileriHiz, yonHedef };
  }

  /** Gidilen yöndeki en yakın hedef; dururken mevcut hedef korunur. Titreşmesin diye küçük bir eşik var. */
  private hedefSec(konum: THREE.Vector3, yon: number, istekYon: THREE.Vector3 | null): void {
    if (this.hedef && this.dokunarakSecildi) {
      if (this.yatayUzaklik(konum, this.hedef) <= DOKUNMA_MENZIL) return;
      this.dokunarakSecildi = false;
    }
    const bakis = istekYon ? Math.atan2(istekYon.x, istekYon.z) : yon;
    if (this.hedef && !this.hedef.canli) this.hedef = null;
    const puan = (k: Hedef): number | null => {
      if (!k.canli || k.gorunmez) return null;
      const d = this.yatayUzaklik(konum, k);
      if (d > HEDEF_MENZIL) return null;
      const a = Math.abs(aciFark(Math.atan2(k.konum.x - konum.x, k.konum.z - konum.z), bakis));
      if (a > HEDEF_ACI && d > 2) return null; // çok yakındaki her yönden seçilebilir
      return d + a * 2.5;
    };
    const mevcut = this.hedef ? puan(this.hedef) : null;
    if (!istekYon && mevcut !== null) return; // dururken hedef değişmez
    let enIyi: Hedef | null = null;
    let enIyiPuan = Infinity;
    for (const k of this.hedefler) {
      const p = puan(k);
      if (p !== null && p < enIyiPuan) { enIyi = k; enIyiPuan = p; }
    }
    if (mevcut !== null && enIyi !== this.hedef && enIyiPuan > mevcut - 1) return; // az farkla değişme
    this.hedef = enIyi;
  }

  private dokunarakSec(d: { x: number; y: number }): void {
    const n = new THREE.Vector2((d.x / window.innerWidth) * 2 - 1, -(d.y / window.innerHeight) * 2 + 1);
    this.isin.setFromCamera(n, this.kamera);
    const canlilar = this.hedefler.filter((h) => h.canli && !h.gorunmez);
    const vur = this.isin.intersectObjects(canlilar.map((k) => k.tutamak), false)[0];
    if (!vur) return;
    const k = canlilar.find((x) => x.tutamak === vur.object) ?? null;
    if (k) { this.hedef = k; this.dokunarakSecildi = true; }
  }

  private isaretGuncelle(simdi: number): void {
    this.isaret.visible = this.hedef !== null;
    if (!this.hedef) return;
    // Bitirilebilir hedefte işaret altın ve büyük (4.1: "işaret çıkınca dokun").
    const bitir = this.hedef.bitirilebilir;
    (this.isaret.material as THREE.MeshBasicMaterial).color.set(bitir ? 0xf2c85b : 0xffffff);
    this.isaret.scale.setScalar(bitir ? 1.7 : 1);
    const p = this.hedef.konum;
    this.isaret.position.set(p.x, 2.35 + Math.sin(simdi / 250) * 0.06, p.z);
    this.isaret.rotation.y = simdi / 600;
  }

  private baslat(tur: Tur, konum: THREE.Vector3, istekYon: THREE.Vector3 | null): void {
    const sn = oyunSaati() / 1000;
    const zincirde = this.saldiri !== null || sn - this.sonBitis <= ZINCIR_ARA;
    const onceki = zincirde ? this.zincir : 0;
    let s: Saldiri;
    if (tur === 'hafif' && this.hedef?.bitirilebilir && this.yatayUzaklik(konum, this.hedef) <= ATILMA_MENZIL) {
      // Bitirici: sendeleyen hedefe dokununca (4.1).
      this.zincir = 0;
      s = { tur: 'agir', adim: 3, son: true, z: { ...AGIR }, t: 0, vurdu: false, hedef: null, atilma: 0, serbestYon: null, bitir: true };
    } else if (tur === 'hafif') {
      const adim = onceki >= 3 ? 1 : onceki + 1;
      this.zincir = adim;
      s = { tur, adim, son: adim === 3, z: { ...HAFIF[adim - 1] }, t: 0, vurdu: false, hedef: null, atilma: 0, serbestYon: null, bitir: false };
    } else {
      const son = onceki === 2; // hafif-hafif-ağır
      this.zincir = 0;
      s = { tur, adim: son ? 3 : 1, son, z: { ...AGIR }, t: 0, vurdu: false, hedef: null, atilma: 0, serbestYon: null, bitir: false };
    }
    // Seçili hedef atılma menzilindeyse ona yönel ve atıl; uzaksa vuruş öne yapılır.
    if (this.hedef && this.yatayUzaklik(konum, this.hedef) <= ATILMA_MENZIL) {
      s.hedef = this.hedef;
      const yol = Math.max(0, this.yatayUzaklik(konum, this.hedef) - VURUS_MESAFE);
      // Uzun atılmada çarpma anı biraz gecikir (yol / hız).
      const ek = Math.max(0, yol / ATILMA_HIZ - s.z.vurus);
      s.z.vurus += ek;
      s.z.iptal += ek;
      s.z.sure += ek;
      s.atilma = yol;
    }
    else if (istekYon) s.serbestYon = Math.atan2(istekYon.x, istekYon.z); // hedef yoksa joystick yönüne vur
    this.saldiri = s;
    savurusSesi(tur === 'agir' ? 2 : 1);
  }

  private isabetDene(s: Saldiri, konum: THREE.Vector3, yon: number): void {
    if (s.bitir && s.hedef && s.hedef.canli && s.hedef.bitirilebilir) {
      const h = s.hedef;
      h.bitir(new THREE.Vector2(h.konum.x - konum.x, h.konum.z - konum.z).normalize());
      korkuBildir(h.konum, MORAL.bitirici, MORAL.bitiriciMesafe, h); // Kart 09: yakındakilerin morali düşer
      this.isabet++;
      this.sonVurus = 'bitirici';
      this.donma = 0.22;
      this.travma = Math.min(1, this.travma + 0.8);
      vurusSesi(3);
      return;
    }
    const ad = s.tur === 'agir' ? (s.son ? 'hafif-hafif-ağır' : 'ağır') : `hafif ${s.adim}`;
    let vurdu = false;
    let kalkana = 0;
    const guc = s.tur === 'agir' ? (s.son ? 3 : 2) : s.son ? 2 : 1;
    const anahtar = s.tur === 'agir' ? (s.son ? 'hha' : 'agir') : s.son ? 'hafifSon' : 'hafif';
    const hasar = ayar.hasarHafif * HASAR_CARPAN[anahtar] * zorluk.hasarVer(); // 7.8
    for (const k of this.hedefler) {
      if (!k.canli) continue;
      const dx = k.konum.x - konum.x;
      const dz = k.konum.z - konum.z;
      if (Math.hypot(dx, dz) > s.z.menzil || Math.abs(aciFark(Math.atan2(dx, dz), yon)) > VURUS_ACISI) continue;
      if (k.vurul(new THREE.Vector2(dx, dz).normalize(), guc, hasar, DENGE_HASAR[anahtar], s.tur === 'agir') === 'kalkan') kalkana++;
      else vurdu = true;
    }
    if (!vurdu && kalkana) {
      // 7.5c: yalnız kalkana geldi: tok ses, kısa donma, sarsıntı az.
      this.sonVurus = `${ad} (kalkana)`;
      this.donma = ayar.donmaHafif;
      this.travma = Math.min(1, this.travma + 0.2);
      kalkanSesi();
      return;
    }
    if (!vurdu) { this.sonVurus = `${ad} (boşa)`; return; }
    this.isabet++;
    this.kutEkle(6);
    this.sonVurus = ad;
    this.donma = s.son ? ayar.donmaSon : s.tur === 'agir' ? ayar.donmaAgir : ayar.donmaHafif;
    this.travma = Math.min(1, this.travma + [0, 0.3, 0.5, 0.65][guc]);
    vurusSesi(guc);
  }

  private izGoster(s: Saldiri): void {
    this.izSure = 0.15;
    this.iz.visible = true;
    this.izMalzeme.color.set(s.tur === 'agir' ? 0xf2c85b : 0xffffff);
    // Her zincir adımı farklı eğimde savrulur.
    const egim = s.tur === 'agir' ? 0 : [0, 0, 0.3, -0.8][s.adim]; // 1 yatay, 2 hafif yukarı, 3 çapraz iniş
    this.iz.rotation.set(-Math.PI / 2, egim, 0);
    this.iz.scale.setScalar(s.tur === 'agir' ? 1.3 : 1);
  }

  private izGuncelle(dt: number, konum: THREE.Vector3): void {
    if (this.izSure <= 0) { this.iz.visible = false; return; }
    if (this.donma <= 0) this.izSure -= dt;
    this.izMalzeme.opacity = Math.max(0, this.izSure / 0.15) * 0.85;
    this.izGrup.position.set(konum.x, 1.05, konum.z);
  }

  /** İzin yönü; Oyuncu her kare verir. */
  izYonu(yon: number): void {
    this.izGrup.rotation.y = yon;
  }

  /** Kamera bakışından sonra çağrılır: travmanın karesi kadar sallar (0–100 sürgüsü ile). */
  sarsintiUygula(kamera: THREE.Camera): void {
    const g = this.travma * this.travma * (ayar.sarsinti / 100);
    if (g <= 0.0001) return;
    const t = oyunSaati() / 1000;
    // Yumuşak gürültü: farklı frekanslı sinüslerin toplamı.
    const n = (a: number, b: number) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.3) * 0.4;
    kamera.rotateZ(SARSINTI.aci * g * n(37, 53));
    kamera.translateX(SARSINTI.kayma * g * n(41, 61));
    kamera.translateY(SARSINTI.kayma * g * n(47, 29));
  }
}
