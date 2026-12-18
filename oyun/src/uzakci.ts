import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { efekt } from './efektler';
import type { Carpisma } from './sahne';
import { carpismaCoz, statikEngeller } from './carpisma';
import { algiUzak, atesKesik, korunakta, zeminVar, zeminY } from './bolumler/zemin';
import { kisilikUret, Moral, MORAL, olumBildir, saldiriBagirisi, type Kisilik } from './kisilik';

/** Kart 05: sabit engellere çarpma yarıçapı (canlıyken carp.r ile aynı). */
const YARICAP_CARPISMA = 0.3;
import { ayar } from './ayarlar';
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import { Cubuk, donusSinirla, Hareket, HAREKET, type Yagmaci, type SaldiriHakki } from './dusman';
import { yildiz } from './kurt';
import { gorusKesilir } from './gozcu';
import { cinSesi, derinSes, savurusSesi, yaySesi, tufekSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { OkcuModel } from './okcuModel';
import { TufekciModel } from './tufekciModel';

// Adım 7.5d (Karar #53): okçu ve tüfekçi (3.3: Bölüm 4–5; düşman tüfeği destanda ✅ K L.66030).
// 4.3: mesafe korur; nişan çizgisi; tüfekte kızıl parıltı; yakın mesafede savunmasız.
// Karar #24: Akkübe'ye ok işlemez, kurşun işler. Okçu: ok can götürmez ama çarpınca Manas sarsılır, saldırısı
// kesilir; beyaz uyarı, savuşturulursa ok seker. Tüfekçi: kırmızı (kaçılır), sonra uzun doldurma: savunmasız.

type Tur = 'okcu' | 'tufekci';
/** Kart 14 (#101): tüfekçi dibine girilince 'uyari' (beyaz) → 'savur' (dipçik) → 'toparlan'. */
type Durum = 'bos' | 'farkEtti' | 'konum' | 'ger' | 'nisan' | 'doldur' | 'uyari' | 'savur' | 'toparlan' | 'sarsildi' | 'sendele' | 'duraksa' | 'olu';

const FARK_ETME = 14;
const UNLEM_SURE = 0.6;
/** m: bundan yakınsa geri çekilir. Kart 12: okçu 7 (yavaşlayan geri çekilmeyi telafi; savaş tasarımcısı). */
const YAKIN = { okcu: 7, tufekci: 8 };
const UZAK = 14; // m: bundan uzaksa yaklaşır
/** m/sn: oyuncudan yavaş (koşu 5,5). Kart 12: eski 2,4 yürüme kliplerini aşıyordu (ayak kayması); okçu 1,6 (rig + savaş
 * tasarımcısı), tüfekçi 1,4 (savaş tasarımcısının alt sınırı; klip yetmiyor, KLİP GEREKLİ). */
const HIZ = { okcu: 1.6, tufekci: 1.4 };
const OK_BEKLE = [2.2, 3.2]; // sn: oklar arası (savaş tasarımcısı: uyarıyla ~3–4 sn)
const OK_ERIM = 30; // m: ok bu kadar gidince düşer
const OK_CARPMA = 0.7; // m
const NISAN = 1.6; // sn: tüfekte nişan süresi
const KILIT = 0.3; // sn: atıştan önce nişan kilitlenir (yana kaçarsan ıskalar)
const ISABET_GENISLIK = 0.6; // m: kurşun çizgisine bu kadar yakınsa vurur
const CAN = 40;
const DENGE = 30;
const SARSILMA = 0.4;
const SENDELE = 2.5;
const CUBUK_GORUNUR = 3;
const OLUM_KAYBOL = 3;
const ALARM = 10;
/** Kart 14 (#101, savaş tasarımcısı): dipçikle itme. Uyarı ortak sürenin 0,85'i (yağmacıyla aynı, E.2); savuşturulabilir. */
const DIPCIK = { tetik: 1.6, menzil: 1.8, uyariCarpan: 0.85, vurus: 0.15, toparlan: 0.6, hasar: 12, itme: 16, bekleme: 3, savusturDenge: 25, sarsil: 1.0, one: 0.3 };

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

interface Ok { mesh: THREE.Group; hiz: THREE.Vector3; gitti: number; seker: number; isaret: THREE.Group }

export class Uzakci implements Hedef {
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private silahKol = new THREE.Group();
  private govdeMat: THREE.MeshStandardMaterial;
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = CAN;
  denge = DENGE;
  private durum: Durum = 'bos';
  private t = 0;
  private bakis = 0;
  /** Kart 11: ivmeli hareket, sınırlı dönüş. */
  private hr = new Hareket(HAREKET.uzakci, this.grup.position);
  private oncekiBakis = 0;
  private bekleSure = 1;
  /** Kart 18: ateş kesik mi (histerezis). */
  private atesKes = false;
  /** Kart 18 (savaş tasarımcısı, Parça 2 tüfekçisi): iki atış arası en az bu kadar konumda bekler (sn). Varsayılan 0: değişmez. */
  enAzBekle = 0;
  /** Kart 07: küçük kişilik farkı (yürüme hızı, atışlar arası bekleme). */
  readonly kisilik: Kisilik = kisilikUret();
  /** Kart 09 (U4): moral; arkadaşı ölünce kısa durur, düşükken atışlar arası bekleme ×1,4 (uyarı süresi değişmez). */
  readonly moral = new Moral(this, this.kisilik.cesaret);
  private duraksaSure = 0;
  private sonVurulma = -Infinity;
  private parlama = 0;
  private itme = new THREE.Vector3();
  private dusus = 0;
  private model: OkcuModel | TufekciModel | null = null;
  private fitilTasindi = false;
  private oncekiKonum = new THREE.Vector3();
  private atis = 0; // tüfek: atılan; okçu: atılan ok sayısı
  /** Kart 14: son dipçik vuruşunun anı (sn); bekleme için. */
  private sonDipcik = -Infinity;
  /** Kart 14: dipçik savuşturulunca sarsılma uzun (1 sn); öbür sarsılmalar SARSILMA. */
  private sarsilSure = SARSILMA;

  // Okçu
  private oklar: Ok[] = [];
  // Tüfekçi
  private nisanCizgi: THREE.Mesh;
  private nisanBas = new THREE.Vector3();
  private nisanYon = new THREE.Vector3();
  private fitil: THREE.Mesh;
  private namluIsigi: THREE.PointLight;
  private duman: THREE.Mesh;
  private dumanSure = 0;

  private unlem: THREE.Mesh;
  private beyaz: THREE.Group;
  private kirmiziIsaret: THREE.Mesh;
  private canCubuk = new Cubuk(0xd0453a, 0.9, 0.08);
  private dengeCubuk = new Cubuk(0xf2c85b, 0.9, 0.05);
  private cubuklar = new THREE.Group();

  constructor(
    readonly ad: string,
    readonly tur: Tur,
    private ev: { x: number; z: number },
    private sahne: THREE.Scene,
    private carpismalar: Carpisma[],
    private savas: Savas,
    private savunma: Savunma,
    private kamera: THREE.Camera,
    private yagmacilar: Yagmaci[],
    private hak: SaldiriHakki, // denetim kararı: menzilliler de 'en çok 2 saldıran' sınırına dahil
  ) {
    // Yer tutucu: hafif giysili, keçe külah. Okçu yeşilimsi, tüfekçi koyu gri (uzaktan ayırt edilsin, 3.3).
    const giysi = new THREE.MeshStandardMaterial({ color: tur === 'okcu' ? 0x4c5a3a : 0x3e3e42, roughness: 0.9 });
    this.govdeMat = new THREE.MeshStandardMaterial({ color: tur === 'okcu' ? 0x66784c : 0x58585e, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0 });
    const ten = new THREE.MeshStandardMaterial({ color: 0xb08868, roughness: 0.8 });
    const kece = new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 1 });
    const agac = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.9 });
    const demir = new THREE.MeshStandardMaterial({ color: 0x5a5d62, roughness: 0.5, metalness: 0.7 });
    const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, eb: THREE.Object3D = this.ic) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      eb.add(m);
      return m;
    };
    parca(new THREE.BoxGeometry(0.15, 0.8, 0.17), giysi, -0.1, 0.4, 0);
    parca(new THREE.BoxGeometry(0.15, 0.8, 0.17), giysi, 0.1, 0.4, 0);
    parca(new THREE.BoxGeometry(0.44, 0.62, 0.26), this.govdeMat, 0, 1.1, 0);
    parca(new THREE.SphereGeometry(0.14, 12, 10), ten, 0, 1.55, 0);
    parca(new THREE.ConeGeometry(0.16, 0.3, 12), kece, 0, 1.76, 0);
    // Silah tutan kol: yatay öne uzanır.
    this.silahKol.position.set(0, 1.3, 0.1);
    this.ic.add(this.silahKol);
    if (tur === 'okcu') {
      // Yay: dikey yay şeklinde bükülmüş ince halka parçası.
      const yay = parca(new THREE.TorusGeometry(0.55, 0.025, 6, 18, Math.PI * 0.9), agac, 0, 0, 0.45, this.silahKol);
      yay.rotation.set(0, Math.PI / 2, Math.PI / 2 + Math.PI * 0.05);
    } else {
      const namlu = parca(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 8), demir, 0, 0, 0.55, this.silahKol);
      namlu.rotation.x = Math.PI / 2;
      const kundak = parca(new THREE.BoxGeometry(0.08, 0.14, 0.45), agac, 0, -0.05, -0.05, this.silahKol);
      kundak.rotation.x = 0.15;
    }
    // Tüfek: namlu ucunda fitil parıltısı ve ışık.
    this.fitil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true }));
    this.fitil.position.set(0, 0.02, 1.22);
    this.fitil.visible = false;
    this.silahKol.add(this.fitil);
    this.namluIsigi = new THREE.PointLight(0xffb060, 0, 10);
    this.namluIsigi.position.set(0, 0, 1.3);
    this.silahKol.add(this.namluIsigi);
    this.duman = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd8d4cc, transparent: true, opacity: 0, depthWrite: false }));
    this.duman.visible = false;
    sahne.add(this.duman);
    this.grup.add(this.ic);
    // 8.4: okçu ve tüfekçinin Meshy modelleri (yağmacı gövdesi, #72).
    this.model = tur === 'okcu' ? new OkcuModel(this.ic, [...this.ic.children]) : new TufekciModel(this.ic, [...this.ic.children]);

    // Nişan çizgisi: yerde, tüfekçiden oyuncuya uzanan ince kızıl şerit (4.3).
    const cg = new THREE.PlaneGeometry(0.06, 1);
    cg.rotateX(-Math.PI / 2);
    cg.translate(0, 0.03, 0.5); // başlangıç ucunda döner
    this.nisanCizgi = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.8, depthWrite: false }));
    this.nisanCizgi.visible = false;
    this.nisanCizgi.renderOrder = 5;
    sahne.add(this.nisanCizgi);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 1.0;
    this.grup.add(this.tutamak);

    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.unlem = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.36), beyazMat);
    this.unlem.renderOrder = 11;
    const nokta = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), beyazMat);
    nokta.position.y = -0.27;
    this.unlem.add(nokta);
    this.beyaz = this.beyazHalka(beyazMat);
    this.kirmiziIsaret = new THREE.Mesh(
      new THREE.ShapeGeometry(yildiz(0.38, 0.13, 6)),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, depthTest: false, transparent: true, side: THREE.DoubleSide }),
    );
    this.kirmiziIsaret.renderOrder = 11;
    this.cubuklar.add(this.canCubuk.grup, this.dengeCubuk.grup);
    this.dengeCubuk.grup.position.y = -0.1;
    this.unlem.visible = this.beyaz.visible = this.kirmiziIsaret.visible = this.cubuklar.visible = false;
    sahne.add(this.grup, this.unlem, this.beyaz, this.kirmiziIsaret, this.cubuklar);

    this.carp = { tur: 'daire', x: ev.x, z: ev.z, r: 0.3 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    this.sifirla();
  }

  private beyazHalka(mat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    for (const m of [new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 40), mat), new THREE.Mesh(new THREE.CircleGeometry(0.12, 28), mat)]) {
      m.renderOrder = 11;
      g.add(m);
    }
    return g;
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'olu'; }
  get bitirilebilir(): boolean { return this.durum === 'sendele'; }

  sifirla(): void {
    this.hak.birak(this);
    this.hak.siradanCik(this);
    this.moral.sifirla();
    this.can = CAN;
    this.denge = DENGE;
    this.durum = 'bos';
    this.t = 0;
    this.dusus = 0;
    this.atis = 0;
    this.sonDipcik = -Infinity;
    this.sarsilSure = SARSILMA;
    this.grup.visible = true;
    this.ic.rotation.set(0, 0, 0);
    this.ic.position.set(0, 0, 0);
    this.tasi(this.ev.x, this.ev.z);
    this.bakis = 0;
    this.oncekiBakis = 0;
    this.hr.dur();
    this.carp.r = 0.3;
    this.itme.set(0, 0, 0);
    for (const o of this.oklar) { this.sahne.remove(o.mesh, o.isaret); }
    this.oklar = [];
    this.nisanCizgi.visible = this.fitil.visible = false;
  }

  durumSatiri(): string {
    const ek = this.tur === 'okcu' ? `ok ${this.atis}` : `atış ${this.atis}`;
    return `${this.ad}: can ${Math.round(this.can)}/${CAN} · denge ${Math.round(this.denge)}/${DENGE} · ${this.durum} · ${ek}`;
  }

  /** Kart 17 (savaş tasarımcısı): bölümde okçu bu dikdörtgende kalır (yamaca yürümez); deneme alanında yok. */
  capa: { x1: number; x2: number; z1: number; z2: number } | null = null;

  private tasi(x: number, z: number): void {
    // Kart 05: duvar ve kayaların içine girmez, sürtünerek kayar.
    const p = this.grup.position;
    p.x = x;
    p.z = z;
    if (this.capa) { p.x = Math.min(Math.max(p.x, this.capa.x1), this.capa.x2); p.z = Math.min(Math.max(p.z, this.capa.z1), this.capa.z2); }
    carpismaCoz(p, YARICAP_CARPISMA, statikEngeller);
    this.carp.x = p.x;
    this.carp.z = p.z;
  }

  vurul(yon: THREE.Vector2, guc: number, hasar: number, denge: number): void {
    if (!this.canli) return;
    this.can -= hasar;
    this.sonVurulma = oyunSaati() / 1000;
    this.parlama = 1;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(2 + guc);
    if (this.durum === 'bos' || this.durum === 'farkEtti') this.durumaGec('konum');
    if (this.can <= 0) { this.ol(); return; }
    if (this.durum === 'sendele') return;
    this.denge -= denge;
    if (this.denge <= 0) { this.denge = 0; this.durumaGec('sendele'); return; }
    this.durumaGec('sarsildi'); // hafif giyimli: her vuruşta nişanı bozulur
  }

  bitir(yon: THREE.Vector2): void {
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(6);
    this.ol();
  }

  /** Kart 18 (#105): bölüm peşi bıraktırır: germe/nişan kesilir, boşa geçer (çapalı, yürümez). */
  nobeteDon(): void {
    if (this.canli && (this.durum === 'farkEtti' || this.durum === 'konum' || this.durum === 'ger' || this.durum === 'nisan' || this.durum === 'duraksa')) this.durumaGec('bos');
  }

  /** Kart 18: gözcünün borusu (savaş tasarımcısı): boştaysa fark eder; ilk atış en az `gecikme` sn sonra. */
  uyandir(gecikme = 0): void {
    if (!this.canli || this.durum !== 'bos') return;
    this.durumaGec('farkEtti');
    this.boruGecikme = gecikme;
  }
  private boruGecikme = 0;

  private ol(): void {
    this.can = 0;
    this.durumaGec('olu');
    this.carp.r = 0;
    olumBildir(this); // Kart 09
  }

  private durumaGec(d: Durum): void {
    if (d !== 'ger' && d !== 'nisan' && d !== 'uyari' && d !== 'savur') this.hak.birak(this); // hak yalnız uyarı süresince tutulur
    if (d !== 'konum') this.hak.siradanCik(this);
    if (d === 'sendele') this.savunma.metin('Sendeledi! Vuruş\'a dokun', '#f2c85b');
    this.durum = d;
    this.t = 0;
    this.nisanCizgi.visible = this.fitil.visible = false;
    if (d === 'farkEtti') for (const y of this.yagmacilar) if (y.canli && y.konum.distanceTo(this.konum) <= ALARM) y.uyandir();
    if (d === 'konum') this.bekleSure = (OK_BEKLE[0] + Math.random() * (OK_BEKLE[1] - OK_BEKLE[0])) * this.kisilik.bekle * (this.moral.dusuk ? MORAL.bekleUzak : 1);
    if (d === 'konum' && this.boruGecikme > 0) { this.bekleSure += this.boruGecikme; this.boruGecikme = 0; }
    if (d === 'ger') { cinSesi(); saldiriBagirisi(this.ad); }
    if (d === 'nisan') { derinSes(); saldiriBagirisi(this.ad); }
    if (d === 'uyari') { cinSesi(); saldiriBagirisi(this.ad); }
    if (d === 'savur') savurusSesi(1);
    if (d !== 'sarsildi') this.sarsilSure = SARSILMA;
  }

  guncelle(dt: number, oyuncu: THREE.Vector3): void {
    const k = this.konum;
    const dx = oyuncu.x - k.x;
    const dz = oyuncu.z - k.z;
    const uzak = Math.hypot(dx, dz) || 1e-4;
    const oyuncuYon = Math.atan2(dx, dz);
    const sn = oyunSaati() / 1000;
    this.t += dt;

    if (this.itme.lengthSq() > 0.0001) {
      this.tasi(k.x + this.itme.x * dt, k.z + this.itme.z * dt);
      this.itme.multiplyScalar(Math.max(0, 1 - 8 * dt));
    }
    if (this.durum !== 'sendele' && this.canli && sn - this.sonVurulma > 3) this.denge = Math.min(DENGE, this.denge + 10 * dt);
    const yuz = (h: number) => { this.bakis += aciFark(oyuncuYon, this.bakis) * Math.min(1, h * dt); };
    const goruyor = !gorusKesilir(this.carpismalar, k.x, k.z, oyuncu.x, oyuncu.z) && algiUzak(this, k.y, oyuncu.y, 0) === 0; // Kart 17: uyku kapısı ve yükseklik farkı
    // Mesafe koru: yakınsa geri çekil, uzaksa yaklaş (oyuncudan yavaş; 4.3).
    const mesafeKoru = (carpan = 1) => {
      let yon = 0;
      if (uzak < YAKIN[this.tur === 'okcu' ? 'okcu' : 'tufekci']) yon = -1;
      else if (uzak > UZAK) yon = 1;
      if (yon) { const m = this.hr.yuru(dt, (dx / uzak) * yon, (dz / uzak) * yon, HIZ[this.tur === 'okcu' ? 'okcu' : 'tufekci'] * this.kisilik.hiz * carpan); this.tasi(k.x + m.x, k.z + m.z); } // Kart 11: ivmeli
      this.ic.position.y = yon ? Math.abs(Math.sin(sn * 8)) * 0.03 : 0;
    };

    // Kart 09: moral ve duraksama (yalnız konumdayken; germe/nişan gecikmez).
    this.moral.guncelle(dt, this.can / CAN);
    if (this.moral.duraksaIste > 0) {
      if (this.durum === 'konum') { this.duraksaSure = this.moral.duraksamaBasla(); this.durumaGec('duraksa'); }
      else this.moral.duraksamaVazgec();
    }

    switch (this.durum) {
      case 'duraksa':
        yuz(3);
        if (this.t >= this.duraksaSure) this.durumaGec('konum');
        break;
      case 'bos':
        if (uzak <= FARK_ETME && this.savunma.can > 0 && goruyor) this.durumaGec('farkEtti');
        break;
      case 'farkEtti':
        yuz(8);
        if (this.t >= UNLEM_SURE + this.kisilik.tepki) this.durumaGec('konum');
        break;
      case 'konum':
        // Yer tutar, sırası gelince atar.
        yuz(8);
        mesafeKoru();
        if (this.savunma.can <= 0) break;
        // Kart 14 (#101): dibine girilince dipçikle iter (nişan ve doldurma kesilmez: yalnız konumdayken).
        if (this.tur === 'tufekci' && uzak <= DIPCIK.tetik && sn - this.sonDipcik >= DIPCIK.bekleme) {
          if (this.hak.iste(this, true) && this.hak.uyariIzin(this)) { this.durumaGec('uyari'); break; } // #93: uyarılar arası ≥0,35 sn
          this.hak.siradanCik(this); this.hak.birak(this);
          break;
        }
        // Ortak hak havuzu; uzakçı 3 sn bekleyince öncelik alır (yakın dövüşçüler onu aç bırakmasın).
        this.atesKes = atesKesik(k.y, oyuncu.y, uzak, this.atesKes); // Kart 18: |Δy|>3 ve >10 m'de ateş yok (karar nişan başında)
        if (this.t >= Math.max(this.bekleSure, this.enAzBekle) && goruyor && uzak <= FARK_ETME + 4 && !this.atesKes) {
          // Kart 07: hak alınsa da önceki uyarıdan 0,35 sn geçmeden germeye/nişana başlamaz (hak tutulur, sonraki karede yine dener).
          if (this.hak.iste(this, true) && this.hak.uyariIzin(this)) this.durumaGec(this.tur === 'okcu' ? 'ger' : 'nisan');
        } else { this.hak.siradanCik(this); this.hak.birak(this); } // konumda hak tutulmaz (izin beklerken alınmış olabilir)
        break;
      case 'ger': {
        // Okçu yayını gerer: beyaz uyarı.
        yuz(8);
        const p = Math.min(1, this.t / ayar.uyariSure);
        this.silahKol.position.z = 0.1 - 0.15 * p;
        if (p >= 1) { this.okAt(oyuncu); this.silahKol.position.z = 0.1; this.durumaGec('konum'); }
        break;
      }
      case 'nisan': {
        // Tüfekçi nişan alır: yerde kızıl çizgi, namluda fitil; son 0,3 sn nişan kilitlenir.
        const kilitli = this.t >= NISAN - KILIT;
        if (!kilitli) {
          yuz(10);
          this.nisanBas.set(k.x, zeminY(k.x, k.z), k.z); // Kart 18: yükseltide çizgi yerde (deneme alanında 0)
          this.nisanYon.set(dx / uzak, 0, dz / uzak);
        }
        this.nisanCizgi.visible = this.fitil.visible = true;
        this.nisanCizgi.position.copy(this.nisanBas);
        this.nisanCizgi.rotation.y = Math.atan2(this.nisanYon.x, this.nisanYon.z);
        this.nisanCizgi.scale.set(kilitli ? 2.2 : 1, 1, 30);
        (this.nisanCizgi.material as THREE.MeshBasicMaterial).opacity = kilitli ? 0.95 : 0.35 + 0.3 * (this.t / NISAN);
        this.fitil.scale.setScalar(0.7 + 0.6 * (this.t / NISAN) + 0.25 * Math.sin(sn * 35));
        if (this.t >= NISAN) this.tufekAt(oyuncu);
        break;
      }
      case 'uyari': {
        // Dipçik uyarısı (beyaz): tüfeği geri çeker; sonunda öne atılıp dipçikle vurur.
        yuz(8);
        if (this.t >= ayar.uyariSure * DIPCIK.uyariCarpan) {
          this.sonDipcik = sn;
          const u2 = Math.max(0, uzak - DIPCIK.one);
          const sonuc = this.savunma.coz(false, u2, oyuncuYon, this.bakis, DIPCIK.hasar, `${this.ad} (dipçik)`, DIPCIK.menzil);
          this.durumaGec('savur');
          if (sonuc === 'darbe aldın') this.savunma.sek(new THREE.Vector3(dx, 0, dz), DIPCIK.itme); // ~1,6 m geri itilir
          else if (sonuc === 'savuşturdun') {
            this.parlama = 1;
            this.itme.set(-dx / uzak, 0, -dz / uzak).multiplyScalar(3);
            this.denge -= DIPCIK.savusturDenge;
            this.sonVurulma = sn;
            if (this.denge <= 0) { this.denge = 0; this.durumaGec('sendele'); }
            else { this.durumaGec('sarsildi'); this.sarsilSure = DIPCIK.sarsil; }
          }
        }
        break;
      }
      case 'savur': {
        // Öne atılma vuruş süresine yayılır (rig-animasyon: tek karede 0,3 m sıçramasın); hasar uyarının sonunda hesaplandı.
        const a = Math.min(dt, Math.max(0, DIPCIK.vurus - (this.t - dt))) / DIPCIK.vurus * DIPCIK.one;
        if (a > 0) this.tasi(k.x + Math.sin(this.bakis) * a, k.z + Math.cos(this.bakis) * a);
        if (this.t >= DIPCIK.vurus) this.durumaGec('toparlan');
        break;
      }
      case 'toparlan':
        // Vurma fırsatı; sonra geri çekilip nişana döner.
        if (this.t >= DIPCIK.toparlan) this.durumaGec('konum');
        break;
      case 'doldur':
        // Uzun doldurma: yerinden kıpırdamaz, savunmasız (4.3). Tüfeği dikip harbiyle doldurur.
        this.silahKol.rotation.x = -1.2 + Math.sin(this.t * 9) * 0.15;
        yuz(2);
        if (this.t >= ayar.tufekDoldurma) { this.silahKol.rotation.x = 0; this.durumaGec('konum'); this.bekleSure = 0.4; }
        break;
      case 'sarsildi':
        this.silahKol.rotation.x = 0;
        this.ic.rotation.x = -0.25 * Math.sin(Math.min(1, this.t / this.sarsilSure) * Math.PI);
        if (this.t >= this.sarsilSure) { this.ic.rotation.x = 0; this.durumaGec('konum'); }
        break;
      case 'sendele':
        this.ic.rotation.x = -0.3 - 0.08 * Math.sin(this.t * 6);
        if (this.t >= SENDELE) { this.ic.rotation.x = 0; this.denge = DENGE; this.durumaGec('konum'); }
        break;
      case 'olu':
        this.dusus = Math.min(1, this.dusus + dt / 0.4);
        this.ic.rotation.x = -Math.PI / 2 * this.dusus;
        this.ic.position.y = 0.15 * this.dusus;
        if (this.t >= OLUM_KAYBOL) this.grup.visible = false;
        break;
    }
    // Kart 11: yürümediği karede frenler, ölünce durur; dönüş sınırlı.
    if (this.durum === 'olu') this.hr.dur();
    else { const m = this.hr.frenle(dt); if (m.x || m.z) this.tasi(k.x + m.x, k.z + m.z); }
    this.bakis = donusSinirla(this.oncekiBakis, this.bakis, HAREKET.uzakci.donus, dt);
    this.oncekiBakis = this.bakis;
    this.ic.rotation.y = this.bakis;
    if (this.model?.hazir) {
      // Model kendi hareketiyle sarsılır, düşer; yer tutucu eğilmeleri kapatılır.
      this.ic.rotation.x = 0;
      this.ic.position.y = 0;
      const k = this.grup.position;
      const dx = k.x - this.oncekiKonum.x, dz = k.z - this.oncekiKonum.z;
      const hiz = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
      const geri = dx * Math.sin(this.bakis) + dz * Math.cos(this.bakis) < 0;
      if (this.model instanceof TufekciModel) {
        if (!this.fitilTasindi) {
          // Fitil parıltısı ve namlu ışığı modelin tüfeğine geçer (yer tutucu kol gizli).
          this.fitilTasindi = true;
          this.model.fitilYeri.add(this.fitil);
          this.fitil.position.set(0, 0, 0);
          this.model.fitilYeri.scale.setScalar(0.2);
          this.model.namluYeri.add(this.namluIsigi);
          this.namluIsigi.position.set(0, 0, 0.05);
        }
        this.model.guncelle(dt, this.durum === 'duraksa' ? 'konum' : this.durum, this.t, { nisanSure: NISAN, doldurSure: ayar.tufekDoldurma, sarsilSure: this.sarsilSure, hiz, geri, parlama: this.parlama, uyariSure: ayar.uyariSure * DIPCIK.uyariCarpan, savurSure: DIPCIK.vurus, toparlanSure: DIPCIK.toparlan });
      } else {
        this.model.guncelle(dt, this.durum === 'duraksa' || this.durum === 'uyari' || this.durum === 'savur' || this.durum === 'toparlan' ? 'konum' : this.durum, this.t, { uyariSure: ayar.uyariSure, sarsilSure: SARSILMA, hiz, geri, parlama: this.parlama });
      }
    }
    this.oncekiKonum.copy(this.grup.position);

    this.oklariGuncelle(dt, oyuncu);
    // Namlu ışığı ve duman sönümlenir.
    this.namluIsigi.intensity = Math.max(0, this.namluIsigi.intensity - 400 * dt);
    if (this.dumanSure > 0) {
      this.dumanSure -= dt;
      const p = 1 - this.dumanSure / 1.5;
      this.duman.scale.setScalar(0.5 + 2 * p);
      this.duman.position.y += 0.4 * dt;
      (this.duman.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - p);
      if (this.dumanSure <= 0) this.duman.visible = false;
    }
    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.6;
    this.isaretler(sn);
  }

  private okAt(oyuncu: THREE.Vector3): void {
    yaySesi();
    this.atis++;
    const bas = new THREE.Vector3(this.konum.x + Math.sin(this.bakis) * 0.5, this.konum.y + 1.3, this.konum.z + Math.cos(this.bakis) * 0.5);
    const hedef = new THREE.Vector3(oyuncu.x, oyuncu.y + 1.1, oyuncu.z); // bırakıldığı andaki yere (yürüyerek yana çıkılırsa ıskalar)
    const hiz = hedef.sub(bas).normalize().multiplyScalar(ayar.okHiz);
    const mesh = new THREE.Group();
    const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 5), new THREE.MeshStandardMaterial({ color: 0x8a6a3a }));
    sap.rotation.x = Math.PI / 2;
    const uc = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0x777b80, metalness: 0.7 }));
    uc.rotation.x = Math.PI / 2;
    uc.position.z = 0.42;
    mesh.add(sap, uc);
    mesh.position.copy(bas);
    mesh.lookAt(bas.clone().add(hiz));
    const isaret = this.beyazHalka(new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide }));
    isaret.scale.setScalar(0.5);
    this.sahne.add(mesh, isaret);
    this.oklar.push({ mesh, hiz, gitti: 0, seker: 0, isaret });
  }

  private oklariGuncelle(dt: number, oyuncu: THREE.Vector3): void {
    for (let i = this.oklar.length - 1; i >= 0; i--) {
      const o = this.oklar[i];
      if (o.seker > 0) {
        // Savuşturulan ya da Akkübe'den seken ok: yukarı savrulur, döner, düşer.
        o.seker -= dt;
        o.hiz.y -= 12 * dt;
        o.mesh.position.addScaledVector(o.hiz, dt);
        o.mesh.rotation.x += 14 * dt;
        if (o.seker <= 0 || o.mesh.position.y < zeminY(o.mesh.position.x, o.mesh.position.z)) { this.sahne.remove(o.mesh, o.isaret); this.oklar.splice(i, 1); }
        continue;
      }
      const adim = o.hiz.length() * dt;
      o.mesh.position.addScaledVector(o.hiz, dt);
      o.gitti += adim;
      const p = o.mesh.position;
      const yatay = Math.hypot(p.x - oyuncu.x, p.z - oyuncu.z);
      // Okun üstünde beyaz uyarı: yaklaştıkça büyür (savuşturma zamanı; Karar #35).
      const kalan = yatay / Math.max(1, ayar.okHiz);
      const ilerleme = THREE.MathUtils.clamp(1 - kalan / 0.6, 0, 1);
      o.isaret.position.set(p.x, p.y + 0.45, p.z);
      o.isaret.quaternion.copy(this.kamera.quaternion);
      o.isaret.scale.setScalar(0.45 + 0.4 * ilerleme);
      uyariOklari.bildir(p, false, ilerleme);
      if (yatay < OK_CARPMA && this.savunma.can > 0) {
        const gelis = Math.atan2(oyuncu.x - p.x, oyuncu.z - p.z);
        const sonuc = this.savunma.coz(false, 0, gelis, gelis, 0, `${this.ad} (ok)`, 1, true);
        if (sonuc === 'kaçtın') continue; // içinden geçer
        // Seker: geldiği yöne ve yukarı.
        o.hiz.set(-o.hiz.x * 0.25, 5, -o.hiz.z * 0.25);
        o.seker = 0.8;
        o.isaret.visible = false;
        continue;
      }
      if (o.gitti > OK_ERIM || (zeminVar() && (p.y < zeminY(p.x, p.z) || korunakta(p.x, p.z))) || gorusKesilir(this.carpismalar, p.x - o.hiz.x * dt, p.z - o.hiz.z * dt, p.x, p.z)) {
        this.sahne.remove(o.mesh, o.isaret);
        this.oklar.splice(i, 1);
      }
    }
  }

  private tufekAt(oyuncu: THREE.Vector3): void {
    tufekSesi();
    this.atis++;
    this.namluIsigi.intensity = 60;
    const namlu = new THREE.Vector3();
    this.namluIsigi.getWorldPosition(namlu);
    // Kart 15: yer tutucu gri küre yerine atlaslı barut dumanı (namlu ucunda, atış yönünde).
    efekt.cikar('namluDuman', namlu, Math.atan2(this.nisanYon.x, this.nisanYon.z));
    this.savas.etki(0, 0.15); // uzaktan gelen gümbürtü
    // Kilitli çizgiye göre: oyuncu çizgiden yana çıktıysa ıskalar.
    const rx = oyuncu.x - this.nisanBas.x;
    const rz = oyuncu.z - this.nisanBas.z;
    const boy = rx * this.nisanYon.x + rz * this.nisanYon.z;
    const yan = Math.abs(rx * this.nisanYon.z - rz * this.nisanYon.x);
    const engel = gorusKesilir(this.carpismalar, this.nisanBas.x, this.nisanBas.z, oyuncu.x, oyuncu.z);
    if (boy > 0 && boy < 40 && yan < ISABET_GENISLIK && !engel) {
      const gelis = Math.atan2(rx, rz);
      this.savunma.coz(true, 0, gelis, gelis, ayar.tufekHasar, `${this.ad} (kurşun)`, 1);
    } else {
      this.savunma.metin('Iskaladı', '#d9d2c3');
    }
    this.durumaGec('doldur');
  }

  private isaretler(sn: number): void {
    const p = this.konum;
    const q = this.kamera.quaternion;
    this.unlem.visible = this.durum === 'farkEtti';
    if (this.unlem.visible) {
      this.unlem.position.set(p.x, p.y + 2.35, p.z);
      this.unlem.quaternion.copy(q);
    }
    this.beyaz.visible = this.durum === 'ger' || this.durum === 'uyari';
    this.kirmiziIsaret.visible = this.durum === 'nisan';
    const o = this.durum === 'ger' ? Math.min(1, this.t / ayar.uyariSure) : this.durum === 'uyari' ? Math.min(1, this.t / (ayar.uyariSure * DIPCIK.uyariCarpan)) : Math.min(1, this.t / NISAN);
    if (this.beyaz.visible || this.kirmiziIsaret.visible) {
      const isaret = this.beyaz.visible ? this.beyaz : this.kirmiziIsaret;
      isaret.position.set(p.x, p.y + 2.75, p.z);
      isaret.quaternion.copy(q);
      isaret.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      if (this.kirmiziIsaret.visible) uyariOklari.bildir(p, true, o); // okun kenar oku okun kendisinden gelir
      else if (this.durum === 'uyari') uyariOklari.bildir(p, false, o);
    }
    this.cubuklar.visible = this.canli && (this.savas.hedef === this || sn - this.sonVurulma < CUBUK_GORUNUR);
    if (this.cubuklar.visible) {
      this.cubuklar.position.set(p.x, p.y + 2.05, p.z);
      this.cubuklar.quaternion.copy(q);
      this.canCubuk.oran(this.can / CAN);
      this.dengeCubuk.oran(this.denge / DENGE);
    }
  }
}
