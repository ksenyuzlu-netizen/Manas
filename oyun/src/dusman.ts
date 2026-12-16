import * as THREE from 'three';
import type { Carpisma } from './sahne';
import { carpismaCoz, statikEngeller } from './carpisma';
import { algiUzak, uyuyor, yolYonu, zeminVar } from './bolumler/zemin';
import { kisilikUret, Moral, MORAL, olumBildir, saldiriBagirisi, TakilmaOlcer, UYARI_ARA, yanasmaYonu, type Kisilik } from './kisilik';

/** Kart 05: sabit engellere çarpma yarıçapı (canlıyken carp.r ile aynı). */
const YARICAP_CARPISMA = 0.3;
import { ayar } from './ayarlar';
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import { cinSesi, savurusSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { YagmaciModel } from './yagmaciModel';
import { algi, ALGI_YAGMACI, ARAMA, SUPHE_ESIK, SupheIsareti, type OyuncuIzi } from './supheOrtak';

// Adım 7.4a (Karar #48): ilk düşman türü, yaya at yağmacısı (3.3: Bölüm 1).
// Adım 7.4b: grup; saldırmak için "saldırı hakkı" gerekir, aynı anda en çok 2 (4.3). Hakkı olmayanlar
// oyuncunun çevresinde ~3,6 m'de dolaşır, sırasını bekler; birbirlerinden uzak dururlar.
// 4.3'teki ortak şema: fark etme → yaklaşma → uyarı → saldırı → toparlanma → zayıf nokta.
// Yağmacı: hemen saldırır, uyarıda kılıcını kaldırır, hızlı tek vuruş, az dengeli (4.3).
// Görünüş yer tutucu bloklar; gerçek model Aşama 8'de. Halk adı ve etnik iz yok (Karar #11).

// Kart 14: fark etme uzaklığı supheOrtak.ts ALGI_YAGMACI (açıkta 10 m, otta eğik 6 m).
const UNLEM_SURE = 0.6; // sn: fark edince başında "!"
const KOSMA = 3.2; // m/sn
const SALDIRI_MESAFE = 1.9; // m: bu uzaklıkta durup saldırıya hazırlanır
const SALDIRI_MENZIL = 2.5;
const BEKLE = [0.4, 1.0]; // sn: saldırılar arası (7.4b'de sıra sistemine bağlanacak)
const UYARI_CARPAN = 0.85; // yağmacı uyarısı ortak uyarı süresinden biraz kısa: "hızlı tek vuruş"
const SAVURMA = 0.14;
const TOPARLAN = 0.9; // 4.3: oyuncunun vurma fırsatı
const SARSILMA = 0.35; // vurulunca kısa sarsılma (hafif vuruşla kesilebilir, 4.2)
const SENDELE = 2.5; // 4.2: 2–3 sn
const DENGE_DOLMA = { bekle: 3, hiz: 12 }; // 3 sn vurulmazsa saniyede 12 dolar
const SAVUSTURMA_DENGE = 25; // 4.2: savuşturma dengeyi büyük ölçüde düşürür
const CUBUK_GORUNUR = 3; // sn: vurulduktan sonra çubuk görünür kalır
const OLUM_KAYBOL = 3;

const BEKLEME_MESAFE = 3.6; // m: sırası gelmeyenlerin çember yarıçapı
const DOLAS_HIZ = 2.6; // m/sn (Kart 12: koşarak-dolaş klibi en az 0,5× = 2,65 m/sn; savaş tasarımcısı onayı)
const DOLAS_KAYMA = 0.35; // rad/sn: çember üzerinde yavaşça kayar
const SIRA_BEKLE = [0.8, 1.8]; // sn: saldırdıktan sonra tekrar sıra istemeden önce
const ARA_MESAFE = 1.2; // m: yağmacılar birbirine bundan fazla yaklaşmaz
const ALARM = 8; // m: biri fark edince bu yakınlıktakiler de fark eder

/** 4.3: aynı anda en çok 2 düşman saldırır. Saldırmak isteyen hak alır, bitince geri verir. */
/** Uzakçı (okçu, tüfekçi) bu kadar bekleyince sıranın önüne geçer: yakın dövüşçüler yeni hak alamaz (savaş tasarımcısı). */
const UZAK_BEKLE_MAX = 3;
export class SaldiriHakki {
  readonly sahipler = new Set<{ ad: string }>(); // yağmacı, kurt… (7.5'ten beri ortak)
  /** Uzakçılar ortak havuzdan alır ama aynı anda en çok 1'i saldırır; sırada bekleyenin bekleme başlangıcı (sn). */
  private uzakSahip: { ad: string } | null = null;
  private bekleyen = new Map<{ ad: string }, number>();
  /** Kart 07: son uyarının başladığı an (sn) ve uyarı günlüğü (deneme okur; son 40). */
  private sonUyari = -Infinity;
  readonly gunluk: { ad: string; t: number }[] = [];
  constructor(public enCok = 2) {} // 7.8: zorlukla değişir
  /**
   * Kart 07: uyarıya başlamak için izin. Başka bir düşmanın uyarısı UYARI_ARA'dan (0,35 sn) yeni başladıysa bekletir;
   * böylece iki saldırı hiç aynı anda başlamaz (Kart 04 G1). Kural tek yerde: düşman kendi karar vermez.
   */
  uyariIzin(y: { ad: string }): boolean {
    const simdi = performance.now() / 1000;
    if (simdi - this.sonUyari < UYARI_ARA) return false;
    this.sonUyari = simdi;
    this.gunluk.push({ ad: y.ad, t: simdi });
    if (this.gunluk.length > 40) this.gunluk.shift();
    return true;
  }
  /** Uzun bekleyen uzakçı var mı (yakın dövüşçü yeni hak alamaz). */
  private oncelikli(simdi: number): { ad: string } | null {
    let en: { ad: string } | null = null, enT = Infinity;
    for (const [y, t] of this.bekleyen) if (simdi - t >= UZAK_BEKLE_MAX && t < enT) { en = y; enT = t; }
    return en;
  }
  iste(y: { ad: string }, uzakci = false): boolean {
    if (this.sahipler.has(y)) return true;
    const simdi = performance.now() / 1000;
    if (uzakci) {
      if (!this.bekleyen.has(y)) this.bekleyen.set(y, simdi);
      const once = this.oncelikli(simdi);
      if (this.uzakSahip || this.sahipler.size >= this.enCok || (once && once !== y)) return false;
      this.bekleyen.delete(y);
      this.uzakSahip = y;
      this.sahipler.add(y);
      return true;
    }
    if (this.sahipler.size >= this.enCok || this.oncelikli(simdi)) return false;
    this.sahipler.add(y);
    return true;
  }
  /** Hak almadan sorar: yer var mı (yakın dövüşçü koşarken hak tutmasın). */
  yerVar(y: { ad: string }): boolean {
    return this.sahipler.has(y) || (this.sahipler.size < this.enCok && !this.oncelikli(performance.now() / 1000));
  }
  birak(y: { ad: string }): void {
    this.sahipler.delete(y);
    if (this.uzakSahip === y) this.uzakSahip = null;
  }
  /** Uzakçı sıradan çıkar (öldü, oyuncu uzaklaştı). */
  siradanCik(y: { ad: string }): void { this.bekleyen.delete(y); }
  satir(): string { return `Saldırı hakkı: ${this.sahipler.size}/${this.enCok}${this.sahipler.size ? ' (' + [...this.sahipler].map((y) => y.ad).join(', ') + ')' : ''}${this.bekleyen.size ? ' · sırada: ' + [...this.bekleyen.keys()].map((y) => y.ad).join(', ') : ''}`; }
}


// ---------------------------------------------------------------- Kart 11 (U3): hareket doğallığı
// Sayılar savaş tasarımcısının kararı (Kart 11 Sonuç). Hız anında değişmez: ivme ve fren sınırlı; hedefe son
// "arrive" yarıçapında yavaşlar (Reynolds 1999); birbirini itme konuma değil ayrı, yumuşatılmış bir hıza eklenir;
// gövde dönüşü °/sn ile sınırlı (kalan açıyı kafa alır, modeller).
export interface HareketAyar { ivme: number; fren: number; donus: number; arrive: number; enAz: number }
export const HAREKET = {
  yagmaci: { ivme: 8, fren: 14, donus: 270, arrive: 1.0, enAz: 0.6 },
  kalkanli: { ivme: 6, fren: 12, donus: 200, arrive: 1.0, enAz: 0.6 }, // donus kullanılmaz: kalkanlı kendi dönüşünü yönetir (DONUS ~92°/sn)
  uzakci: { ivme: 8, fren: 14, donus: 240, arrive: 1.0, enAz: 0.6 },
  kurt: { ivme: 16, fren: 22, donus: 360, arrive: 1.5, enAz: 1.0 },
} satisfies Record<string, HareketAyar>;
/** Uyarıya girerken sert fren (savaş tasarımcısı: 0,15 sn'de durur; uyarı süresi değişmez). */
export const SERT_FREN = 22;
const AYRISMA = { kazanc: 4, tepe: 1.5, tau: 0.15, olu: 0.3 }; // m/sn per m, m/sn, sn, m/sn (Kart 12 ölü bölge)
/** Kart 12 (rig-animasyon): bu hızın altında kendi hız sıfırlanır. */
const DUR_HIZ = 0.25;
/** Çok iç içe girmeye karşı son güvenlik (bu yakınlıkta eskisi gibi konumdan itilir). */
export const AYRISMA_SERT = 0.55;

export class Hareket {
  /** Kendi hızı (m/sn, x/z). */
  readonly v = new THREE.Vector2();
  private ayr = new THREE.Vector2();
  private yurudu = false;
  private ex = 0;
  private ez = 0;
  /** Kart 17: yol izleme yönü (histerezis: seçilen yön ~0,5 sn tutulur, kıvrımda titremesin). */
  private yolYon: { x: number; z: number } | null = null;
  private yolSure = 0;
  /** konum: sahibinin yeri (bölüm yol izlemesi için; deneme alanında kullanılmaz). */
  constructor(readonly a: HareketAyar, private konum: { x: number; z: number } | null = null) {}
  /** İstenen yön (birim) ve hızla yürür; kalan: hedefe kalan yol (arrive). Döner: bu karenin yer değiştirmesi. */
  yuru(dt: number, yx: number, yz: number, hiz: number, kalan = Infinity): { x: number; z: number } {
    if (this.konum && zeminVar()) {
      // Kart 17: doğrudan gidiş yürünebilir alandan çıkıyorsa yol düğümüne yönel (navmesh yok, #104).
      this.yolSure -= dt;
      if (this.yolYon && this.yolYon.x * yx + this.yolYon.z * yz < 0) this.yolSure = 0; // istenen yön tersine döndüyse önbellek atılır
      if (this.yolSure <= 0) {
        this.yolYon = yolYonu(this.konum.x, this.konum.z, yx, yz, Math.min(kalan, 25));
        this.yolSure = 0.5;
      }
      if (this.yolYon) { yx = this.yolYon.x; yz = this.yolYon.z; kalan = Math.max(kalan, 2); }
    }
    const h = kalan < this.a.arrive ? Math.min(hiz, Math.max(this.a.enAz, (hiz * kalan) / this.a.arrive)) : hiz;
    this.yaklas(dt, yx * h, yz * h, this.a.ivme);
    this.yurudu = true;
    let x = this.v.x * dt, z = this.v.y * dt;
    const l = Math.hypot(x, z);
    // Hedefi geçmesin; hız da ona göre kısılır (yoksa sonraki karede kayıp geri döner: titreme).
    if (l > kalan && l > 0) { x *= kalan / l; z *= kalan / l; this.v.set(x / dt, z / dt); }
    return { x, z };
  }
  /** Bu kare yürümediyse frenler; döner: kalan kayma. Karede bir kez, durum işlendikten sonra çağrılır. */
  frenle(dt: number, fren = this.a.fren): { x: number; z: number } {
    if (this.yurudu) { this.yurudu = false; return { x: 0, z: 0 }; }
    this.yaklas(dt, 0, 0, fren);
    if (this.v.length() < DUR_HIZ) this.v.set(0, 0); // Kart 12: yavaşlama durarak biter (sürünme ayak kaydırır)
    return { x: this.v.x * dt, z: this.v.y * dt };
  }
  private yaklas(dt: number, hx: number, hz: number, ivme: number): void {
    const dx = hx - this.v.x, dz = hz - this.v.y;
    const d = Math.hypot(dx, dz);
    // Hızlanırken ivme, yavaşlarken (ya da yön değiştirirken) fren sınırı.
    const sinir = (Math.hypot(hx, hz) < this.v.length() ? Math.max(ivme, this.a.fren) : ivme) * dt;
    if (d <= sinir) this.v.set(hx, hz);
    else this.v.set(this.v.x + (dx / d) * sinir, this.v.y + (dz / d) * sinir);
  }
  /** Komşulardan uzaklaşma: itme hızı hedefi ekle (ax, az: komşudan bana; a: uzaklık; ara: istenen ara). */
  itildi(ax: number, az: number, a: number, ara: number): void {
    const it = ((ara - a) / a) * AYRISMA.kazanc;
    this.ex += ax * it; this.ez += az * it;
  }
  /** Ayrışma hızı yumuşatılır (0,15 sn); döner: bu karenin ayrışma yer değiştirmesi. */
  ayris(dt: number): { x: number; z: number } {
    let hx = this.ex, hz = this.ez;
    const l = Math.hypot(hx, hz);
    if (l > AYRISMA.tepe) { hx *= AYRISMA.tepe / l; hz *= AYRISMA.tepe / l; }
    const k = 1 - Math.exp(-dt / AYRISMA.tau);
    this.ayr.x += (hx - this.ayr.x) * k;
    this.ayr.y += (hz - this.ayr.y) * k;
    this.ex = this.ez = 0;
    // Kart 12: yavaş itme ölü bölgede (duruş klibiyle sürünmesin); 0,55 m güvenlik itmesi ayrıca durur.
    if (this.ayr.length() < AYRISMA.olu) return { x: 0, z: 0 };
    return { x: this.ayr.x * dt, z: this.ayr.y * dt };
  }
  /** Anında durur (ölüm, sıfırlama). */
  dur(): void { this.v.set(0, 0); this.ayr.set(0, 0); this.ex = this.ez = 0; this.yurudu = false; }
  get hiz(): number { return this.v.length(); }
  /** Kart 12: kendi hız + (ölü bölge dışındaki) ayrışma hızı: yerdeki gerçek hareket, animasyon için. */
  get yerHiz(): number {
    const a = this.ayr.length() < AYRISMA.olu ? 0 : 1;
    return Math.hypot(this.v.x + this.ayr.x * a, this.v.y + this.ayr.y * a);
  }
}

/** Gövde dönüşünü °/sn ile sınırlar (önceki → istenen). */
export function donusSinirla(onceki: number, istenen: number, derece: number, dt: number): number {
  const f = Math.atan2(Math.sin(istenen - onceki), Math.cos(istenen - onceki));
  const m = (derece * Math.PI / 180) * dt;
  return onceki + Math.max(-m, Math.min(m, f));
}

/** Dolaşmada yön değişimi: ani ters dönme yerine 0,4 sn yavaşla-dön; iki değişim arası en az 2,5 sn. */
export class KaymaYonu {
  hedef: number;
  deger: number;
  private son = 0;
  constructor(y: number) { this.hedef = this.deger = y; }
  guncelle(dt: number, degisOlasilik: number): void {
    this.son += dt;
    if (this.son >= 2.5 && Math.random() < dt * degisOlasilik) { this.hedef *= -1; this.son = 0; }
    const m = (2 / 0.4) * dt;
    this.deger += Math.max(-m, Math.min(m, this.hedef - this.deger));
  }
  /** Hemen bir yöne ayarlar (takılınca yana dolanma gibi kararlar). */
  ayarla(y: number): void { this.hedef = this.deger = y; this.son = 0; }
}

const YAKLAS_HAK = 5;

/** Kart 14: 'ara' son görülen yerde arar, 'don' evine döner (U5). */
type Durum = 'bos' | 'ara' | 'don' | 'farkEtti' | 'yaklas' | 'dolas' | 'bekle' | 'uyari' | 'savur' | 'toparlan' | 'sarsildi' | 'sendele' | 'duraksa' | 'olu';

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

/** Kameraya dönük ince çubuk: zemin + dolgu (soldan dolar). */
export class Cubuk {
  readonly grup = new THREE.Group();
  private dolgu: THREE.Mesh;
  constructor(renk: number, en: number, boy: number) {
    const ust = (m: THREE.Mesh) => { m.renderOrder = 12; return m; };
    const zemin = ust(new THREE.Mesh(new THREE.PlaneGeometry(en + 0.04, boy + 0.04),
      new THREE.MeshBasicMaterial({ color: 0x1c1714, transparent: true, opacity: 0.75, depthTest: false })));
    const g = new THREE.PlaneGeometry(en, boy);
    g.translate(en / 2, 0, 0); // sol kenardan ölçeklensin
    this.dolgu = ust(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: renk, depthTest: false, transparent: true })));
    this.dolgu.position.x = -en / 2;
    this.dolgu.position.z = 0.001;
    this.grup.add(zemin, this.dolgu);
  }
  oran(o: number): void { this.dolgu.scale.x = Math.max(0.0001, Math.min(1, o)); }
}

export class Yagmaci implements Hedef {
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group(); // yöne döner
  private kol = new THREE.Group(); // kılıçlı sağ kol (omuzda döner)
  private govdeMat: THREE.MeshStandardMaterial;
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = 60;
  denge = 40;
  private durum: Durum = 'bos';
  private t = 0;
  private bekleSure = 0.6;
  private bakis = 0;
  /** 7.7b: Almambet bu yağmacıyı oyalıyor (konumu); oyuncuya saldırmaz, onunla dövüşür. */
  oyalayan: THREE.Vector3 | null = null;
  private oyalaKol = 0;
  private sonVurulma = -Infinity; // sn
  private parlama = 0;
  private itme = new THREE.Vector3();
  private dusus = 0;
  private cemberAci = 0; // oyuncunun çevresindeki yeri (dolaşırken)
  /** Kart 11: dolaşma yönü (ani ters dönmez). */
  private kayma = new KaymaYonu(Math.random() < 0.5 ? -1 : 1);
  /** Kart 11: ivmeli hareket, yumuşak ayrışma; gövde dönüşü sınırlı. */
  private hr = new Hareket(HAREKET.yagmaci, this.grup.position);
  private oncekiBakis = 0;
  private bakHedef = 0;
  /** 8.4: Meshy modeli; yüklenince yer tutucu gizlenir. */
  private model: YagmaciModel;
  private bitirildi = false;
  private oncekiKonum = new THREE.Vector3();
  private hiz = 0;
  /** Kart 07: küçük kişilik farkı (hız, cesaret, bekleme, çember, yanaşma açısı, klip fazı). */
  readonly kisilik: Kisilik = kisilikUret();
  private takilma = new TakilmaOlcer();
  /** Kart 09 (U4): moral (arkadaş ölümü, düşük can, Kut, bitirici düşürür); düşükken çember büyür, sıra uzar. Kaçmaz. */
  readonly moral = new Moral(this, this.kisilik.cesaret);
  private duraksaSure = 0;
  private oncekiDusuk = false;

  /** Kart 14 (U5): şüphe 0..1 ve ortak "?" / "!" işareti; fark ettikten sonra oyuncunun son görüldüğü yer. */
  suphe = 0;
  readonly isaret: SupheIsareti;
  private sonGorulen = new THREE.Vector3();
  private gorulmeyen = 0;
  private hizliFark = false;
  private beyaz: THREE.Group;
  private canCubuk = new Cubuk(0xd0453a, 0.9, 0.08);
  private dengeCubuk = new Cubuk(0xf2c85b, 0.9, 0.05);
  private cubuklar = new THREE.Group();

  constructor(
    readonly ad: string,
    private ev: { x: number; z: number },
    sahne: THREE.Scene,
    carpismalar: Carpisma[],
    private savas: Savas,
    private savunma: Savunma,
    private kamera: THREE.Camera,
    private hak: SaldiriHakki,
    private grup2: Yagmaci[],
  ) {
    // Yer tutucu gövde: koyu kaftan, açık kuşak, keçe börk, kılıç. ~1,75 m.
    const kaftan = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 });
    this.govdeMat = new THREE.MeshStandardMaterial({ color: 0x6e5a48, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0 });
    const ten = new THREE.MeshStandardMaterial({ color: 0xb08868, roughness: 0.8 });
    const kece = new THREE.MeshStandardMaterial({ color: 0x8c6a3e, roughness: 1 });
    const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      this.ic.add(m);
      return m;
    };
    parca(new THREE.BoxGeometry(0.16, 0.8, 0.18), kaftan, -0.11, 0.4, 0);
    parca(new THREE.BoxGeometry(0.16, 0.8, 0.18), kaftan, 0.11, 0.4, 0);
    parca(new THREE.BoxGeometry(0.5, 0.65, 0.3), this.govdeMat, 0, 1.12, 0);
    parca(new THREE.BoxGeometry(0.52, 0.08, 0.32), kece, 0, 0.86, 0);
    parca(new THREE.BoxGeometry(0.13, 0.55, 0.14), this.govdeMat, -0.33, 1.15, 0);
    parca(new THREE.SphereGeometry(0.14, 12, 10), ten, 0, 1.58, 0);
    parca(new THREE.ConeGeometry(0.17, 0.26, 12), kece, 0, 1.78, 0);
    // Kılıçlı kol: omuzda döner.
    const kolMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.55, 0.14), this.govdeMat);
    kolMesh.position.y = -0.25;
    const kilic = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.85, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.35, metalness: 0.8 }),
    );
    kilic.position.set(0, -0.85, 0.05);
    for (const m of [kolMesh, kilic]) { m.castShadow = true; this.kol.add(m); }
    this.kol.position.set(0.33, 1.4, 0);
    this.ic.add(this.kol);
    this.grup.add(this.ic);
    this.model = new YagmaciModel(this.ic, [...this.ic.children], this.kisilik.faz);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 1.0;
    this.grup.add(this.tutamak);

    // Beyaz uyarı (Karar #35); "?" / "!" ortak işaret (Kart 14, sinematograf: 0,55 m, 2,55 m).
    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.isaret = new SupheIsareti(sahne, 0.55, 2.55);
    this.beyaz = new THREE.Group();
    for (const m of [new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 40), beyazMat), new THREE.Mesh(new THREE.CircleGeometry(0.12, 28), beyazMat)]) {
      m.renderOrder = 11;
      this.beyaz.add(m);
    }
    this.cubuklar.add(this.canCubuk.grup, this.dengeCubuk.grup);
    this.dengeCubuk.grup.position.y = -0.1;
    this.beyaz.visible = this.cubuklar.visible = false;
    sahne.add(this.grup, this.beyaz, this.cubuklar);

    this.carp = { tur: 'daire', x: ev.x, z: ev.z, r: 0.3 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'olu'; }
  /** 7.7b: Almambet okur. */
  get durumu(): string { return this.durum; }
  get bitirilebilir(): boolean { return this.durum === 'sendele'; }

  /** Başa döndür (panel düğmesi, oyuncu ölünce). */
  sifirla(): void {
    this.oyalayan = null;
    this.can = ayar.yagmaciCan;
    this.denge = ayar.yagmaciDenge;
    this.durum = 'bos';
    this.t = 0;
    this.dusus = 0;
    this.bitirildi = false;
    this.suphe = 0;
    this.gorulmeyen = 0;
    this.hizliFark = false;
    this.isaret.kapat();
    this.grup.visible = true;
    this.grup.rotation.set(0, 0, 0);
    this.tasi(this.ev.x, this.ev.z);
    this.carp.r = 0.3;
    this.itme.set(0, 0, 0);
    this.hr.dur();
    this.oncekiBakis = this.bakHedef = this.bakis;
    this.hak.birak(this);
    this.moral.sifirla();
    this.oncekiDusuk = false;
  }

  /** Grup: biri fark edince yakındakiler de fark eder. */
  uyandir(): void {
    if (uyuyor(this)) return; // Kart 17: uyku kapısı kapalıyken uyandırılmaz
    if (this.durum === 'bos' || this.durum === 'ara' || this.durum === 'don') this.durumaGec('farkEtti');
  }

  durumSatiri(): string {
    return `${this.ad}: can ${Math.round(this.can)}/${ayar.yagmaciCan} · denge ${Math.round(this.denge)}/${ayar.yagmaciDenge} · ${this.durum}`;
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

  vurul(yon: THREE.Vector2, guc: number, hasar: number, denge: number): void {
    if (!this.canli) return;
    this.can -= hasar;
    this.sonVurulma = performance.now() / 1000;
    this.parlama = 1;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(1.5 + guc);
    if (this.durum === 'bos' || this.durum === 'farkEtti' || this.durum === 'ara' || this.durum === 'don') { this.suphe = 1; this.isaret.unlem(); this.durumaGec('yaklas'); }
    if (this.can <= 0) { this.ol(); return; }
    if (this.durum === 'sendele') return; // sendelerken denge değişmez; bitirici bekler
    this.denge -= denge;
    if (this.denge <= 0) { this.denge = 0; this.durumaGec('sendele'); return; }
    // Uyarı ya da bekleme sırasında vurulursa sarsılır (saldırısı kesilir).
    if (this.durum === 'uyari' || this.durum === 'bekle' || this.durum === 'yaklas') this.durumaGec('sarsildi');
  }

  bitir(yon: THREE.Vector2): void {
    this.bitirildi = true;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(6);
    this.can = 0;
    this.ol();
  }

  private ol(): void {
    this.can = 0;
    this.durumaGec('olu');
    this.carp.r = 0; // yolu tıkamasın
    olumBildir(this); // Kart 09: yakındaki arkadaşlar duraksar, morali düşer
  }

  /** Kart 17 (bölüm peşi bırakma kuralı, #105): son görülen yere bakmadan, yürüyerek nöbet yerine döner; can korunur. */
  nobeteDon(): void { if (this.canli && this.durum !== 'bos' && this.durum !== 'don' && this.durum !== 'sendele' && this.durum !== 'sarsildi' ) this.durumaGec('don'); }

  private durumaGec(d: Durum): void {
    // Hak yalnız hazırlık, uyarı, saldırı ve toparlanmada tutulur; başka her durumda geri verilir (sızmasın).
    if (d !== 'bekle' && d !== 'uyari' && d !== 'savur' && d !== 'toparlan' && d !== 'yaklas') this.hak.birak(this);
    if (d === 'sendele') this.savunma.metin('Sendeledi! Vuruş\'a dokun', '#f2c85b');
    this.durum = d;
    this.t = 0;
    // Önce kendi durumu değişir, sonra yakındakileri uyandırır (yoksa birbirini sonsuz uyandırır).
    if (d === 'farkEtti') for (const y of this.grup2) if (y !== this && y.canli && y.konum.distanceTo(this.konum) <= ALARM) y.uyandir();
    if (d === 'bekle') this.bekleSure = (BEKLE[0] + Math.random() * (BEKLE[1] - BEKLE[0])) * this.kisilik.bekle;
    if (d === 'dolas') this.bekleSure = (SIRA_BEKLE[0] + Math.random() * (SIRA_BEKLE[1] - SIRA_BEKLE[0])) * this.kisilik.bekle * (this.moral.dusuk ? MORAL.bekle : 1);
    if (d === 'yaklas') this.takilma.sifirla();
    if (d === 'uyari') { cinSesi(); saldiriBagirisi(this.ad); this.isaret.kapat(); }
    if (d === 'farkEtti') { this.suphe = 1; this.isaret.unlem(); }
    if (d === 'ara') { this.suphe = Math.max(this.suphe, SUPHE_ESIK.ariyor); this.gorulmeyen = 0; }
    if (d === 'farkEtti') this.gorulmeyen = 0;
    if (d === 'savur') savurusSesi(1);
  }

  guncelle(dt: number, oyuncuGercek: THREE.Vector3, iz?: OyuncuIzi): void {
    const k = this.konum;
    const uzakGercek = Math.hypot(oyuncuGercek.x - k.x, oyuncuGercek.z - k.z);
    // Kart 14 (U5): algı. Otta eğik oyuncu yalnız yakında (6 m), koşarsa 10 m; açıkta 10 m (savaş tasarımcısı).
    const al = algi(ALGI_YAGMACI, iz ?? { konum: oyuncuGercek, gorunurluk: 1, kosuyor: false, can: this.savunma.can, gizli: false }, algiUzak(this, k.y, oyuncuGercek.y, uzakGercek)); // Kart 17: uyku kapısı ve yükseklik
    const izliyor = this.durum === 'yaklas' || this.durum === 'dolas' || this.durum === 'bekle';
    if (izliyor) {
      // Fark ettikten sonra: oyuncu otta eğik ve eşik dışındaysa görülmez; 2,5 sn görülmezse son görülen yere gider.
      if (al.algiliyor || !iz?.gizli) { this.gorulmeyen = 0; this.sonGorulen.copy(oyuncuGercek); } else this.gorulmeyen += dt;
    }
    // Görülmüyorken (en çok 2,5 sn) oyuncunun gerçek yerini değil son görüldüğü yeri kovalar.
    const oyuncu = this.gorulmeyen > 0 && (this.durum === 'yaklas' || this.durum === 'dolas') ? this.sonGorulen : oyuncuGercek;
    const dx = oyuncu.x - k.x;
    const dz = oyuncu.z - k.z;
    const uzak = Math.hypot(dx, dz);
    const oyuncuYon = Math.atan2(dx, dz);
    const sn = performance.now() / 1000;
    this.t += dt;

    // Geri itilme
    if (this.itme.lengthSq() > 0.0001) {
      this.tasi(k.x + this.itme.x * dt, k.z + this.itme.z * dt);
      this.itme.multiplyScalar(Math.max(0, 1 - 8 * dt));
    }
    // Denge, bir süre vurulmazsa dolar (sendelerken değil).
    if (this.durum !== 'sendele' && this.canli && sn - this.sonVurulma > DENGE_DOLMA.bekle) {
      this.denge = Math.min(ayar.yagmaciDenge, this.denge + DENGE_DOLMA.hiz * dt);
    }
    this.bakHedef = oyuncuYon;
    const yuz = (hiz: number) => { this.bakis += aciFark(oyuncuYon, this.bakis) * Math.min(1, hiz * dt); };

    // Kart 09: moral; arkadaşı ölünce kısa duraksama (yalnız yaklaş/dolaş/bekle; uyarı hiç gecikmez), hak bırakılır.
    this.moral.guncelle(dt, this.can / ayar.yagmaciCan);
    if (this.moral.duraksaIste > 0) {
      if (this.durum === 'yaklas' || this.durum === 'dolas' || this.durum === 'bekle') { // Almambet'le oyalanırken de
        this.duraksaSure = this.moral.duraksamaBasla();
        this.durumaGec('duraksa');
      } else this.moral.duraksamaVazgec();
    }
    const dusuk = this.moral.dusuk;
    // Düşük morale geçerken saldırıya hazırlanıyorsa hakkı bırakır, büyük çembere geri çekilir.
    if (dusuk && !this.oncekiDusuk && (this.durum === 'yaklas' || this.durum === 'bekle')) {
      this.cemberAci = Math.atan2(k.x - oyuncu.x, k.z - oyuncu.z);
      this.durumaGec('dolas');
    }
    this.oncekiDusuk = dusuk;
    const cemberEk = dusuk ? MORAL.cember : 0;

    // 7.7b: Almambet oyalıyorsa sırasını bırakır, onunla karşılıklı dövüşür (Manas'a saldırmaz).
    const oyalaniyor = !!this.oyalayan && (this.durum === 'yaklas' || this.durum === 'dolas' || this.durum === 'bekle');
    if (oyalaniyor && this.oyalayan) {
      if (this.durum !== 'dolas') this.durumaGec('dolas'); // hak geri verilir
      const a = this.oyalayan;
      const ax = a.x - k.x;
      const az = a.z - k.z;
      const au = Math.hypot(ax, az);
      this.bakHedef = Math.atan2(ax, az);
      this.bakis += aciFark(this.bakHedef, this.bakis) * Math.min(1, 10 * dt);
      if (au > 1.7) {
        const m = this.hr.yuru(dt, ax / au, az / au, KOSMA, au - 1.7);
        this.tasi(k.x + m.x, k.z + m.z);
      }
      this.oyalaKol += dt;
      this.kolHedef(this.oyalaKol % 1.8 < 0.25 ? -1.2 : 0.5, dt); // ara sıra Almambet'e savurur
      this.t = 0; // dolaşma süresi oyalanırken işlemez
    }

    if (!oyalaniyor) switch (this.durum) {
      case 'bos': case 'ara': case 'don': {
        // Kart 14: şüphe dolar ("?"), tam dolunca fark eder ("!"). Açıkta 10 m'de ~0,3 sn (bugünkü FARK_ETME).
        this.kolHedef(0.15, dt);
        this.suphe = al.algiliyor && this.savunma.can > 0 ? Math.min(1, this.suphe + al.hiz * ayar.supheHiz * dt) : Math.max(0, this.suphe - ALGI_YAGMACI.bosalma * dt);
        if (this.suphe >= 1) {
          this.hizliFark = this.durum !== 'bos'; // arama sırasında yeniden görürse tepki beklemez (0,25 sn)
          this.durumaGec('farkEtti');
          break;
        }
        if (this.durum === 'bos') break;
        const hedef = this.durum === 'ara' ? this.sonGorulen : this.ev;
        const ex = hedef.x - k.x, ez = hedef.z - k.z, e = Math.hypot(ex, ez);
        if (e > 0.6) {
          const m = this.hr.yuru(dt, ex / e, ez / e, this.durum === 'ara' ? ARAMA.hizi.yagmaci : ARAMA.donus.yagmaci, e);
          this.tasi(k.x + m.x, k.z + m.z);
          this.bakHedef = Math.atan2(ex, ez);
          this.bakis += aciFark(this.bakHedef, this.bakis) * Math.min(1, 6 * dt);
          if (this.durum === 'ara') this.t = 0; // arama süresi yere varınca başlar
        } else if (this.durum === 'ara') {
          // Son görülen yerde bakınır (kaçmaz, #91); süre dolunca evine döner.
          this.bakHedef = this.bakis + 1.2 * Math.sign(Math.sin(this.t * 0.9) || 1);
          this.bakis += aciFark(this.bakHedef, this.bakis) * Math.min(1, 2.5 * dt);
          if (this.t >= ARAMA.sure) this.durumaGec('don');
        } else this.durumaGec('bos');
        break;
      }
      case 'farkEtti':
        yuz(8);
        if (this.t >= (this.hizliFark ? ARAMA.yenidenFark : UNLEM_SURE + this.kisilik.tepki)) { this.hizliFark = false; this.durumaGec('yaklas'); }
        break;
      case 'yaklas': {
        yuz(10);
        this.kolHedef(0.4, dt);
        if (this.savunma.can <= 0) { this.durumaGec('bos'); break; }
        if (this.gorulmeyen >= ARAMA.kaybet) { this.durumaGec('ara'); break; }
        // Koşarken hak tutulmaz; oyuncuya 5 m'den yakınken alınır (uzakçılar aç kalmasın; savaş tasarımcısı).
        const hakli = uzak < YAKLAS_HAK ? this.hak.iste(this) : this.hak.yerVar(this);
        const hedefMesafe = hakli ? SALDIRI_MESAFE : BEKLEME_MESAFE + this.kisilik.cember + cemberEk;
        if (uzak > hedefMesafe + 0.1) { // pay: itişme yüzünden tam mesafeye inemeyen yağmacı "yaklaş"ta takılı kalıp hakkı tutuyordu
          const y = yanasmaYonu(dx / uzak, dz / uzak, uzak - hedefMesafe, this.kisilik); // Kart 07: düz değil, kendi yayından gelir
          const m = this.hr.yuru(dt, y.x, y.z, KOSMA * this.kisilik.hiz, uzak - hedefMesafe); // Kart 11: ivme + arrive
          const adim = Math.hypot(m.x, m.z);
          this.tasi(k.x + m.x, k.z + m.z);
          this.ic.position.y = Math.abs(Math.sin(sn * 9)) * 0.05; // koşu sekmesi
          // Kart 07: hak sahibi duvara takılıp 1,5 sn yaklaşamazsa hakkı bırakır, yana dolanmayı dener.
          if (this.hak.sahipler.has(this) && this.takilma.guncelle(dt, adim, uzak - Math.hypot(oyuncu.x - k.x, oyuncu.z - k.z))) {
            this.kayma.ayarla(this.kisilik.aci < 0 ? -1 : 1);
            this.cemberAci = Math.atan2(k.x - oyuncu.x, k.z - oyuncu.z) + this.kayma.hedef * 0.9;
            this.durumaGec('dolas'); // hak geri verilir
          }
        } else if (hakli) this.durumaGec('bekle');
        else { this.cemberAci = Math.atan2(k.x - oyuncu.x, k.z - oyuncu.z); this.durumaGec('dolas'); }
        break;
      }
      case 'dolas': {
        // Sırasını bekler: çember üzerinde yavaşça kayar, oyuncuya bakar (yan yürüyüş).
        yuz(10);
        this.kolHedef(0.4, dt);
        if (this.savunma.can <= 0) { this.durumaGec('bos'); break; }
        if (this.gorulmeyen >= ARAMA.kaybet) { this.durumaGec('ara'); break; }
        this.cemberAci += this.kayma.deger * DOLAS_KAYMA * dt; // Kart 11: ters dönerken 0,4 sn yavaşlar
        const r = BEKLEME_MESAFE + this.kisilik.cember + cemberEk;
        const hx = oyuncu.x + Math.sin(this.cemberAci) * r;
        const hz = oyuncu.z + Math.cos(this.cemberAci) * r;
        const ex = hx - k.x;
        const ez = hz - k.z;
        const e = Math.hypot(ex, ez);
        if (e > 0.05) {
          const m = this.hr.yuru(dt, ex / e, ez / e, (e > 2 ? KOSMA : DOLAS_HIZ) * this.kisilik.hiz, e);
          this.tasi(k.x + m.x, k.z + m.z);
          this.ic.position.y = Math.abs(Math.sin(sn * 7)) * 0.03;
        }
        this.kayma.guncelle(dt, 0.3); // ara sıra yön değiştirir (Kart 11: en az 2,5 sn arayla, yavaşla-dön)
        if (this.t >= this.bekleSure && this.hak.iste(this)) this.durumaGec('yaklas');
        break;
      }
      case 'bekle':
        yuz(10);
        this.ic.position.y = 0;
        if (this.gorulmeyen >= ARAMA.kaybet) { this.durumaGec('ara'); break; }
        if (uzak > SALDIRI_MESAFE + 0.6) { this.durumaGec('yaklas'); break; }
        if (!this.hak.iste(this)) { this.durumaGec('dolas'); break; }
        if (this.t >= this.bekleSure && this.hak.uyariIzin(this)) this.durumaGec('uyari'); // Kart 07: iki uyarı arası ≥0,35 sn
        break;
      case 'uyari': {
        yuz(4);
        const p = Math.min(1, this.t / (ayar.uyariSure * UYARI_CARPAN));
        this.kol.rotation.x = THREE.MathUtils.lerp(0.4, 2.7, 1 - (1 - p) * (1 - p)); // kılıcı kaldırır
        if (p >= 1) {
          // Hızlı tek vuruş: biraz öne atılır.
          this.tasi(k.x + Math.sin(this.bakis) * 0.3, k.z + Math.cos(this.bakis) * 0.3);
          const sonuc = this.savunma.coz(false, uzak - 0.3, oyuncuYon, this.bakis, ayar.yagmaciHasar, this.ad, SALDIRI_MENZIL);
          this.durumaGec('savur');
          if (sonuc === 'savuşturdun') {
            this.parlama = 1;
            this.itme.set(-dx / uzak, 0, -dz / uzak).multiplyScalar(4);
            this.denge -= SAVUSTURMA_DENGE;
            this.sonVurulma = sn;
            if (this.denge <= 0) { this.denge = 0; this.durumaGec('sendele'); }
            else this.durumaGec('sarsildi');
          }
        }
        break;
      }
      case 'savur':
        this.kol.rotation.x = THREE.MathUtils.lerp(2.7, -1.0, Math.min(1, this.t / SAVURMA));
        if (this.t >= SAVURMA) this.durumaGec('toparlan');
        break;
      case 'toparlan':
        this.kolHedef(-0.6, dt * 0.5); // kılıç aşağıda: açık
        if (this.t >= TOPARLAN) { this.hak.birak(this); this.durumaGec('dolas'); } // sırayı başkasına ver
        break;
      case 'sarsildi':
        this.kolHedef(0.2, dt);
        this.ic.rotation.x = -0.25 * Math.sin(Math.min(1, this.t / SARSILMA) * Math.PI);
        if (this.t >= SARSILMA) { this.ic.rotation.x = 0; this.durumaGec('bekle'); }
        break;
      case 'duraksa':
        // Kart 09: arkadaşı öldü; yerinde durur, şaşkın bakınır (model: sendele klibi), sonra sırasına döner.
        this.kolHedef(0.2, dt);
        this.ic.position.y = 0;
        if (this.t >= this.duraksaSure) { this.cemberAci = Math.atan2(k.x - oyuncu.x, k.z - oyuncu.z); this.durumaGec('dolas'); }
        break;
      case 'sendele':
        this.kolHedef(-1.2, dt);
        this.ic.rotation.x = -0.3 - 0.08 * Math.sin(this.t * 6); // geriye sallanır
        if (this.t >= SENDELE) {
          this.ic.rotation.x = 0;
          this.denge = ayar.yagmaciDenge; // bitirilmezse toparlanır
          this.durumaGec('bekle');
        }
        break;
      case 'olu':
        this.dusus = Math.min(1, this.dusus + dt / 0.4);
        this.ic.rotation.x = -Math.PI / 2 * this.dusus; // sırtüstü düşer
        this.ic.position.y = 0.15 * this.dusus;
        if (this.t >= OLUM_KAYBOL) this.grup.visible = false;
        break;
    }
    // Kart 11: yürümediği karede frenler (uyarıya girerken sert), ölünce durur; gövde dönüşü sınırlı.
    if (this.durum === 'olu') this.hr.dur();
    else {
      const m = this.hr.frenle(dt, this.durum === 'uyari' || this.durum === 'savur' ? SERT_FREN : HAREKET.yagmaci.fren);
      if (m.x || m.z) this.tasi(k.x + m.x, k.z + m.z);
    }
    this.bakis = donusSinirla(this.oncekiBakis, this.bakis, HAREKET.yagmaci.donus, dt);
    this.oncekiBakis = this.bakis;
    this.ic.rotation.y = this.bakis;
    if (this.model.hazir) {
      // 8.4: düşme, sarsılma ve sekme artık hareketlerde (yer tutucu dönüşleri kapalı).
      this.ic.rotation.x = 0;
      this.ic.position.y = 0;
      const anlik = Math.hypot(k.x - this.oncekiKonum.x, k.z - this.oncekiKonum.z) / Math.max(dt, 1e-3);
      this.hiz += (Math.min(anlik, 10) - this.hiz) * Math.min(1, dt * 10);
      this.model.guncelle(dt, this.durum === 'duraksa' ? 'sendele' : this.durum === 'ara' || this.durum === 'don' ? 'yaklas' : this.durum, this.t, {
        uyariSure: ayar.uyariSure * UYARI_CARPAN, savurSure: SAVURMA, toparlanSure: TOPARLAN, sarsilSure: SARSILMA,
        // Kart 12: yumuşatılmış hız kalkışta geride kalıyordu; yerdeki anlık hızla birlikte.
        // Kart 13: istenen hız, engele/komşuya takılınca gerçek yer hızından büyük kalıyordu (ayak gövdeden hızlı): üstten
        // gerçek yer hızıyla sınırlanır.
        hiz: Math.min(Math.max(this.hiz, this.hr.yerHiz), Math.min(anlik, 10)), yan: this.kayma.deger, bas: aciFark(this.bakHedef, this.bakis), bitirildi: this.bitirildi, parlama: this.parlama,
        oyalaVur: oyalaniyor ? this.oyalaKol % 1.8 : -1,
      });
    }
    this.oncekiKonum.copy(k);

    // Birbirinden uzak dur (yığılmasınlar).
    if (this.canli) {
      for (const y of this.grup2) {
        if (y === this || !y.canli) continue;
        const ax = k.x - y.konum.x;
        const az = k.z - y.konum.z;
        const a = Math.hypot(ax, az);
        if (a > 1e-4 && a < ARA_MESAFE) {
          this.hr.itildi(ax, az, a, ARA_MESAFE); // Kart 11: konuma değil hıza (titreme biter)
          if (a < AYRISMA_SERT) { const it = ((AYRISMA_SERT - a) / a) * 0.5; this.tasi(k.x + ax * it, k.z + az * it); }
        }
      }
      const m = this.hr.ayris(dt);
      if (m.x || m.z) this.tasi(k.x + m.x, k.z + m.z);
    }

    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.6;
    this.isaretler(sn, uzak, dt);
  }

  private kolHedef(h: number, dt: number): void {
    this.kol.rotation.x += (h - this.kol.rotation.x) * Math.min(1, 10 * dt);
  }

  private isaretler(sn: number, _uzak: number, dt: number): void {
    const p = this.konum;
    const q = this.kamera.quaternion;
    // Kart 14: "?" yalnız fark etmeden önce (boşta, ararken, dönerken) şüpheyle dolar; "!" fark edince 1,2 sn.
    const algida = this.durum === 'bos' || this.durum === 'ara' || this.durum === 'don';
    this.isaret.guncelle(dt, p, algida ? this.suphe : 0, false, _uzak, !this.canli);
    this.isaret.sprite.position.y += p.y; // Kart 17: yükseltide yerden ölçülür (deneme alanında p.y = 0)
    this.beyaz.visible = this.durum === 'uyari';
    if (this.beyaz.visible) {
      const o = Math.min(1, this.t / (ayar.uyariSure * UYARI_CARPAN));
      this.beyaz.position.set(p.x, p.y + 2.75, p.z); // hedef işaretinin üstünde
      this.beyaz.quaternion.copy(q);
      this.beyaz.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      uyariOklari.bildir(p, false, o); // ekran dışındaysa kenarda ok (4.7)
    }
    // Çubuklar: yalnız hedefteyken ya da vurulduktan sonra 3 sn (karışıklık olmasın).
    this.cubuklar.visible = this.canli && (this.savas.hedef === this || sn - this.sonVurulma < CUBUK_GORUNUR);
    if (this.cubuklar.visible) {
      this.cubuklar.position.set(p.x, p.y + 2.05, p.z);
      this.cubuklar.quaternion.copy(q);
      this.canCubuk.oran(this.can / ayar.yagmaciCan);
      this.dengeCubuk.oran(this.denge / ayar.yagmaciDenge);
    }
  }
}
