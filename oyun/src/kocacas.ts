import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import type { Carpisma } from './sahne';
import { carpismaCoz, statikEngeller } from './carpisma';

/** Kart 05: sabit engellere çarpma yarıçapı (canlıyken carp.r ile aynı). */
const YARICAP_CARPISMA = 0.35;
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import { yildiz } from './kurt';
import { gorusKesilir } from './gozcu';
import { ayar } from './ayarlar';
import { cinSesi, derinSes, tufekSesi, kalkanSesi, kalkanKirildiSesi, savurusSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { PatronCubugu } from './patronCubugu';
import { KocacasModel } from './kocacasModel';

// Adım 7.6b (Karar #56): Kocacaş, nişancı (3.4, 4.4). Destan (Karalayev, K): Almambet'i ve Akkula'yı vurur
// (L.86380–86725); Manas yaya ve öfkeli, sur boyunca saklanan nişancıyı arar (L.87000–87110); onu Akkelte ile
// vurur (L.87155–87165). Kimlik rengi yeşil (#21).
// Oyun: Aşama 1 bul (gizlenir, atınca barut dumanı ve fitil yerini ele verir; siper kurşunu tutar) ·
// Aşama 2 kovala (yaklaşınca kaçar; terk ettiği siperi yıkarsın) · Aşama 3 köşede (yakın dövüş, dipçik beyaz,
// kurşunla devirme kırmızı) · Son: Güç'e basılı tut → Akkelte (A seçeneği). Sekiz büyücü ara sahnede (Aşama 13).

const CAN = 100;
const NISAN = 1.6;
const NISAN_YAKIN = 1.1; // aşama 3
const KILIT = 0.3;
const ISABET_GENISLIK = 0.6;
const KURSUN_HASAR = 22;
const DOLDUR = 2.5; // tarihte 20 sn–1 dk; oyunda kısa
const DOLDUR_YAKIN = 1.8;
const KACIS_MESAFE = 6;
const KACIS_HIZ = 5;
const YIKMA_MESAFE = 2.2;
const DIPCIK_MENZIL = 2.3;
const DIPCIK_HASAR = 12;
const SENDELE = 2.0;
const DIZ_SURE = 8; // sn: Akkelte'yi bu sürede atmazsan kalkar
const AKKELTE_SURE = 1.0; // sn basılı tut
const SAVAS_MENZIL = 22; // arena merkezinden
const MERKEZ = { x: 25, z: 32 };
/** Kocacaş'ın siperi: diz nişanında tüfek üstünden aşar, gizlide omurga kapanınca baş altında kalır (animasyon kararı, görsel denetim). */
const SIPER_Y = 0.75;

type Durum = 'bekliyor' | 'gizli' | 'nisan' | 'doldur' | 'kac' | 'yakin' | 'dipcik' | 'sendele' | 'gecis' | 'diz' | 'olu';

interface Nokta { x: number; z: number; siper: THREE.Mesh; carp: Carpisma; yikik: boolean; yikilma: number; ziyaret: boolean }

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

export class Kocacas implements Hedef {
  readonly ad = 'Kocacaş';
  readonly patron = true; // 7.7a: Kırk Çilten patrona saldırmaz
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private silahKol = new THREE.Group();
  private govdeMat: THREE.MeshStandardMaterial;
  private fitil: THREE.Mesh;
  private namluIsigi: THREE.PointLight;
  private duman: THREE.Mesh;
  private dumanSure = 0;
  private toz: THREE.Mesh; // siperde kurşun izi
  private tozSure = 0;
  private nisanCizgi: THREE.Mesh;
  private nisanBas = new THREE.Vector3();
  private nisanYon = new THREE.Vector3();
  private kirmiziIsaret: THREE.Mesh;
  private beyaz: THREE.Group;
  private akkelteHalka: THREE.Mesh;
  private cubuk = new PatronCubugu([]);
  private model: KocacasModel;
  private noktalar: Nokta[] = [];
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = CAN;
  asama = 1;
  private asamaBasiCan = CAN;
  private durum: Durum = 'bekliyor';
  private t = 0;
  private bakis = Math.PI;
  private nokta = 0;
  private hedefNokta = 0;
  private bekleSure = 2;
  private parlama = 0;
  private atis = 0;
  private sonrakiAsama = 2;
  /** Akkelte basılı tutma başlangıcı (oyun saati) ya da null. */
  private akkelteBas: number | null = null;
  private carpismalarHepsi: Carpisma[];

  constructor(
    sahne: THREE.Scene,
    carpismalar: Carpisma[],
    engeller: THREE.Object3D[],
    private savas: Savas,
    private savunma: Savunma,
    private kamera: THREE.Camera,
  ) {
    this.carpismalarHepsi = carpismalar;
    // Arena: arkada uzun sur; önünde oyuncunun siperleri; sur dibinde Kocacaş'ın 5 saklanma noktası.
    const kerpic = new THREE.MeshStandardMaterial({ color: 0xa88f6a, roughness: 0.95 });
    const tahta = new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 });
    const kutu = (x: number, z: number, en: number, boy: number, yuk: number, mat: THREE.Material): [THREE.Mesh, Carpisma] => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(en, yuk, boy), mat);
      m.position.set(x, yuk / 2, z);
      m.castShadow = m.receiveShadow = true;
      sahne.add(m);
      engeller.push(m);
      const c: Carpisma = { tur: 'kutu', x1: x - en / 2, x2: x + en / 2, z1: z - boy / 2, z2: z + boy / 2 };
      carpismalar.push(c);
      statikEngeller.push(c); // Kart 05: sur ve siperler sabit engel (yıkılan siper -9999'a taşınır)
      return [m, c];
    };
    kutu(25, 41, 30, 1.2, 4.2, kerpic); // sur
    for (let x = 11; x <= 39; x += 2) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(1, 0.7, 1.2), kerpic); // sur dişleri (süs)
      d.position.set(x, 4.55, 41);
      d.castShadow = true;
      sahne.add(d);
    }
    // Oyuncunun siperleri (yıkılmaz).
    for (const [x, z] of [[17, 27], [25, 26], [33, 27], [21, 32], [29, 32]] as const) kutu(x, z, 2, 0.6, 1.4, kerpic);
    // Kocacaş'ın saklanma noktaları: önlerinde tahta siper (yıkılabilir).
    for (const [x, z] of [[15, 37], [22, 38.5], [29, 38.5], [35, 37], [25, 34.5]] as const) {
      const [siper, c] = kutu(x, z - 0.9, 1.6, 0.4, SIPER_Y, tahta);
      this.noktalar.push({ x, z, siper, carp: c, yikik: false, yikilma: 0, ziyaret: false });
    }

    // Kocacaş: yeşil kaftan (#21), börk, uzun fitilli tüfek. ~1,8 m. Halk izi yok (#11).
    const kaftan = new THREE.MeshStandardMaterial({ color: 0x2f5a3a, roughness: 0.85 });
    this.govdeMat = new THREE.MeshStandardMaterial({ color: 0x3d6e48, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0 });
    const ten = new THREE.MeshStandardMaterial({ color: 0xa88064, roughness: 0.8 });
    const demir = new THREE.MeshStandardMaterial({ color: 0x5a5d62, roughness: 0.5, metalness: 0.6 });
    const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, eb: THREE.Object3D = this.ic) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      eb.add(m);
      return m;
    };
    parca(new THREE.BoxGeometry(0.17, 0.82, 0.19), kaftan, -0.11, 0.41, 0);
    parca(new THREE.BoxGeometry(0.17, 0.82, 0.19), kaftan, 0.11, 0.41, 0);
    parca(new THREE.BoxGeometry(0.5, 0.7, 0.3), this.govdeMat, 0, 1.17, 0);
    parca(new THREE.SphereGeometry(0.14, 12, 10), ten, 0, 1.64, 0);
    parca(new THREE.CylinderGeometry(0.1, 0.17, 0.22, 12), kaftan, 0, 1.8, 0);
    parca(new THREE.BoxGeometry(0.13, 0.5, 0.14), this.govdeMat, 0, -0.22, 0, this.silahKol);
    const namlu = parca(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 8), demir, 0, 0, 0.55, this.silahKol);
    namlu.rotation.x = Math.PI / 2;
    this.fitil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true }));
    this.fitil.position.set(0, 0.02, 1.3);
    this.fitil.visible = false;
    this.silahKol.add(this.fitil);
    this.silahKol.position.set(0.28, 1.35, 0.1);
    this.ic.add(this.silahKol);
    this.model = new KocacasModel(this.ic, [...this.ic.children]);
    this.grup.add(this.ic);
    this.namluIsigi = new THREE.PointLight(0xffb060, 0, 8);
    this.namluIsigi.position.set(0, 1.4, 1.4);
    this.grup.add(this.namluIsigi);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 1.0;
    this.grup.add(this.tutamak);

    // Barut dumanı: büyük, yükselen; uzaktan yer ele verir.
    this.duman = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe4e0d8, transparent: true, opacity: 0, depthWrite: false }));
    this.duman.visible = false;
    this.toz = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xc8b48a, transparent: true, opacity: 0, depthWrite: false }));
    this.toz.visible = false;
    const cg = new THREE.PlaneGeometry(0.06, 1);
    cg.rotateX(-Math.PI / 2);
    cg.translate(0, 0.03, 0.5);
    this.nisanCizgi = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.8, depthWrite: false }));
    this.nisanCizgi.visible = false;
    this.nisanCizgi.renderOrder = 5;
    this.kirmiziIsaret = new THREE.Mesh(
      new THREE.ShapeGeometry(yildiz(0.38, 0.13, 6)),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, depthTest: false, transparent: true, side: THREE.DoubleSide }),
    );
    this.kirmiziIsaret.renderOrder = 11;
    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.beyaz = new THREE.Group();
    for (const m of [new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 40), beyazMat), new THREE.Mesh(new THREE.CircleGeometry(0.12, 28), beyazMat)]) {
      m.renderOrder = 11;
      this.beyaz.add(m);
    }
    // Akkelte nişanı: Kocacaş'ın çevresinde daralan altın halka.
    this.akkelteHalka = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 48),
      new THREE.MeshBasicMaterial({ color: 0xf2c85b, depthTest: false, transparent: true, side: THREE.DoubleSide }),
    );
    this.akkelteHalka.renderOrder = 12;
    this.kirmiziIsaret.visible = this.beyaz.visible = this.akkelteHalka.visible = false;
    sahne.add(this.grup, this.duman, this.toz, this.nisanCizgi, this.kirmiziIsaret, this.beyaz, this.akkelteHalka);

    this.carp = { tur: 'daire', x: 0, z: 0, r: 0.35 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'olu'; }
  get bitirilebilir(): boolean { return false; } // son atış Akkelte ile (Güç)
  /** Akkelte nişanı için Güç tuşu bu dövüşte açık mı. */
  get akkelteHazir(): boolean { return this.durum === 'diz'; }

  savasta(oyuncu: THREE.Vector3): boolean {
    return this.canli && this.durum !== 'bekliyor' && Math.hypot(oyuncu.x - MERKEZ.x, oyuncu.z - MERKEZ.z) < SAVAS_MENZIL;
  }

  sifirla(): void {
    this.asama = 1;
    this.can = this.asamaBasiCan = CAN;
    for (const n of this.noktalar) this.siperKur(n);
    this.duzelt();
    this.noktayaKoy(Math.floor(Math.random() * 4));
    this.durumaGec('bekliyor');
    this.grup.visible = true;
  }

  /** Denetim: ölüp yeniden kurulunca yatık ve içinden geçilir kalmasın. */
  private duzelt(): void {
    this.ic.rotation.set(0, 0, 0);
    this.ic.position.set(0, 0, 0);
    this.carp.r = 0.35;
  }

  /** Oyuncu düşünce (4.4): aşamanın başındaki canla; yıkılan siperler yıkık kalır. */
  asamadanDevam(): void {
    if (this.asama < 2 || !this.canli) { this.sifirla(); return; }
    this.can = this.asamaBasiCan;
    this.duzelt();
    const acik = this.noktalar.map((_, i) => i).filter((i) => !this.noktalar[i].yikik);
    this.noktayaKoy(acik[Math.floor(Math.random() * acik.length)] ?? (this.asama >= 3 ? 4 : 0));
    this.durumaGec(this.asama >= 3 ? 'yakin' : 'gizli');
    this.bekleSure = 2.5; // denetim: yeniden doğan oyuncuya hemen ateş etmesin
  }

  /** Deneme için (panel). */
  asamayaGec(a: number): void {
    this.sifirla();
    this.asama = a;
    if (a >= 3) for (let i = 0; i < 5; i++) this.siperYik(this.noktalar[i], false);
    this.noktayaKoy(a >= 3 ? 4 : 0);
    this.durumaGec(a >= 3 ? 'yakin' : 'gizli');
  }

  durumSatiri(): string {
    const yikik = this.noktalar.filter((n) => n.yikik).length;
    return `Kocacaş: aşama ${this.asama} · can ${Math.round(this.can)}/${CAN} · ${this.durum} · nokta ${this.nokta + 1} · yıkık siper ${yikik} · atış ${this.atis}`;
  }

  private siperKur(n: Nokta): void {
    n.yikik = false;
    n.ziyaret = false;
    n.yikilma = 0;
    n.siper.visible = true;
    n.siper.rotation.set(0, 0, 0);
    n.siper.position.y = SIPER_Y / 2;
    const c = n.carp as { x1: number; x2: number; z1: number; z2: number };
    c.x1 = n.x - 0.8; c.x2 = n.x + 0.8; c.z1 = n.z - 1.1; c.z2 = n.z - 0.7;
  }

  private siperYik(n: Nokta, sesli = true): void {
    if (n.yikik) return;
    n.yikik = true;
    n.yikilma = sesli ? 0.001 : 1;
    const c = n.carp as { x1: number; x2: number; z1: number; z2: number };
    c.x1 = c.x2 = c.z1 = c.z2 = -9999; // çarpışma kalkar
    if (sesli) {
      kalkanKirildiSesi();
      this.savunma.metin('Siperini yıktın', '#f2c85b');
    } else { n.siper.rotation.x = -Math.PI / 2; n.siper.position.y = 0.2; }
  }

  private noktayaKoy(i: number): void {
    this.nokta = i;
    const n = this.noktalar[i];
    this.tasi(n.x, n.z);
    this.bakis = Math.PI;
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

  vurul(yon: THREE.Vector2, guc: number, hasar: number): void | 'kalkan' {
    if (!this.canli || this.durum === 'gecis') return 'kalkan';
    if (this.durum === 'diz') {
      this.savunma.metin('Akkelte ile bitir: Güç\'e basılı tut', '#f2c85b');
      return 'kalkan';
    }
    this.parlama = 1;
    this.can -= hasar;
    if (this.asama < 3) {
      // Yakalanınca vurulur ama ölmez; kaçar (aşama 3 köşede biter).
      this.can = Math.max(this.can, this.asama === 1 ? CAN * 0.85 : CAN * 0.6);
      if (this.durum !== 'kac') this.kacmayaBasla();
      return;
    }
    if (this.can <= 0) {
      this.can = 0;
      this.durumaGec('diz');
      this.savunma.metin('Güç\'e basılı tut: Akkelte!', '#f2c85b');
      return;
    }
    if (this.durum !== 'sendele') {
      this.durumaGec('yakin');
      this.bekleSure = 0.6;
      this.tasi(this.grup.position.x + yon.x * 0.3 * guc, this.grup.position.z + yon.y * 0.3 * guc);
    }
  }

  bitir(): void { /* son atış Akkelte ile */ }

  private kacmayaBasla(): void {
    const acik = this.noktalar.map((_, i) => i).filter((i) => i !== this.nokta && !this.noktalar[i].yikik);
    if (acik.length === 0) { this.gecisBaslat(3, 'Köşeye sıkıştı!'); return; }
    // Sabit sırayla değil: açık noktalardan rastgele (kaynak: tahmin edilemez hareket).
    this.hedefNokta = acik[Math.floor(Math.random() * acik.length)];
    if (this.asama === 1) {
      this.asama = 2;
      this.asamaBasiCan = this.can;
      this.savunma.metin('Kocacaş kaçıyor! Terk ettiği siperi yık', '#f2c85b');
    }
    this.durumaGec('kac');
  }

  private gecisBaslat(a: number, yazi: string): void {
    this.sonrakiAsama = a;
    this.savunma.metin(yazi, '#f2c85b');
    this.durumaGec('gecis');
  }

  private durumaGec(d: Durum): void {
    this.durum = d;
    this.t = 0;
    this.nisanCizgi.visible = this.fitil.visible = false;
    if (d === 'gizli') this.bekleSure = 1.2 + Math.random() * 1.6;
    if (d === 'yakin') this.bekleSure = 0.8 + Math.random() * 0.6;
    if (d === 'nisan') derinSes();
    if (d === 'dipcik') cinSesi();
    if (d === 'diz') this.akkelteBas = null;
  }

  guncelle(dt: number, oyuncu: THREE.Vector3, gucBasili: number | null): void {
    const k = this.konum;
    const dx = oyuncu.x - k.x;
    const dz = oyuncu.z - k.z;
    const uzak = Math.hypot(dx, dz) || 1e-4;
    const oyuncuYon = Math.atan2(dx, dz);
    const sn = oyunSaati() / 1000;
    this.t += dt;
    const oyuncuCanli = this.savunma.can > 0;
    const yuz = (hiz: number) => {
      const f = aciFark(oyuncuYon, this.bakis);
      this.bakis += Math.sign(f) * Math.min(Math.abs(f), hiz * dt);
    };
    let comel = false; // siperin arkasına eğilmiş

    // Terk edilen siper: oyuncu yanına gelince devrilir (4.4: saklandığı yerler temizlenir).
    for (const [i, n] of this.noktalar.entries()) {
      if (!n.yikik && i !== this.nokta && this.asama === 2 && this.durum !== 'kac' && Math.hypot(oyuncu.x - n.x, oyuncu.z - (n.z - 0.9)) < YIKMA_MESAFE && n.ziyaret) this.siperYik(n);
      if (n.yikilma > 0 && n.yikilma < 1) {
        n.yikilma = Math.min(1, n.yikilma + dt / 0.4);
        n.siper.rotation.x = -Math.PI / 2 * n.yikilma;
        n.siper.position.y = SIPER_Y / 2 - (SIPER_Y / 2 - 0.2) * n.yikilma;
      }
    }

    switch (this.durum) {
      case 'bekliyor':
        comel = true;
        if (oyuncuCanli && Math.hypot(oyuncu.x - MERKEZ.x, oyuncu.z - MERKEZ.z) < 14) {
          this.savunma.metin('Bir yerden nişan alıyor… dumanı izle', '#d9d2c3');
          this.durumaGec('gizli');
        }
        break;
      case 'gizli':
        comel = true;
        yuz(3);
        if (!oyuncuCanli) break;
        if (uzak < KACIS_MESAFE) { this.kacmayaBasla(); break; }
        if (this.t >= this.bekleSure) this.durumaGec('nisan');
        break;
      case 'nisan': {
        const sure = this.asama >= 3 ? NISAN_YAKIN : NISAN;
        const kilitli = this.t >= sure - KILIT;
        if (!kilitli) {
          yuz(10);
          if (this.asama < 3 && uzak < KACIS_MESAFE * 0.7) { this.kacmayaBasla(); break; }
          this.nisanBas.set(k.x, 0, k.z);
          this.nisanYon.set(dx / uzak, 0, dz / uzak);
        }
        this.nisanCizgi.visible = this.fitil.visible = true;
        this.nisanCizgi.position.copy(this.nisanBas);
        this.nisanCizgi.rotation.y = Math.atan2(this.nisanYon.x, this.nisanYon.z);
        this.nisanCizgi.scale.set(kilitli ? 2.2 : 1, 1, 30);
        (this.nisanCizgi.material as THREE.MeshBasicMaterial).opacity = kilitli ? 0.95 : 0.35 + 0.3 * (this.t / sure);
        this.fitil.scale.setScalar(0.7 + 0.6 * (this.t / sure) + 0.25 * Math.sin(sn * 35));
        this.silahKol.rotation.x = 0;
        if (this.t >= sure) this.ates(oyuncu);
        break;
      }
      case 'doldur': {
        comel = this.asama < 3;
        this.silahKol.rotation.x = -1.2 + Math.sin(this.t * 9) * 0.15;
        if (this.asama < 3 && uzak < KACIS_MESAFE && this.t > 0.4) { this.kacmayaBasla(); break; }
        if (this.t >= (this.asama >= 3 ? DOLDUR_YAKIN : DOLDUR)) {
          this.silahKol.rotation.x = 0;
          this.durumaGec(this.asama >= 3 ? 'yakin' : 'gizli');
        }
        break;
      }
      case 'kac': {
        // Önceden belli noktalar arasında düz koşar (yol bulma gerekmez; yollar açık).
        const n = this.noktalar[this.hedefNokta];
        const hx = n.x - k.x;
        const hz = n.z - k.z;
        const d = Math.hypot(hx, hz);
        this.bakis = Math.atan2(hx, hz);
        if (d < 0.15) {
          this.noktalar[this.nokta].ziyaret = true; // terk edildi: artık yıkılabilir
          this.nokta = this.hedefNokta;
          this.durumaGec('gizli');
          this.bekleSure = 0.8;
          break;
        }
        const adim = Math.min(d, KACIS_HIZ * dt);
        this.tasi(k.x + (hx / d) * adim, k.z + (hz / d) * adim);
        this.ic.position.y = Math.abs(Math.sin(sn * 12)) * 0.06;
        break;
      }
      case 'gecis':
        // 4.4: kısa sahne; saldırı yok.
        yuz(4);
        if (this.t >= 1.5) {
          // Köşede son siperi de devrilir: artık saklanamaz, yüz yüze.
          if (this.sonrakiAsama >= 3) this.siperYik(this.noktalar[this.nokta], false);
          this.asama = this.sonrakiAsama;
          this.asamaBasiCan = this.can;
          this.durumaGec('yakin');
        }
        break;
      case 'yakin':
        // Aşama 3: köşede. Yakındaysa dipçik (beyaz), uzaktaysa kısa nişanla kurşun (kırmızı).
        yuz(5);
        if (!oyuncuCanli) break;
        if (this.t >= this.bekleSure) this.durumaGec(uzak <= DIPCIK_MENZIL + 0.3 ? 'dipcik' : 'nisan');
        break;
      case 'dipcik': {
        yuz(2);
        const sure = ayar.uyariSure;
        this.silahKol.rotation.y = -1.2 * Math.min(1, this.t / sure);
        if (this.t >= sure) {
          savurusSesi(1);
          const sonuc = this.savunma.coz(false, uzak, oyuncuYon, this.bakis, DIPCIK_HASAR, 'Kocacaş (dipçik)', DIPCIK_MENZIL);
          this.silahKol.rotation.y = 0;
          if (sonuc === 'savuşturdun') { this.durumaGec('sendele'); this.savunma.metin('Sendeledi! Vuruş\'a dokun', '#f2c85b'); }
          else this.durumaGec('yakin');
        }
        break;
      }
      case 'sendele':
        this.ic.rotation.x = -0.3 - 0.08 * Math.sin(this.t * 6);
        if (this.t >= SENDELE) { this.ic.rotation.x = 0; this.durumaGec('yakin'); }
        break;
      case 'diz': {
        // Son atış: Güç'e basılı tut (1 sn), bırak. Siper arada olmamalı.
        this.ic.rotation.x = -0.5;
        this.ic.position.y = -0.4;
        if (gucBasili !== null && this.akkelteBas === null) this.akkelteBas = gucBasili;
        if (gucBasili === null && this.akkelteBas !== null) {
          const tutulan = (oyunSaati() - this.akkelteBas) / 1000;
          this.akkelteBas = null;
          if (tutulan < AKKELTE_SURE) this.savunma.metin('Erken bıraktın: halka kapanınca bırak', '#d9d2c3');
          else if (gorusKesilir(this.carpismalarHepsi, oyuncu.x, oyuncu.z, k.x, k.z)) this.savunma.metin('Önünde siper var', '#d9d2c3');
          else { this.akkelteAt(oyuncu); break; }
        }
        if (this.t >= DIZ_SURE) {
          this.ic.rotation.x = 0;
          this.ic.position.y = 0;
          this.can = CAN * 0.2;
          this.savunma.metin('Kocacaş kalktı!', '#d9d2c3');
          this.durumaGec('yakin');
        }
        break;
      }
      case 'olu':
        this.ic.rotation.x = Math.max(-Math.PI / 2, this.ic.rotation.x - 4 * dt);
        if (this.t >= 4) this.grup.visible = false;
        break;
    }
    if (this.durum !== 'kac' && this.durum !== 'diz' && this.durum !== 'olu') this.ic.position.y = comel ? -0.55 : 0;
    this.ic.rotation.y = this.bakis;
    if (this.model.hazir) {
      // Duruş, kök yüksekliği ve devrilme modelde (klip + kod); yer tutucunun kaydırmaları sıfırlanır.
      this.ic.position.y = 0;
      this.ic.rotation.x = 0;
      if (this.fitil.parent !== this.model.fitilYeri) { this.model.fitilYeri.add(this.fitil); this.fitil.position.set(0, 0, 0); }
      this.model.guncelle(dt, this.durum, this.t, {
        nisanSure: this.asama >= 3 ? NISAN_YAKIN : NISAN, doldurSure: this.asama >= 3 ? DOLDUR_YAKIN : DOLDUR,
        uyari: ayar.uyariSure, asama: this.asama, hiz: this.durum === 'kac' ? KACIS_HIZ : 0, parlama: this.parlama,
      });
    }

    // Etkiler.
    this.namluIsigi.intensity = Math.max(0, this.namluIsigi.intensity - 400 * dt);
    if (this.dumanSure > 0) {
      this.dumanSure -= dt;
      const p = 1 - this.dumanSure / 3;
      this.duman.scale.setScalar(0.6 + 3 * p);
      this.duman.position.y += 0.7 * dt;
      (this.duman.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - p);
      if (this.dumanSure <= 0) this.duman.visible = false;
    }
    if (this.tozSure > 0) {
      this.tozSure -= dt;
      const p = 1 - this.tozSure / 0.6;
      this.toz.scale.setScalar(0.5 + 1.5 * p);
      (this.toz.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - p);
      if (this.tozSure <= 0) this.toz.visible = false;
    }
    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.6;
    this.isaretler(oyuncu, gucBasili);
  }

  private ates(oyuncu: THREE.Vector3): void {
    tufekSesi();
    this.atis++;
    this.namluIsigi.intensity = 60;
    const namlu = new THREE.Vector3();
    this.fitil.getWorldPosition(namlu);
    this.duman.position.copy(namlu);
    this.duman.visible = true;
    this.dumanSure = 3;
    this.savas.etki(0, 0.15);
    const rx = oyuncu.x - this.nisanBas.x;
    const rz = oyuncu.z - this.nisanBas.z;
    const boy = rx * this.nisanYon.x + rz * this.nisanYon.z;
    const yan = Math.abs(rx * this.nisanYon.z - rz * this.nisanYon.x);
    // Kendi siperinin önünden başlar (onun üstünden ateş eder).
    const bx = this.nisanBas.x + this.nisanYon.x * 1.3;
    const bz = this.nisanBas.z + this.nisanYon.z * 1.3;
    const engel = gorusKesilir(this.carpismalarHepsi, bx, bz, oyuncu.x, oyuncu.z);
    if (boy > 0 && boy < 45 && yan < ISABET_GENISLIK && !engel) {
      const gelis = Math.atan2(rx, rz);
      const sonuc = this.savunma.coz(true, 0, gelis, gelis, KURSUN_HASAR, 'Kocacaş (kurşun)', 1);
      // Aşama 3: kurşunla devirme (4.4): darbe alınırsa geri savrulur.
      if (sonuc === 'darbe aldın' && this.asama >= 3) this.savunma.sek(new THREE.Vector3(this.nisanYon.x, 0, this.nisanYon.z), 7);
    } else if (engel && yan < ISABET_GENISLIK * 2) {
      // Siper tuttu: kurşun siperde toz kaldırır (tehlike görünsün).
      this.toz.position.set(oyuncu.x - this.nisanYon.x * 1.0, 1.0, oyuncu.z - this.nisanYon.z * 1.0);
      this.toz.visible = true;
      this.tozSure = 0.6;
      kalkanSesi();
      this.savunma.metin('Siper tuttu', '#d9d2c3');
    } else this.savunma.metin('Iskaladı', '#d9d2c3');
    this.durumaGec('doldur');
  }

  private akkelteAt(oyuncu: THREE.Vector3): void {
    // Karar #24: Akkelte, Manas'ın tüfeği (K L.87155–87165).
    tufekSesi();
    this.savas.etki(0.2, 0.9);
    this.duman.position.set(oyuncu.x, 1.5, oyuncu.z);
    this.duman.visible = true;
    this.dumanSure = 3;
    this.parlama = 1;
    this.durumaGec('olu');
    this.carp.r = 0;
    this.can = 0;
    this.savunma.metin('Akkelte gürledi! Kocacaş düştü', '#f2c85b');
  }

  private isaretler(oyuncu: THREE.Vector3, gucBasili: number | null): void {
    const p = this.konum;
    const q = this.kamera.quaternion;
    const nisanda = this.durum === 'nisan';
    this.kirmiziIsaret.visible = nisanda;
    this.beyaz.visible = this.durum === 'dipcik';
    if (nisanda || this.beyaz.visible) {
      const sure = nisanda ? (this.asama >= 3 ? NISAN_YAKIN : NISAN) : ayar.uyariSure;
      const o = Math.min(1, this.t / sure);
      const isaret = nisanda ? this.kirmiziIsaret : this.beyaz;
      isaret.position.set(p.x, 2.5, p.z);
      isaret.quaternion.copy(q);
      isaret.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      uyariOklari.bildir(p, nisanda, o);
    }
    // Akkelte halkası: basılı tutunca daralır, kapanınca altın parlar.
    this.akkelteHalka.visible = this.durum === 'diz';
    if (this.akkelteHalka.visible) {
      const tut = gucBasili !== null && this.akkelteBas !== null ? (oyunSaati() - this.akkelteBas) / 1000 : 0;
      const o = Math.min(1, tut / AKKELTE_SURE);
      this.akkelteHalka.position.set(p.x, 1.0, p.z);
      this.akkelteHalka.quaternion.copy(q);
      this.akkelteHalka.scale.setScalar(2.2 - 1.6 * o);
      (this.akkelteHalka.material as THREE.MeshBasicMaterial).color.setHex(o >= 1 ? 0xfff2a0 : 0xf2c85b);
    }
    this.cubuk.goster(this.savasta(oyuncu), `Kocacaş · Aşama ${this.asama}`, this.can / CAN);
  }
}
