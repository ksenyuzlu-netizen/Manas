import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import type { Carpisma } from './sahne';
import { carpismaCoz, statikEngeller } from './carpisma';
import { algiUzak } from './bolumler/zemin';
import { kisilikUret, Moral, MORAL, olumBildir, saldiriBagirisi, TakilmaOlcer, type Kisilik } from './kisilik';

/** Kart 05: sabit engellere çarpma yarıçapı (canlıyken carp.r ile aynı). */
const YARICAP_CARPISMA = 0.4;
import { ayar } from './ayarlar';
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import { Cubuk, Hareket, HAREKET, SERT_FREN, type SaldiriHakki, type Yagmaci } from './dusman';
import { yildiz } from './kurt';
import { cinSesi, derinSes, savurusSesi, kalkanKirildiSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { KalkanliModel } from './kalkanliModel';

// Adım 7.5c (Karar #51): kalkanlı mızrakçı (3.3: Bölüm 3–5). 4.3: "ağır adımlarla yürür; mızrağı geri çeker,
// delici saldırıda kızıl parıltı; uzun menzilli dürtme; ağır vuruş kalkanı kırar ya da arkasına dolanılır."
// Önden gelen hafif vuruşları kalkan tutar (Manas geri seker). 2 ağır vuruş kalkanı kırar; ya da yavaş
// döndüğü için yuvarlanıp arkasına geçilir. Kalkan oyuncuya verilmez (4.1); yalnız düşmanda.
// Tarih: bozkırda yuvarlak deri ya da demir kalkan, nayza (mızrak). Halk izi yok (Karar #11).

const FARK_ETME = 10;
const UNLEM_SURE = 0.7;
const YURUME = 1.6; // m/sn: ağır adımlar
const DONUS = 1.6; // rad/sn: ~90°/sn, yuvarlanınca arkası açılır
const KALKAN_ACI = (70 * Math.PI) / 180; // bu açı içinden gelen vuruşu kalkan tutar
const DURMA_MESAFE = 3.4;
const ITME_MESAFE = 2.2; // bundan yakınsa kalkanla iter (beyaz), uzaksa mızrakla dürter (kırmızı)
const ITME_MENZIL = 2.5;
const DURTME_MENZIL = 4.4;
const ITME_HASAR = 12;
const DURTME_HASAR = 22;
const SALDIRI = 0.18;
const TOPARLAN = 1.0; // kalkan yana açılır: vurma fırsatı
const SARSILMA = 0.4;
const SENDELE = 2.5;
const KALKAN_KIRIK_SENDELE = 2.0;
const KALKAN_DAYANIK = 100;
const AGIR_KALKAN = 50; // 2 ağır vuruş kırar
const HAFIF_KALKAN = 6;
const SAVUSTURMA_DENGE = 30;
const CAN = 90;
const DENGE = 80;
const CUBUK_GORUNUR = 3;
const OLUM_KAYBOL = 3;
const ALARM = 8;

type Durum = 'bos' | 'don' | 'farkEtti' | 'yaklas' | 'bekle' | 'uyari' | 'saldir' | 'toparlan' | 'sarsildi' | 'sendele' | 'duraksa' | 'olu';

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

export class Kalkanli implements Hedef {
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private kalkanKol = new THREE.Group();
  private mizrakKol = new THREE.Group();
  private kalkan: THREE.Object3D;
  private kalkanMat: THREE.MeshStandardMaterial;
  private kalkanBas = new THREE.Quaternion(); // kırılınca düşmeye başladığı duruş
  private kalkanYatik = new THREE.Quaternion(); // yerde yatık duruş
  private model: KalkanliModel;
  /** Kart 07: küçük kişilik farkı (adım hızı, bekleme, durduğu mesafe). */
  readonly kisilik: Kisilik = kisilikUret();
  private takilma = new TakilmaOlcer();
  /** Kart 09 (U4): moral; arkadaşı ölünce kısa durur, düşükken bekleme halkası büyür ve bir süre hak istemez. Kaçmaz. */
  readonly moral = new Moral(this, this.kisilik.cesaret);
  private duraksaSure = 0;
  private oncekiDusuk = false;
  private cekil = 0; // sn: düşük morale geçince bu süre hak istemez (geri çekilir)
  private dolan = 0; // sn: takılınca yana dolanma süresi (hak istemez)
  private dolanYon = 1;
  private modelKuruldu = false;
  private oncekiKonum = new THREE.Vector3();
  private oncekiBakis = 0;
  private uc: THREE.Mesh; // mızrak ucundaki kızıl parıltı
  private govdeMat: THREE.MeshStandardMaterial;
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = CAN;
  denge = DENGE;
  kalkanDayanik = KALKAN_DAYANIK;
  private durum: Durum = 'bos';
  private t = 0;
  private bakis = 0;
  /** Kart 11: ivmeli yürüyüş (dönüşü zaten ~92°/sn ile sınırlı). */
  private hr = new Hareket(HAREKET.kalkanli, this.grup.position);
  private kirmizi = false;
  private bekleSure = 0.5;
  private sonVurulma = -Infinity;
  private parlama = 0;
  private kalkanParlama = 0;
  private itme = new THREE.Vector3();
  private dusus = 0;
  private kalkanDusus = -1; // ≥0: kalkan düşüyor

  private unlem: THREE.Mesh;
  private beyaz: THREE.Group;
  private kirmiziIsaret: THREE.Mesh;
  private canCubuk = new Cubuk(0xd0453a, 1.0, 0.08);
  private dengeCubuk = new Cubuk(0xf2c85b, 1.0, 0.05);
  private kalkanCubuk = new Cubuk(0xb8c2cc, 1.0, 0.05);
  private cubuklar = new THREE.Group();

  constructor(
    readonly ad: string,
    private ev: { x: number; z: number },
    private sahne: THREE.Scene,
    carpismalar: Carpisma[],
    private savas: Savas,
    private savunma: Savunma,
    private kamera: THREE.Camera,
    private hak: SaldiriHakki,
    private yagmacilar: Yagmaci[],
  ) {
    // Yer tutucu: iri gövde, koyu kızılkahve kaftan, sivri demir börk, yuvarlak deri kalkan, uzun mızrak. ~1,9 m.
    const kaftan = new THREE.MeshStandardMaterial({ color: 0x4e3a30, roughness: 0.9 });
    this.govdeMat = new THREE.MeshStandardMaterial({ color: 0x6a4a3a, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0 });
    const ten = new THREE.MeshStandardMaterial({ color: 0xb08868, roughness: 0.8 });
    const demir = new THREE.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.4, metalness: 0.8 });
    const agac = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.9 });
    const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, eb: THREE.Object3D = this.ic) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      eb.add(m);
      return m;
    };
    parca(new THREE.BoxGeometry(0.19, 0.85, 0.21), kaftan, -0.13, 0.42, 0);
    parca(new THREE.BoxGeometry(0.19, 0.85, 0.21), kaftan, 0.13, 0.42, 0);
    parca(new THREE.BoxGeometry(0.62, 0.75, 0.36), this.govdeMat, 0, 1.22, 0);
    parca(new THREE.SphereGeometry(0.16, 12, 10), ten, 0, 1.73, 0);
    parca(new THREE.ConeGeometry(0.19, 0.34, 12), demir, 0, 1.95, 0);
    // Sol kol + kalkan (önde, göğüs hizasında).
    parca(new THREE.BoxGeometry(0.15, 0.55, 0.16), this.govdeMat, 0, -0.25, 0, this.kalkanKol);
    this.kalkanMat = new THREE.MeshStandardMaterial({ color: 0x7a5530, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0 });
    this.kalkan = parca(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 24), this.kalkanMat, 0.1, -0.35, 0.3, this.kalkanKol);
    this.kalkan.rotation.x = Math.PI / 2;
    parca(new THREE.SphereGeometry(0.09, 10, 8), demir, 0, 0, 0.05, this.kalkan); // kalkan göbeği
    this.kalkanKol.position.set(-0.4, 1.5, 0.05);
    this.ic.add(this.kalkanKol);
    // Sağ kol + mızrak (2,3 m; ucu ileri).
    parca(new THREE.BoxGeometry(0.15, 0.55, 0.16), this.govdeMat, 0, -0.25, 0, this.mizrakKol);
    const sap = parca(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 8), agac, 0, -0.5, 0.45, this.mizrakKol);
    sap.rotation.x = Math.PI / 2;
    const temren = parca(new THREE.ConeGeometry(0.05, 0.25, 8), demir, 0, -0.5, 1.7, this.mizrakKol);
    temren.rotation.x = Math.PI / 2;
    this.uc = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.9 }));
    this.uc.position.set(0, -0.5, 1.8);
    this.uc.visible = false;
    this.mizrakKol.add(this.uc);
    this.mizrakKol.position.set(0.4, 1.5, 0);
    this.ic.add(this.mizrakKol);
    this.grup.add(this.ic);
    // 8.4: Meshy modeli (yağmacı gövdesi, #72); hazır olunca yer tutucu gizlenir.
    this.model = new KalkanliModel(this.ic, [...this.ic.children]);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 1.0;
    this.grup.add(this.tutamak);

    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.unlem = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.36), beyazMat);
    this.unlem.renderOrder = 11;
    const nokta = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), beyazMat);
    nokta.position.y = -0.27;
    this.unlem.add(nokta);
    this.beyaz = new THREE.Group();
    for (const m of [new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 40), beyazMat), new THREE.Mesh(new THREE.CircleGeometry(0.12, 28), beyazMat)]) {
      m.renderOrder = 11;
      this.beyaz.add(m);
    }
    this.kirmiziIsaret = new THREE.Mesh(
      new THREE.ShapeGeometry(yildiz(0.38, 0.13, 6)),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, depthTest: false, transparent: true, side: THREE.DoubleSide }),
    );
    this.kirmiziIsaret.renderOrder = 11;
    this.cubuklar.add(this.canCubuk.grup, this.dengeCubuk.grup, this.kalkanCubuk.grup);
    this.dengeCubuk.grup.position.y = -0.1;
    this.kalkanCubuk.grup.position.y = -0.18;
    this.unlem.visible = this.beyaz.visible = this.kirmiziIsaret.visible = this.cubuklar.visible = false;
    sahne.add(this.grup, this.unlem, this.beyaz, this.kirmiziIsaret, this.cubuklar);

    this.carp = { tur: 'daire', x: ev.x, z: ev.z, r: 0.4 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'olu'; }
  get bitirilebilir(): boolean { return this.durum === 'sendele'; }
  get kalkanVar(): boolean { return this.kalkanDayanik > 0; }

  sifirla(): void {
    this.dolan = 0;
    this.can = CAN;
    this.denge = DENGE;
    this.kalkanDayanik = KALKAN_DAYANIK;
    this.durum = 'bos';
    this.t = 0;
    this.dusus = 0;
    this.kalkanDusus = -1;
    // Kalkanı koluna geri tak.
    if (this.modelKuruldu) this.model.kalkanTak();
    else if (this.kalkan.parent !== this.kalkanKol) {
      this.kalkan.removeFromParent();
      this.kalkanKol.add(this.kalkan);
      this.kalkan.position.set(0.1, -0.35, 0.3);
      this.kalkan.rotation.set(Math.PI / 2, 0, 0);
    }
    this.kalkan.visible = true;
    this.grup.visible = true;
    this.ic.rotation.set(0, 0, 0);
    this.ic.position.set(0, 0, 0);
    this.kalkanKol.rotation.set(0, 0, 0);
    this.mizrakKol.rotation.set(0, 0, 0);
    this.tasi(this.ev.x, this.ev.z);
    this.bakis = 0;
    this.hr.dur();
    this.carp.r = 0.4;
    this.itme.set(0, 0, 0);
    this.hak.birak(this);
    this.moral.sifirla();
    this.oncekiDusuk = false;
    this.cekil = 0;
  }

  durumSatiri(): string {
    return `${this.ad}: can ${Math.round(this.can)}/${CAN} · denge ${Math.round(this.denge)}/${DENGE} · kalkan ${this.kalkanVar ? Math.round(this.kalkanDayanik) + '%' : 'kırık'} · ${this.durum}`;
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

  /** Kalkan önde ve kaldırılmışsa vuruşu tutar (saldırırken ve toparlanırken açık, sendelerken düşük). */
  private kalkanTutar(yon: THREE.Vector2): boolean {
    if (!this.kalkanVar) return false;
    if (this.durum === 'saldir' || this.durum === 'toparlan' || this.durum === 'sendele' || this.durum === 'sarsildi') return false;
    const gelis = Math.atan2(-yon.x, -yon.y); // vuruşun geldiği yön (benden saldırana)
    return Math.abs(aciFark(gelis, this.bakis)) < KALKAN_ACI;
  }

  vurul(yon: THREE.Vector2, guc: number, hasar: number, denge: number, agir = false): void | 'kalkan' {
    if (!this.canli) return;
    if (this.durum === 'bos' || this.durum === 'farkEtti') this.durumaGec('yaklas');
    if (this.kalkanTutar(yon)) {
      this.kalkanParlama = 1;
      this.kalkanDayanik -= agir ? (guc >= 3 ? AGIR_KALKAN * 1.2 : AGIR_KALKAN) : HAFIF_KALKAN;
      this.sonVurulma = oyunSaati() / 1000;
      if (this.kalkanDayanik <= 0) {
        this.kalkanKir(yon);
        return; // kırılan vuruş geçer sayılır (hasarsız ama tok değil)
      }
      // Manas geri seker (ağırda daha az: kalkanı zorladı).
      this.savunma.sek(new THREE.Vector3(-yon.x, 0, -yon.y), agir ? 2.5 : 4);
      if (agir) this.itme.set(yon.x, 0, yon.y).multiplyScalar(1.2);
      return 'kalkan';
    }
    this.can -= hasar;
    this.sonVurulma = oyunSaati() / 1000;
    this.parlama = 1;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(0.6 + guc * 0.4); // ağır: az savrulur
    if (this.can <= 0) { this.ol(); return; }
    if (this.durum === 'sendele') return;
    this.denge -= denge;
    if (this.denge <= 0) { this.denge = 0; this.durumaGec('sendele'); return; }
    // 4.2: ağırlar her vuruşta sarsılmaz; yalnız ağır vuruş ya da uyarıdayken arkadan vurulursa.
    if (agir || this.durum === 'uyari') this.durumaGec('sarsildi');
  }

  private kalkanKir(yon: THREE.Vector2): void {
    this.kalkanDayanik = 0;
    kalkanKirildiSesi();
    this.savas.etki(0.15, 0.6);
    // Kalkan kolundan düşer: sahneye alınıp yere devrilir.
    const dunya = new THREE.Vector3();
    this.kalkan.getWorldPosition(dunya);
    this.kalkan.getWorldQuaternion(this.kalkanBas);
    this.kalkan.removeFromParent();
    this.kalkan.quaternion.copy(this.kalkanBas);
    this.sahne.add(this.kalkan);
    this.kalkan.position.copy(dunya);
    this.kalkanDusus = 0;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(2.5);
    this.durumaGec('sendele');
    this.t = SENDELE - KALKAN_KIRIK_SENDELE; // kırılınca 2 sn sendeler
    this.savunma.metin('Kalkan kırıldı! Vuruş\'a dokun', '#f2c85b');
  }

  /** Kart 18 (#105): bölüm peşi bıraktırır (balbal düzlüğü, bölge dışı). Sendeleyen/sarsılan o hâldeyken dönmez. */
  nobeteDon(): void {
    if (this.canli && (this.durum === 'farkEtti' || this.durum === 'yaklas' || this.durum === 'bekle' || this.durum === 'duraksa')) this.durumaGec('don');
  }

  bitir(yon: THREE.Vector2): void {
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(5);
    this.ol();
  }

  private ol(): void {
    this.can = 0;
    this.durumaGec('olu');
    this.carp.r = 0;
    olumBildir(this); // Kart 09
  }

  private durumaGec(d: Durum): void {
    if (d !== 'bekle' && d !== 'uyari' && d !== 'saldir' && d !== 'toparlan' && d !== 'yaklas') this.hak.birak(this);
    if (d === 'sendele') this.savunma.metin('Sendeledi! Vuruş\'a dokun', '#f2c85b');
    this.durum = d;
    this.t = 0;
    if (d === 'farkEtti') for (const y of this.yagmacilar) if (y.canli && y.konum.distanceTo(this.konum) <= ALARM) y.uyandir();
    if (d === 'bekle') this.bekleSure = (0.4 + Math.random() * 0.6) * this.kisilik.bekle * (this.moral.dusuk ? MORAL.bekle : 1);
    if (d === 'yaklas') this.takilma.sifirla();
    if (d === 'uyari') { if (this.kirmizi) derinSes(); else cinSesi(); saldiriBagirisi(this.ad); }
    if (d === 'saldir') savurusSesi(this.kirmizi ? 2 : 1);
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
    // Yavaş döner: arkasına yuvarlanan oyuncuya hemen yetişemez.
    const yuz = (carpan = 1) => {
      const f = aciFark(oyuncuYon, this.bakis);
      this.bakis += Math.sign(f) * Math.min(Math.abs(f), DONUS * carpan * dt);
    };
    let kalkanYuksek = this.kalkanVar;
    let yuruyor = false;
    // Kart 09: moral ve duraksama (yalnız yaklaş/bekle; uyarı gecikmez), hak bırakılır.
    this.moral.guncelle(dt, this.can / CAN);
    if (this.moral.duraksaIste > 0) {
      if (this.durum === 'yaklas' || this.durum === 'bekle') {
        this.duraksaSure = this.moral.duraksamaBasla();
        this.durumaGec('duraksa');
      } else this.moral.duraksamaVazgec();
    }
    const dusuk = this.moral.dusuk;
    if (dusuk && !this.oncekiDusuk) {
      this.cekil = 1.5;
      if (this.durum === 'bekle') this.durumaGec('yaklas');
      this.hak.birak(this);
    }
    this.oncekiDusuk = dusuk;
    this.cekil = Math.max(0, this.cekil - dt);
    const cemberEk = dusuk ? MORAL.cember : 0;

    switch (this.durum) {
      case 'bos':
        if (algiUzak(this, this.konum.y, oyuncu.y, uzak) <= FARK_ETME && this.savunma.can > 0) this.durumaGec('farkEtti'); // Kart 17: uyku kapısı
        break;
      case 'don': {
        // Kart 18 (#105): peşi bıraktı; son görülen yere bakmadan yürüyerek nöbet yerine döner (can korunur).
        const ex = this.ev.x - k.x, ez = this.ev.z - k.z, e = Math.hypot(ex, ez);
        if (e < 0.4) { this.durumaGec('bos'); break; }
        this.bakis += aciFark(Math.atan2(ex, ez), this.bakis) * Math.min(1, 4 * dt);
        const m = this.hr.yuru(dt, ex / e, ez / e, YURUME * this.kisilik.hiz, e);
        this.tasi(k.x + m.x, k.z + m.z);
        yuruyor = true;
        break;
      }
      case 'farkEtti':
        yuz();
        if (this.t >= UNLEM_SURE + this.kisilik.tepki) this.durumaGec('yaklas');
        break;
      case 'yaklas': {
        yuz();
        if (this.savunma.can <= 0) { this.durumaGec('bos'); break; }
        if (this.dolan > 0) {
          // Kart 07: takıldı; yana dönüp birkaç adım dolanır, bu sırada hak istemez.
          this.dolan -= dt;
          const f = aciFark(oyuncuYon + this.dolanYon * Math.PI / 2, this.bakis);
          this.bakis += Math.sign(f) * Math.min(Math.abs(f), DONUS * 2 * dt);
          if (Math.abs(f) < 0.6) {
            const m = this.hr.yuru(dt, Math.sin(this.bakis), Math.cos(this.bakis), YURUME * this.kisilik.hiz);
            this.tasi(k.x + m.x, k.z + m.z);
            yuruyor = true;
          }
          if (this.dolan <= 0) this.takilma.sifirla();
          break;
        }
        const hakli = this.cekil <= 0 && this.hak.iste(this);
        const hedef = hakli ? DURMA_MESAFE : 4.6 + this.kisilik.cember + cemberEk;
        if (uzak > hedef + 0.1 && Math.abs(aciFark(oyuncuYon, this.bakis)) < 0.6) {
          // Yalnız baktığı yöne doğru yürür (yan yan kaymaz): ağır ve dönmesi yavaş. Kart 11: ivme + arrive.
          const m = this.hr.yuru(dt, Math.sin(this.bakis), Math.cos(this.bakis), YURUME * this.kisilik.hiz, uzak - hedef);
          const adim = Math.hypot(m.x, m.z);
          this.tasi(k.x + m.x, k.z + m.z);
          yuruyor = true;
          // Kart 07: hak sahibi duvara takılıp 1,5 sn yaklaşamazsa hakkı bırakır, yana dolanır.
          if (hakli && this.takilma.guncelle(dt, adim, uzak - Math.hypot(oyuncu.x - k.x, oyuncu.z - k.z))) {
            this.hak.birak(this);
            this.dolan = 1.5;
            this.dolanYon = this.kisilik.aci < 0 ? -1 : 1;
          }
        } else if (hakli) this.durumaGec('bekle');
        else if (uzak < hedef - 0.8) {
          const m = this.hr.yuru(dt, -dx / uzak, -dz / uzak, YURUME * 0.6, uzak); // sırası yoksa geri çekilir
          this.tasi(k.x + m.x, k.z + m.z);
        }
        break;
      }
      case 'bekle':
        yuz();
        if (uzak > DURTME_MENZIL + 0.5) { this.durumaGec('yaklas'); break; }
        if (!this.hak.iste(this)) { this.durumaGec('yaklas'); break; }
        if (this.t >= this.bekleSure && this.hak.uyariIzin(this)) { // Kart 07: iki uyarı arası ≥0,35 sn
          this.kirmizi = uzak > ITME_MESAFE;
          this.durumaGec('uyari');
        }
        break;
      case 'uyari': {
        yuz(0.8);
        const sure = ayar.uyariSure * (this.kirmizi ? 1.15 : 0.9);
        const p = Math.min(1, this.t / sure);
        if (this.kirmizi) {
          // Mızrağı geri çeker; ucunda kızıl parıltı.
          this.mizrakKol.position.z = -0.45 * p;
          this.uc.visible = true;
          this.uc.scale.setScalar(0.6 + 0.8 * p + 0.2 * Math.sin(sn * 30));
        } else {
          this.kalkanKol.rotation.y = -0.4 * p; // kalkanı yana çekip hazırlanır
        }
        if (p >= 1) {
          const menzil = this.kirmizi ? DURTME_MENZIL : ITME_MENZIL;
          const sonuc = this.savunma.coz(this.kirmizi, uzak, oyuncuYon, this.bakis,
            this.kirmizi ? DURTME_HASAR : ITME_HASAR, this.ad, menzil);
          this.durumaGec('saldir');
          if (sonuc === 'savuşturdun') {
            this.parlama = 1;
            this.denge -= SAVUSTURMA_DENGE;
            this.sonVurulma = sn;
            this.itme.set(-dx / uzak, 0, -dz / uzak).multiplyScalar(2.5);
            if (this.denge <= 0) { this.denge = 0; this.durumaGec('sendele'); } else this.durumaGec('sarsildi');
          }
        }
        break;
      }
      case 'saldir': {
        const p = Math.min(1, this.t / SALDIRI);
        if (this.kirmizi) this.mizrakKol.position.z = THREE.MathUtils.lerp(-0.45, 0.9, p);
        else { this.kalkanKol.rotation.y = THREE.MathUtils.lerp(-0.4, 0.2, p); this.kalkanKol.position.z = 0.05 + 0.4 * Math.sin(p * Math.PI); }
        if (p >= 1) this.durumaGec('toparlan');
        break;
      }
      case 'toparlan':
        // Kalkan yana açık: önden de vurulabilir (4.3 zayıf nokta).
        kalkanYuksek = false;
        this.uc.visible = false;
        this.mizrakKol.position.z += (0 - this.mizrakKol.position.z) * Math.min(1, 4 * dt);
        this.kalkanKol.rotation.y += (0.7 - this.kalkanKol.rotation.y) * Math.min(1, 6 * dt);
        this.kalkanKol.position.z += (0.05 - this.kalkanKol.position.z) * Math.min(1, 6 * dt);
        if (this.t >= TOPARLAN) { this.hak.birak(this); this.durumaGec('yaklas'); }
        break;
      case 'sarsildi':
        this.uc.visible = false;
        this.ic.rotation.x = -0.2 * Math.sin(Math.min(1, this.t / SARSILMA) * Math.PI);
        if (this.t >= SARSILMA) { this.ic.rotation.x = 0; this.durumaGec('yaklas'); }
        break;
      case 'duraksa':
        // Kart 09: arkadaşı öldü; yerinde kısa durur (kalkan yukarıda), sonra yeniden yaklaşır.
        yuz(0.5);
        if (this.t >= this.duraksaSure) this.durumaGec('yaklas');
        break;
      case 'sendele':
        kalkanYuksek = false;
        this.uc.visible = false;
        this.ic.rotation.x = -0.28 - 0.08 * Math.sin(this.t * 6);
        if (this.t >= SENDELE) {
          this.ic.rotation.x = 0;
          this.denge = DENGE;
          this.durumaGec('yaklas');
        }
        break;
      case 'olu':
        this.uc.visible = false;
        this.dusus = Math.min(1, this.dusus + dt / 0.5);
        this.ic.rotation.x = -Math.PI / 2 * this.dusus;
        this.ic.position.y = 0.15 * this.dusus;
        if (this.t >= OLUM_KAYBOL) { this.grup.visible = false; this.kalkan.visible = false; }
        break;
    }
    if (this.durum !== 'uyari' && this.durum !== 'saldir' && this.durum !== 'toparlan') {
      // Kalkan göğüste, mızrak dik.
      this.kalkanKol.rotation.y += (0 - this.kalkanKol.rotation.y) * Math.min(1, 6 * dt);
      this.mizrakKol.position.z += (0 - this.mizrakKol.position.z) * Math.min(1, 6 * dt);
    }
    this.kalkanKol.rotation.x = kalkanYuksek ? 0 : 0.5; // açıkken aşağı iner
    this.ic.position.y = yuruyor ? Math.abs(Math.sin(sn * 5)) * 0.04 : this.durum === 'olu' ? this.ic.position.y : 0;
    // Kart 11: yürümediği karede frenler (uyarıda sert), ölünce durur.
    if (this.durum === 'olu') this.hr.dur();
    else {
      const m = this.hr.frenle(dt, this.durum === 'uyari' || this.durum === 'saldir' ? SERT_FREN : HAREKET.kalkanli.fren);
      if (m.x || m.z) this.tasi(k.x + m.x, k.z + m.z);
    }
    this.ic.rotation.y = this.bakis;
    this.modeliGuncelle(dt, kalkanYuksek);

    // Kırılan kalkan yere düşer.
    if (this.kalkanDusus >= 0 && this.kalkanDusus < 1) {
      this.kalkanDusus = Math.min(1, this.kalkanDusus + dt / 0.5);
      this.kalkan.position.y = Math.max(0.05, this.kalkan.position.y - 3 * dt);
      this.kalkan.quaternion.slerpQuaternions(this.kalkanBas, this.kalkanYatik, this.kalkanDusus);
    }

    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.6;
    this.kalkanParlama = Math.max(0, this.kalkanParlama - dt / 0.1);
    this.kalkanMat.emissiveIntensity = this.kalkanParlama * 0.8; // kıvılcım yerine kısa parlama
    this.isaretler(sn);
  }

  /** Meshy modeli: yer tutucu eğilmeleri kapatılır, kalkan ve mızrak ucu modele geçer. */
  private modeliGuncelle(dt: number, kalkanYuksek: boolean): void {
    const m = this.model;
    if (!m.hazir) { this.oncekiKonum.copy(this.grup.position); this.oncekiBakis = this.bakis; return; }
    if (!this.modelKuruldu) {
      this.modelKuruldu = true;
      m.ucYeri.add(this.uc);
      this.uc.position.set(0, 0, 0.05);
      this.uc.scale.setScalar(0.5);
      if (this.kalkanVar) {
        this.kalkan.removeFromParent();
        this.kalkan = m.kalkan;
        this.kalkanMat = m.kalkanMat;
        this.kalkanYatik.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
      } else m.kalkan.visible = false;
    }
    this.ic.rotation.x = 0;
    this.ic.position.y = 0;
    const k = this.grup.position;
    const dx = k.x - this.oncekiKonum.x, dz = k.z - this.oncekiKonum.z;
    const hiz = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
    const geri = dx * Math.sin(this.bakis) + dz * Math.cos(this.bakis) < 0;
    const donus = dt > 0 ? Math.atan2(Math.sin(this.bakis - this.oncekiBakis), Math.cos(this.bakis - this.oncekiBakis)) / dt : 0;
    const sure = this.durum === 'uyari' ? ayar.uyariSure * (this.kirmizi ? 1.15 : 0.9)
      : this.durum === 'saldir' ? SALDIRI : this.durum === 'toparlan' ? TOPARLAN : SARSILMA;
    m.guncelle(dt, this.durum === 'duraksa' ? 'bekle' : this.durum === 'don' ? 'yaklas' : this.durum, this.t, {
      kirmizi: this.kirmizi, p: Math.min(1, this.t / sure), kalkanYuksek: kalkanYuksek && this.kalkanVar,
      hiz: this.itme.lengthSq() > 0.25 ? 0 : hiz, geri, donus, sendeleSure: SENDELE, parlama: this.parlama,
    });
    this.oncekiKonum.copy(k);
    this.oncekiBakis = this.bakis;
  }

  private isaretler(sn: number): void {
    const p = this.konum;
    const q = this.kamera.quaternion;
    this.unlem.visible = this.durum === 'farkEtti';
    if (this.unlem.visible) {
      this.unlem.position.set(p.x, p.y + 2.45, p.z);
      this.unlem.quaternion.copy(q);
    }
    const uyari = this.durum === 'uyari';
    this.beyaz.visible = uyari && !this.kirmizi;
    this.kirmiziIsaret.visible = uyari && this.kirmizi;
    if (uyari) {
      const o = Math.min(1, this.t / (ayar.uyariSure * (this.kirmizi ? 1.15 : 0.9)));
      const isaret = this.kirmizi ? this.kirmiziIsaret : this.beyaz;
      isaret.position.set(p.x, p.y + 2.85, p.z);
      isaret.quaternion.copy(q);
      isaret.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      uyariOklari.bildir(p, this.kirmizi, o);
    }
    this.cubuklar.visible = this.canli && (this.savas.hedef === this || sn - this.sonVurulma < CUBUK_GORUNUR);
    if (this.cubuklar.visible) {
      this.cubuklar.position.set(p.x, p.y + 2.25, p.z);
      this.cubuklar.quaternion.copy(q);
      this.canCubuk.oran(this.can / CAN);
      this.dengeCubuk.oran(this.denge / DENGE);
      this.kalkanCubuk.grup.visible = this.kalkanVar;
      this.kalkanCubuk.oran(this.kalkanDayanik / KALKAN_DAYANIK);
    }
  }
}
