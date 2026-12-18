import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import type { Carpisma } from './sahne';
import { carpismaCoz, statikEngeller } from './carpisma';
import { algiUzak, yolYonuHam, zeminVar } from './bolumler/zemin';

/** Kart 05: sabit engellere çarpma yarıçapı (canlıyken carp.r ile aynı). */
const YARICAP_CARPISMA = 0.3;
import { ayar } from './ayarlar';
import type { Hedef, Savas } from './savas';
import type { Yagmaci } from './dusman';
import { boruSesi, supheSesi } from './ses';
import { GozcuModel } from './gozcuModel';
import { uyariOklari } from './uyariOklari';
import { SupheIsareti, supheAdim, SUPHE_ESIK, type OyuncuIzi } from './supheOrtak';
export type { OyuncuIzi } from './supheOrtak';

// Adım 7.5b (Karar #50): gözcü ve gizlenme (3.3: Bölüm 3; destanda kapı bekçileri ✅ K L.63436).
// 4.3: şüphe 4 aşamalı (sakin → şüpheli ? → arıyor → alarm !), hızlı dolar, yavaş boşalır; son görülen yerde
// arar; alarm yalnız yakındakilere yayılır (boru); arkadan sessiz bitirici.
// Yerde görüş konisi yok (A seçeneği): yalnız baş üstünde dolan işaret, ekran dışındaysa kenarda "?" oku.
// Zorluk görüş alanını daraltarak değil, şüphenin dolma hızıyla ayarlanır (sürgü).

const GORUS_ACI = (50 * Math.PI) / 180; // yarım açı: toplam 100°
const YAKIN = 4; // m: bu kadar yakında şüphe en hızlı dolar
const DOLMA = { yakin: 2.2, uzak: 0.45 }; // saniyede, açıkta yürürken
const BOSALMA = 0.12; // saniyede (yavaş boşalır)
const DUYMA = 5; // m: koşan oyuncu görülmese de duyulur
const DUYMA_HIZ = 0.6;
const SUPHELI = SUPHE_ESIK.supheli;
const ARIYOR = SUPHE_ESIK.ariyor;
const DEVRIYE_HIZ = 0.7; // Kart 12: yürüme klibi (0,3 m/sn) en çok 3×; savaş tasarımcısı onayı
const ARAMA_HIZ = 1.5; // Kart 12: savaş tasarımcısının alt sınırı; tarayarak yürüme klibiyle (0,66 m/sn) 2,3×
const DURAK = 1.2; // sn: devriye ucunda etrafa bakar (Kart 13: savaş tasarımcısı, 1,6 → 1,2; yarım bakış salınımı)
const ARAMA_SURE = 3.5; // sn: son görülen yerde bakınır
const BORU_HAZIRLIK = 1.5; // sn: bu sırada vurulursa boru kesilir
const TEKRAR_BORU = 4; // sn
const ARKA_ACI = (100 * Math.PI) / 180; // oyuncu gözcünün bakışından bu açıdan fazla dışarıda = arkasında
const BITIRME_MESAFE = 1.9;
const CAN = 40;
const OLUM_KAYBOL = 3;

type Durum = 'devriye' | 'supheli' | 'ariyor' | 'alarm' | 'tetik' | 'sarsildi' | 'olu';

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}


export class Gozcu implements Hedef {
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private kol = new THREE.Group(); // boru tutan kol
  private govdeMat: THREE.MeshStandardMaterial;
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = CAN;
  /** 0..1 şüphe göstergesi. */
  suphe = 0;
  private durum: Durum = 'devriye';
  private t = 0;
  private bakis = 0;
  private hedefUc = 1; // devriyede gidilen uç (0: a, 1: b)
  private durakta = 0;
  private sonGorulen = new THREE.Vector3();
  private gordu = false;
  private boruCaldi = false;
  private parlama = 0;
  private itme = new THREE.Vector3();
  private dusus = 0;
  private oyuncuArkada = false;
  private oyuncuUzak = Infinity;
  private model: GozcuModel;
  private bitirildi = false;
  private oncekiKonum = new THREE.Vector3();
  /** Kart 18 (Kart 17 engelleyici notu): bölümde yol izleme yönü; 0,5 sn tutulur (kıvrımda titremesin). */
  private yolYon: { x: number; z: number } | null = null;
  private yolSure = 0;
  private aramaEnYakin = Infinity;
  private aramaTakili = 0;

  /** Kart 14: ortak "?" / "!" işareti (supheOrtak.ts). */
  readonly isaret: SupheIsareti;

  constructor(
    readonly ad: string,
    private a: { x: number; z: number },
    private b: { x: number; z: number },
    sahne: THREE.Scene,
    private carpismalar: Carpisma[],
    savas: Savas,
    private yagmacilar: Yagmaci[],
    private gozculer: Gozcu[],
  ) {
    // Yer tutucu: uzun boylu, koyu mavimsi kaftan, kürk börk, belinde boru. Yağmacıdan rengiyle ayrılır (3.3).
    const kaftan = new THREE.MeshStandardMaterial({ color: 0x3b4656, roughness: 0.9 });
    this.govdeMat = new THREE.MeshStandardMaterial({ color: 0x55657a, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0 });
    const ten = new THREE.MeshStandardMaterial({ color: 0xb08868, roughness: 0.8 });
    const kurk = new THREE.MeshStandardMaterial({ color: 0x6b5a48, roughness: 1 });
    const boru = new THREE.MeshStandardMaterial({ color: 0xc9a25a, roughness: 0.5, metalness: 0.4 });
    const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, eb: THREE.Object3D = this.ic) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      eb.add(m);
      return m;
    };
    parca(new THREE.BoxGeometry(0.15, 0.85, 0.17), kaftan, -0.1, 0.42, 0);
    parca(new THREE.BoxGeometry(0.15, 0.85, 0.17), kaftan, 0.1, 0.42, 0);
    parca(new THREE.BoxGeometry(0.46, 0.7, 0.28), this.govdeMat, 0, 1.2, 0);
    parca(new THREE.BoxGeometry(0.12, 0.6, 0.13), this.govdeMat, 0.3, 1.2, 0);
    parca(new THREE.SphereGeometry(0.14, 12, 10), ten, 0, 1.68, 0);
    parca(new THREE.CylinderGeometry(0.17, 0.19, 0.2, 12), kurk, 0, 1.84, 0);
    // Boru tutan sol kol: alarmda ağzına kaldırır.
    parca(new THREE.BoxGeometry(0.12, 0.6, 0.13), this.govdeMat, 0, -0.28, 0, this.kol);
    const boruM = parca(new THREE.CylinderGeometry(0.03, 0.09, 0.55, 10), boru, 0, -0.6, 0.12, this.kol);
    boruM.rotation.x = Math.PI / 2;
    this.kol.position.set(-0.3, 1.5, 0);
    this.ic.add(this.kol);
    this.grup.add(this.ic);
    // 8.4: gözcünün Meshy modeli (yer tutucu yüklenene kadar görünür).
    this.model = new GozcuModel(this.ic, [...this.ic.children]);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 1.0;
    this.grup.add(this.tutamak);

    // Şüphe işareti: dolan halka + "?" / "!" (tuvale çizilir, kameraya dönük).
    this.isaret = new SupheIsareti(sahne, 0.62, 2.75);
    sahne.add(this.grup);

    this.carp = { tur: 'daire', x: a.x, z: a.z, r: 0.3 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    gozculer.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'olu'; }
  /** Arkadan, fark edilmeden yaklaşılmışsa sessiz bitirilir (4.3). */
  get bitirilebilir(): boolean {
    return this.canli && this.suphe < 1 && this.durum !== 'alarm' && this.durum !== 'tetik'
      && this.oyuncuArkada && this.oyuncuUzak <= BITIRME_MESAFE;
  }

  sifirla(): void {
    this.can = CAN;
    this.suphe = 0;
    this.bitirildi = false;
    this.durum = 'devriye';
    this.t = 0;
    this.dusus = 0;
    this.boruCaldi = false;
    this.hedefUc = 1;
    this.durakta = 0;
    this.grup.visible = true;
    this.ic.rotation.set(0, 0, 0);
    this.ic.position.set(0, 0, 0);
    this.kol.rotation.x = 0;
    this.tasi(this.a.x, this.a.z);
    this.bakis = Math.atan2(this.b.x - this.a.x, this.b.z - this.a.z);
    this.carp.r = 0.3;
    this.itme.set(0, 0, 0);
  }

  durumSatiri(): string {
    return `${this.ad}: can ${Math.round(this.can)}/${CAN} · şüphe ${Math.round(this.suphe * 100)}% · ${this.durum}${this.gordu && this.canli ? ' · görüyor' : ''}${this.boruCaldi ? ' · boru çaldı' : ''}`;
  }

  /** Kart 18: boru çaldı mı (bölüm tüfekçiyi uyandırır). */
  get boruCaldiMi(): boolean { return this.boruCaldi; }

  /** Kart 18 (#105): oyuncu korunaklı alana (balbal düzlüğü) girince aramayı bırakır, yürüyerek devriyesine döner. */
  nobeteDon(): void {
    if (!this.canli || this.durum === 'devriye' || this.durum === 'sarsildi') return;
    this.suphe = Math.min(this.suphe, SUPHELI * 0.9);
    this.durumaGec('devriye');
  }

  /** Başka bir gözcünün borusu: oyuncunun yerini aramaya gelir. */
  boruDuydu(yer: THREE.Vector3): void {
    if (!this.canli || this.durum === 'alarm' || this.durum === 'tetik') return;
    this.sonGorulen.copy(yer);
    this.suphe = Math.max(this.suphe, ARIYOR);
    this.durumaGec('ariyor');
  }

  private tasi(x: number, z: number): void {
    // Kart 05: duvar ve kayaların içine girmez, sürtünerek kayar.
    const p = this.grup.position;
    p.x = x;
    p.z = z;
    carpismaCoz(p, YARICAP_CARPISMA, statikEngeller);
    this.carp.x = p.x;
    this.carp.z = p.z;
  }

  vurul(yon: THREE.Vector2, guc: number, hasar: number, _denge: number): void {
    if (!this.canli) return;
    this.can -= hasar;
    this.parlama = 1;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(1.5 + guc);
    if (this.can <= 0) { this.ol(); return; }
    // Vurulan gözcü hemen fark eder; boruya hazırlanırken vurulursa boru kesilir.
    this.suphe = 1;
    this.durumaGec('sarsildi');
  }

  bitir(yon: THREE.Vector2): void {
    this.bitirildi = true;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(2); // sessiz: az savrulur
    this.ol();
  }

  private ol(): void {
    this.can = 0;
    this.durumaGec('olu');
    this.carp.r = 0;
  }

  private durumaGec(d: Durum): void {
    if (d === 'supheli' && this.durum === 'devriye') supheSesi();
    if (d === 'ariyor') { this.aramaEnYakin = Infinity; this.aramaTakili = 0; }
    this.durum = d;
    this.t = 0;
  }

  /** Gözle görüş: yakınlık, açı ve araya giren duvar/kaya. */
  private gorebilir(p: THREE.Vector3, uzak: number): boolean {
    if (algiUzak(this, this.konum.y, p.y, uzak) > ayar.gozcuMenzil) return false; // Kart 18: bölümde uyku/bölge kapısı ve |Δy|>4 (deneme alanında aynen)
    const yon = Math.atan2(p.x - this.konum.x, p.z - this.konum.z);
    if (uzak > 1.2 && Math.abs(aciFark(yon, this.bakis)) > GORUS_ACI) return false;
    return !this.arada(this.konum.x, this.konum.z, p.x, p.z);
  }

  private arada(x1: number, z1: number, x2: number, z2: number): boolean {
    return gorusKesilir(this.carpismalar, x1, z1, x2, z2);
  }

  guncelle(dt: number, o: OyuncuIzi): void {
    const k = this.konum;
    const p = o.konum;
    const dx = p.x - k.x;
    const dz = p.z - k.z;
    const uzak = Math.hypot(dx, dz) || 1e-4;
    const oyuncuYon = Math.atan2(dx, dz);
    this.t += dt;
    this.oyuncuUzak = uzak;
    this.oyuncuArkada = Math.abs(aciFark(oyuncuYon, this.bakis)) > ARKA_ACI;

    if (this.itme.lengthSq() > 0.0001) {
      this.tasi(k.x + this.itme.x * dt, k.z + this.itme.z * dt);
      this.itme.multiplyScalar(Math.max(0, 1 - 8 * dt));
    }
    const yuz = (hedef: number, hiz: number) => { this.bakis += aciFark(hedef, this.bakis) * Math.min(1, hiz * dt); };
    const yuru = (hx: number, hz: number, hiz: number): number => {
      const ex = hx - k.x;
      const ez = hz - k.z;
      const e = Math.hypot(ex, ez);
      if (e > 0.05) {
        const adim = Math.min(e, hiz * dt);
        let ux = ex / e, uz = ez / e;
        if (zeminVar()) {
          // Kart 18: doğrudan gidiş yürünebilir alandan çıkıyorsa yol düğümlerini izler; yoldan, yamaçtan düşmez.
          this.yolSure -= dt;
          if (this.yolYon && this.yolYon.x * ux + this.yolYon.z * uz < 0) this.yolSure = 0;
          if (this.yolSure <= 0) { this.yolYon = yolYonuHam(k.x, k.z, ux, uz, Math.min(e, 25)); this.yolSure = 0.5; }
          if (this.yolYon) { ux = this.yolYon.x; uz = this.yolYon.z; }
        }
        this.tasi(k.x + ux * adim, k.z + uz * adim);
        yuz(Math.atan2(ux, uz), 6);
        this.ic.position.y = Math.abs(Math.sin(oyunSaati() / 1000 * 8)) * 0.03;
      } else this.ic.position.y = 0;
      return e;
    };

    // Algı: görürse şüphe hızla dolar; koşarken yakındaysa duyar; yoksa yavaşça boşalır.
    if (this.canli && this.durum !== 'sarsildi') {
      this.gordu = o.can > 0 && this.gorebilir(p, uzak);
      const duydu = o.can > 0 && o.kosuyor && uzak <= DUYMA;
      if (this.gordu || duydu) this.sonGorulen.copy(p);
      this.suphe = supheAdim(this.suphe, dt, { yakin: YAKIN, menzil: ayar.gozcuMenzil, dolma: DOLMA, duymaHiz: DUYMA_HIZ, bosalma: BOSALMA }, {
        gordu: this.gordu, duydu, uzak, gorunurluk: o.gorunurluk, bosalt: this.durum !== 'alarm' && this.durum !== 'tetik', hizCarpan: ayar.supheHiz,
      });
    }

    switch (this.durum) {
      case 'devriye': {
        this.kolHedef(0, dt);
        const u = this.hedefUc ? this.b : this.a;
        if (this.durakta > 0) {
          // Uçta etrafa bakınır.
          this.durakta -= dt;
          const ana = Math.atan2(u.x - (this.hedefUc ? this.a : this.b).x, u.z - (this.hedefUc ? this.a : this.b).z);
          yuz(ana + Math.sin(this.t * 1.6) * 1.0, 3);
          if (this.durakta <= 0) this.hedefUc = 1 - this.hedefUc;
        } else if (yuru(u.x, u.z, DEVRIYE_HIZ) <= 0.05) this.durakta = DURAK;
        if (this.suphe >= SUPHELI) this.durumaGec('supheli');
        break;
      }
      case 'supheli':
        // Durur, şüphelendiği yere bakar.
        this.ic.position.y = 0;
        yuz(Math.atan2(this.sonGorulen.x - k.x, this.sonGorulen.z - k.z), 4);
        if (this.suphe >= 1) this.alarmaGec();
        else if (this.suphe >= ARIYOR) this.durumaGec('ariyor');
        else if (this.suphe < SUPHELI * 0.5 && this.t > 2) this.durumaGec('devriye');
        break;
      case 'ariyor': {
        // Son görülen yere gider, orada bakınır.
        if (this.suphe >= 1) { this.alarmaGec(); break; }
        const e = yuru(this.sonGorulen.x, this.sonGorulen.z, ARAMA_HIZ);
        // Kart 18: bölümde son görülen yer yürünebilir alanın dışındaysa (yamaç) yolun kenarında takılır: 1,5 sn yaklaşamazsa
        // bulunduğu yer "varılan yer" sayılır, orada bakınır (sonsuza dek beklemesin). Deneme alanında bu durum olmaz.
        if (zeminVar()) {
          if (e < this.aramaEnYakin - 0.1) { this.aramaEnYakin = e; this.aramaTakili = 0; }
          else if ((this.aramaTakili += dt) > 1.5) { this.sonGorulen.set(k.x, k.y, k.z); this.aramaEnYakin = Infinity; this.aramaTakili = 0; }
        }
        if (e < 0.6) {
          yuz(this.bakis + 1.2 * Math.sign(Math.sin(this.t * 0.9)), 2.5);
          if (!this.gordu && this.t > ARAMA_SURE) {
            this.suphe = Math.min(this.suphe, SUPHELI * 0.9);
            this.durumaGec('devriye');
          }
        } else this.t = 0; // arama süresi yere varınca başlar
        break;
      }
      case 'alarm': {
        // Boruyu ağzına kaldırır; 1,5 sn içinde vurulmazsa öttürür.
        this.ic.position.y = 0;
        yuz(oyuncuYon, 6);
        const pr = Math.min(1, this.t / BORU_HAZIRLIK);
        this.kolHedef(2.6 * pr, dt * 2);
        if (pr >= 1) this.boruOttur();
        break;
      }
      case 'tetik':
        // Boru çaldı ya da kesildi: oyuncuya bakar, mesafesini korur; çalmadıysa yeniden dener.
        this.kolHedef(0.3, dt);
        yuz(oyuncuYon, 6);
        if (uzak < 4) {
          const adim = Math.min(4 - uzak, ARAMA_HIZ * dt);
          this.tasi(k.x - (dx / uzak) * adim, k.z - (dz / uzak) * adim);
        }
        if (!this.boruCaldi && this.t >= TEKRAR_BORU) this.durumaGec('alarm');
        break;
      case 'sarsildi':
        this.kolHedef(0, dt * 2);
        this.ic.rotation.x = -0.25 * Math.sin(Math.min(1, this.t / 0.35) * Math.PI);
        if (this.t >= 0.35) { this.ic.rotation.x = 0; this.durumaGec('tetik'); }
        break;
      case 'olu':
        this.dusus = Math.min(1, this.dusus + dt / 0.4);
        this.ic.rotation.x = -Math.PI / 2 * this.dusus;
        this.ic.position.y = 0.15 * this.dusus;
        if (this.t >= OLUM_KAYBOL) this.grup.visible = false;
        break;
    }
    this.ic.rotation.y = this.bakis;
    if (this.model.hazir) {
      this.ic.rotation.x = 0;
      this.ic.position.y = 0;
      const g = this.grup.position;
      const hiz = dt > 0 ? Math.hypot(g.x - this.oncekiKonum.x, g.z - this.oncekiKonum.z) / dt : 0;
      this.model.guncelle(dt, this.durum, this.t, { hiz, boruHazirlik: BORU_HAZIRLIK, bitirildi: this.bitirildi, parlama: this.parlama });
    }
    this.oncekiKonum.copy(this.grup.position);
    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.6;
    this.isaretCiz(dt, uzak);
  }

  private alarmaGec(): void {
    this.suphe = 1;
    this.durumaGec(this.boruCaldi ? 'tetik' : 'alarm');
  }

  private boruOttur(): void {
    this.boruCaldi = true;
    boruSesi();
    // 4.3: alarm yalnız yakındakilere yayılır.
    for (const y of this.yagmacilar) if (y.canli && y.konum.distanceTo(this.konum) <= ayar.boruMenzil) y.uyandir();
    for (const g of this.gozculer) if (g !== this && g.konum.distanceTo(this.konum) <= ayar.boruMenzil) g.boruDuydu(this.sonGorulen);
    this.durumaGec('tetik');
  }

  private kolHedef(h: number, dt: number): void {
    this.kol.rotation.x += (h - this.kol.rotation.x) * Math.min(1, 8 * dt);
  }

  private isaretCiz(dt: number, uzak: number): void {
    const alarm = this.durum === 'alarm' || this.durum === 'tetik';
    const p = this.konum;
    this.isaret.guncelle(dt, p, this.suphe, alarm, uzak, !this.canli);
    if (!this.canli || !(this.suphe > 0.02 || alarm)) return;
    // Ekran dışındaysa kenarda ok (4.7): şüpheliyken "?", alarmda "!".
    if (alarm) uyariOklari.bildir(p, 'alarm', this.durum === 'alarm' ? Math.min(1, this.t / BORU_HAZIRLIK) : 1);
    else if (this.suphe >= SUPHELI) uyariOklari.bildir(p, 'supheli', this.suphe);
  }
}

/** İki nokta arasında görüşü kesen duvar ya da kaya var mı? (insan/hayvan daireleri kesmez) 7.5b, 7.5d. */
export function gorusKesilir(carpismalar: Carpisma[], x1: number, z1: number, x2: number, z2: number): boolean {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const L2 = dx * dx + dz * dz || 1e-6;
  for (const c of carpismalar) {
    if (c.tur === 'daire') {
      if (c.r < 0.9) continue; // insan/hayvan dairesi görüşü kesmez; kaya ve çadır keser
      const t = Math.max(0, Math.min(1, ((c.x - x1) * dx + (c.z - z1) * dz) / L2));
      if (Math.hypot(x1 + dx * t - c.x, z1 + dz * t - c.z) < c.r * 0.9) return true;
    } else {
      // Kutuyla kesişme (Liang–Barsky).
      let t0 = 0;
      let t1 = 1;
      const kenar = (p: number, q: number): boolean => {
        if (p === 0) return q >= 0;
        const r = q / p;
        if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
        return true;
      };
      if (kenar(-dx, x1 - c.x1) && kenar(dx, c.x2 - x1) && kenar(-dz, z1 - c.z1) && kenar(dz, c.z2 - z1) && t0 <= t1) return true;
    }
  }
  return false;
}
