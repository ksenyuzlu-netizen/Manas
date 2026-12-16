import * as THREE from 'three';
import { efekt } from './efektler';
import type { Carpisma } from './sahne';
import { carpismaCoz, statikEngeller } from './carpisma';
import { algiUzak } from './bolumler/zemin';
import { kisilikUret, Moral, MORAL, olumBildir, saldiriBagirisi, TakilmaOlcer, yanasmaYonu, type Kisilik } from './kisilik';

/** Kart 05: sabit engellere çarpma yarıçapı (canlıyken carp.r ile aynı). */
const YARICAP_CARPISMA = 0.35;
import { ayar } from './ayarlar';
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import { AYRISMA_SERT, Cubuk, donusSinirla, Hareket, HAREKET, KaymaYonu, SERT_FREN, type SaldiriHakki } from './dusman';
import { cinSesi, derinSes, savurusSesi, ulumaSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { KurtModel, KURT_YAN_YUKSEK } from './kurtModel';
import { algi, ALGI_KURT, ARAMA, kokuPayi, SUPHE_ESIK, SupheIsareti, type OyuncuIzi } from './supheOrtak';

// Adım 7.5a (Karar #49): kurt sürüsü (3.3: Bölüm 2, Altay). 4.3: "sürü hâlinde çevreler; hırlar, eğilir;
// biri önden gelir, diğeri arkadan dolanır; savuşturma onları geri püskürtür."
// Sürü: 3 kurt + boz önder. Önder ya da kurtların yarısı düşünce kalanlar uluyup kaçar (kıyım yok:
// kurt Türk/Kırgız geleneğinde saygın bir atadır; gerçek kurt avlarının çoğu da vazgeçmeyle biter).
// Saldırı hakkı (en çok 2) yağmacılarla ortak. Görünüş: kurtModel.ts (8.4); bloklar yüklenene dek yer tutucu.

// Kart 14 (#91): fark etme rüzgâra bağlı (supheOrtak.ts ALGI_KURT, KOKU): rüzgâr üstünde 14 m (otta da), altında 9 m / otta eğik 6 m.
const HIRLAMA = 0.5; // sn: fark edince
const KOSMA = 6.5; // m/sn: yağmacının iki katı
const CEMBER = 4.6; // m: sırası gelmeyenler bu uzaklıkta çevreler
const CEMBER_KAYMA = 0.7; // rad/sn
const ONDEN_CEMBER = 3.2; // m: öndeki "oyalayıcı" daha yakında durur
const SALDIRI_MESAFE = 3.4; // m: atılmadan önce durduğu yer
const ATILMA_SURE = 0.2; // sn
const ATILMA_MENZIL = 1.9; // m: atılma sonunda ısırık menzili
const UYARI_CARPAN = 0.9;
const TOPARLAN = 0.7; // sn: vurma fırsatı
const YERDE = 1.4; // sn: savuşturulunca devrilir (bitirilebilir)
const SARSILMA = 0.3;
const SIRA_BEKLE = [0.6, 1.4]; // sn
const ARKA_ACI = (70 * Math.PI) / 180; // oyuncunun önünden bu açıdan fazla dışarıdaysa "yandan/arkadan"
const SABIR = 3; // sn: bu kadar beklerse önden de saldırır
const ARA_MESAFE = 1.1;
const KACIS_HIZ = 8;
const KACIS_KAYBOL = 3;
const OLUM_KAYBOL = 3;
const CUBUK_GORUNUR = 3;
// Önder: kırmızı uzun sıçrama (savuşturulamaz, kaçılır).
const SICRAMA_MESAFE = 5.5;
const SICRAMA_SURE = 0.35;
const SICRAMA_MENZIL = 2.0;
const KIRMIZI_ORAN = 0.4;

/** Kart 14: 'ara' son görülen yerde arar, 'don' evine döner (U5). */
type Durum = 'bos' | 'ara' | 'don' | 'farkEtti' | 'yaklas' | 'dolas' | 'bekle' | 'uyari' | 'atil' | 'toparlan' | 'yerde' | 'sarsildi' | 'kacis' | 'duraksa' | 'olu';

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

/** Sürü: kim düştü, ne zaman kaçılır. */
export class Suru {
  readonly kurtlar: Kurt[] = [];
  kacti = false;
  durumKontrol(): void {
    if (this.kacti) return;
    const onder = this.kurtlar.find((k) => k.onder);
    const olen = this.kurtlar.filter((k) => !k.canli).length;
    if ((onder && !onder.canli) || olen >= Math.ceil(this.kurtlar.length / 2)) {
      this.kacti = true;
      ulumaSesi();
      for (const k of this.kurtlar) k.kac();
    }
  }
  sifirla(): void {
    this.kacti = false;
    for (const k of this.kurtlar) k.sifirla();
  }
  satir(): string {
    return `Kurt sürüsü: ${this.kurtlar.filter((k) => k.canli).length}/${this.kurtlar.length} ayakta${this.kacti ? ' · kaçtı' : ''}`;
  }
}

export class Kurt implements Hedef {
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private bas = new THREE.Group();
  private kuyruk: THREE.Mesh;
  private bacaklar: THREE.Mesh[] = [];
  private govdeMat: THREE.MeshStandardMaterial;
  private model: KurtModel;
  private yerTutucu: THREE.Object3D[] = [];
  private uyariOran = 0;
  private atilOran = 0;
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = 30;
  denge = 20;
  private durum: Durum = 'bos';
  private oncekiKonum = new THREE.Vector3(); // Kart 12: yer hızı ölçümü
  private t = 0;
  private bekleSure = 1;
  private bakis = 0;
  private sonVurulma = -Infinity;
  private parlama = 0;
  private itme = new THREE.Vector3();
  private dusus = 0;
  private cemberAci = 0;
  /** Kart 11: dolaşma yönü (ani ters dönmez), ivmeli hareket, sınırlı dönüş. */
  private kayma = new KaymaYonu(Math.random() < 0.5 ? -1 : 1);
  private hr = new Hareket(HAREKET.kurt, this.grup.position);
  private oncekiBakis = Math.PI;
  private bakHedef = Math.PI;
  /** Kart 07: küçük kişilik farkı; kurtlar aynı çemberde, aynı hızda dönmesin. */
  readonly kisilik: Kisilik = kisilikUret();
  private takilma = new TakilmaOlcer();
  /** Kart 09 (U4): moral; arkadaşı ölünce kısa durur (klip yok: yalnız durma), düşükken çember büyür. Kaçmaz. */
  readonly moral = new Moral(this, this.kisilik.cesaret);
  private duraksaSure = 0;
  private oncekiDusuk = false;
  private kirmizi: boolean | null = null; // null: bu saldırı için henüz seçilmedi
  private atilmaBas = new THREE.Vector3();
  private atilmaSon = new THREE.Vector3();
  private kacisYon = new THREE.Vector3();

  /** Kart 14 (U5): şüphe 0..1 ve ortak "?" / "!" işareti; son görülen yer. */
  suphe = 0;
  readonly isaret: SupheIsareti;
  private sonGorulen = new THREE.Vector3();
  private gorulmeyen = 0;
  private hizliFark = false;
  private beyaz: THREE.Group;
  private kirmiziIsaret: THREE.Mesh;
  private canCubuk = new Cubuk(0xd0453a, 0.8, 0.07);
  private dengeCubuk = new Cubuk(0xf2c85b, 0.8, 0.045);
  private cubuklar = new THREE.Group();

  constructor(
    readonly ad: string,
    readonly onder: boolean,
    private ev: { x: number; z: number },
    sahne: THREE.Scene,
    carpismalar: Carpisma[],
    private savas: Savas,
    private savunma: Savunma,
    private kamera: THREE.Camera,
    private hak: SaldiriHakki,
    private suru: Suru,
  ) {
    // Yer tutucu kurt: dört bacaklı blok; önder daha iri ve açık boz renkli (uzaktan tanınsın, 3.3).
    const renk = onder ? 0xb9b2a4 : 0x77716a;
    this.govdeMat = new THREE.MeshStandardMaterial({ color: renk, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0 });
    const koyu = new THREE.MeshStandardMaterial({ color: onder ? 0x8f887b : 0x524d47, roughness: 1 });
    const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ebeveyn: THREE.Object3D = this.ic) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      ebeveyn.add(m);
      this.yerTutucu.push(m);
      return m;
    };
    parca(new THREE.BoxGeometry(0.34, 0.36, 0.95), this.govdeMat, 0, 0.62, 0); // gövde (+z öne)
    parca(new THREE.BoxGeometry(0.38, 0.4, 0.35), koyu, 0, 0.68, 0.3); // yele
    for (const [x, z] of [[-0.11, 0.32], [0.11, 0.32], [-0.11, -0.32], [0.11, -0.32]] as const) {
      const b = parca(new THREE.BoxGeometry(0.09, 0.46, 0.09), koyu, x, 0.23, z);
      this.bacaklar.push(b);
    }
    this.bas.position.set(0, 0.82, 0.52);
    this.ic.add(this.bas);
    parca(new THREE.BoxGeometry(0.26, 0.24, 0.26), this.govdeMat, 0, 0, 0.05, this.bas);
    parca(new THREE.BoxGeometry(0.13, 0.12, 0.22), koyu, 0, -0.05, 0.27, this.bas); // burun
    for (const x of [-0.08, 0.08]) parca(new THREE.ConeGeometry(0.05, 0.13, 4), koyu, x, 0.17, -0.02, this.bas); // kulaklar
    this.kuyruk = parca(new THREE.BoxGeometry(0.08, 0.08, 0.45), koyu, 0, 0.62, -0.65);
    this.kuyruk.rotation.x = 0.5;
    if (onder) this.ic.scale.setScalar(1.3);
    this.grup.add(this.ic);
    this.model = new KurtModel(this.ic, this.yerTutucu, onder, this.kisilik.faz);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 0.6;
    this.grup.add(this.tutamak);

    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.isaret = new SupheIsareti(sahne, 0.6, 1.95); // Kart 14, sinematograf: kurt alçak; can çubuğunun (1,6 m) üstünde, telefonda ≥20 px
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
    this.cubuklar.add(this.canCubuk.grup, this.dengeCubuk.grup);
    this.dengeCubuk.grup.position.y = -0.09;
    this.beyaz.visible = this.kirmiziIsaret.visible = this.cubuklar.visible = false;
    sahne.add(this.grup, this.beyaz, this.kirmiziIsaret, this.cubuklar);

    this.carp = { tur: 'daire', x: ev.x, z: ev.z, r: 0.35 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    suru.kurtlar.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'olu' && this.durum !== 'kacis'; }
  get bitirilebilir(): boolean { return this.durum === 'yerde'; }
  private get azamiCan(): number { return this.onder ? ayar.onderCan : ayar.kurtCan; }
  private get azamiDenge(): number { return this.onder ? 45 : 20; }

  sifirla(): void {
    this.can = this.azamiCan;
    this.denge = this.azamiDenge;
    this.durum = 'bos';
    this.t = 0;
    this.dusus = 0;
    this.suphe = 0;
    this.gorulmeyen = 0;
    this.hizliFark = false;
    this.isaret.kapat();
    this.grup.visible = true;
    this.ic.rotation.set(0, 0, 0);
    this.ic.position.set(0, 0, 0);
    this.tasi(this.ev.x, this.ev.z);
    this.bakis = Math.PI; // oyuncunun başladığı yöne bakar
    this.oncekiBakis = this.bakHedef = this.bakis;
    this.hr.dur();
    this.carp.r = 0.35;
    this.itme.set(0, 0, 0);
    this.hak.birak(this);
    this.moral.sifirla();
    this.oncekiDusuk = false;
  }

  uyandir(): void { if (this.durum === 'bos' || this.durum === 'ara' || this.durum === 'don') this.durumaGec('farkEtti'); }

  /** Sürü dağılıyor: oyuncudan uzağa koşar, sonra kaybolur. */
  kac(): void {
    if (!this.canli) return;
    this.durumaGec('kacis');
    this.carp.r = 0;
  }

  durumSatiri(): string {
    return `${this.ad}: can ${Math.round(this.can)}/${this.azamiCan} · denge ${Math.round(this.denge)}/${this.azamiDenge} · ${this.durum}`;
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
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(2.5 + guc); // hafif hayvan: daha çok savrulur
    if (this.durum === 'bos' || this.durum === 'farkEtti' || this.durum === 'ara' || this.durum === 'don') { this.suphe = 1; this.isaret.unlem(); this.sureUyandir(); }
    if (this.can <= 0) { this.ol(); return; }
    if (this.durum === 'yerde') return;
    this.denge -= denge;
    if (this.denge <= 0) { this.denge = 0; this.durumaGec('yerde'); return; }
    if (this.durum === 'uyari' || this.durum === 'bekle' || this.durum === 'yaklas' || this.durum === 'dolas') this.durumaGec('sarsildi');
  }

  bitir(yon: THREE.Vector2): void {
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(6);
    this.ol();
  }

  private ol(): void {
    this.can = 0;
    this.durumaGec('olu');
    this.carp.r = 0;
    olumBildir(this); // Kart 09
    this.suru.durumKontrol();
  }

  private sureUyandir(): void {
    for (const k of this.suru.kurtlar) k.uyandir();
    if (this.durum === 'farkEtti' || this.durum === 'ara' || this.durum === 'don') this.durumaGec('yaklas');
  }

  /** Kart 17 (bölüm peşi bırakma kuralı, #105): son görülen yere bakmadan, yürüyerek nöbet yerine döner; can korunur. */
  nobeteDon(): void { if (this.canli && this.durum !== 'bos' && this.durum !== 'don' && this.durum !== 'yerde' && this.durum !== 'atil' && this.durum !== 'sarsildi' && this.durum !== 'kacis' ) this.durumaGec('don'); }

  private durumaGec(d: Durum): void {
    if (d !== 'bekle' && d !== 'uyari' && d !== 'atil' && d !== 'toparlan' && d !== 'yaklas') this.hak.birak(this);
    if (d === 'yerde') this.savunma.metin('Devrildi! Vuruş\'a dokun', '#f2c85b');
    this.durum = d;
    this.t = 0;
    if (d === 'farkEtti') for (const k of this.suru.kurtlar) if (k !== this) k.uyandir(); // sürü birlikte uyanır
    if (d === 'dolas') this.bekleSure = (SIRA_BEKLE[0] + Math.random() * (SIRA_BEKLE[1] - SIRA_BEKLE[0])) * this.kisilik.bekle * (this.moral.dusuk ? MORAL.bekle : 1);
    if (d === 'yaklas') this.takilma.sifirla();
    if (d === 'uyari') {
      this.kirmizi ??= false;
      if (this.kirmizi) derinSes(); else cinSesi();
      saldiriBagirisi(this.ad);
      this.isaret.kapat();
    }
    if (d === 'farkEtti') { this.suphe = 1; this.isaret.unlem(); }
    if (d === 'ara') { this.suphe = Math.max(this.suphe, SUPHE_ESIK.ariyor); this.gorulmeyen = 0; }
    if (d === 'farkEtti') this.gorulmeyen = 0;
    if (d === 'dolas' || d === 'sarsildi' || d === 'yerde' || d === 'kacis' || d === 'bos') this.kirmizi = null;
    if (d === 'atil') savurusSesi(this.kirmizi ? 2 : 1);
  }

  /** oyuncuBakis: oyuncunun yüzünün döndüğü yön (sürü yandan/arkadan saldırmayı yeğler). */
  guncelle(dt: number, oyuncuGercek: THREE.Vector3, oyuncuBakis: number, iz?: OyuncuIzi): void {
    const k = this.konum;
    const uzakGercek = Math.hypot(oyuncuGercek.x - k.x, oyuncuGercek.z - k.z) || 1e-4;
    // Kart 14 (#91): koku ve rüzgâr. Rüzgâr üstündeki oyuncu (koku kurda gidiyor) otta da 14 m'den koklanır;
    // rüzgâr altında yalnız görüş ve ses (açıkta 9 m, otta eğik 6 m).
    const al = algi(ALGI_KURT, iz ?? { konum: oyuncuGercek, gorunurluk: 1, kosuyor: false, can: this.savunma.can, gizli: false }, algiUzak(this, k.y, oyuncuGercek.y, uzakGercek), kokuPayi(oyuncuGercek, k)); // Kart 17
    if (this.durum === 'yaklas' || this.durum === 'dolas' || this.durum === 'bekle') {
      if (al.algiliyor || !iz?.gizli) { this.gorulmeyen = 0; this.sonGorulen.copy(oyuncuGercek); } else this.gorulmeyen += dt;
    }
    // Görülmüyorken (en çok 2,5 sn) oyuncunun gerçek yerini değil son görüldüğü yeri kovalar.
    const oyuncu = this.gorulmeyen > 0 && (this.durum === 'yaklas' || this.durum === 'dolas') ? this.sonGorulen : oyuncuGercek;
    const dx = oyuncu.x - k.x;
    const dz = oyuncu.z - k.z;
    const uzak = Math.hypot(dx, dz) || 1e-4;
    const oyuncuYon = Math.atan2(dx, dz);
    const sn = performance.now() / 1000;
    this.t += dt;
    // Oyuncuya göre konumum: oyuncunun önünde mi, yanında/arkasında mı?
    const benimAcim = Math.atan2(k.x - oyuncu.x, k.z - oyuncu.z);
    const yandan = Math.abs(aciFark(benimAcim, oyuncuBakis)) > ARKA_ACI;

    if (this.itme.lengthSq() > 0.0001) {
      this.tasi(k.x + this.itme.x * dt, k.z + this.itme.z * dt);
      this.itme.multiplyScalar(Math.max(0, 1 - 7 * dt));
    }
    if (this.durum !== 'yerde' && this.canli && sn - this.sonVurulma > 3) {
      this.denge = Math.min(this.azamiDenge, this.denge + 10 * dt);
    }
    const yuz = (hiz: number, yon = oyuncuYon) => { this.bakHedef = yon; this.bakis += aciFark(yon, this.bakis) * Math.min(1, hiz * dt); };
    this.bakHedef = oyuncuYon;
    const kos = (hx: number, hz: number, hiz: number): number => {
      const ex = hx - k.x;
      const ez = hz - k.z;
      const e = Math.hypot(ex, ez);
      if (e > 0.05) {
        const m = this.hr.yuru(dt, ex / e, ez / e, hiz, e); // Kart 11: ivme + arrive
        this.tasi(k.x + m.x, k.z + m.z);
      }
      return e;
    };
    let adimHiz = 0; // bacak sallanması için
    // Kart 09: moral ve duraksama (yalnız yaklaş/dolaş/bekle; uyarı gecikmez), hak bırakılır.
    this.moral.guncelle(dt, this.can / this.azamiCan);
    if (this.moral.duraksaIste > 0) {
      if (this.durum === 'yaklas' || this.durum === 'dolas' || this.durum === 'bekle') {
        this.duraksaSure = this.moral.duraksamaBasla();
        this.durumaGec('duraksa');
      } else this.moral.duraksamaVazgec();
    }
    const dusuk = this.moral.dusuk;
    if (dusuk && !this.oncekiDusuk && (this.durum === 'yaklas' || this.durum === 'bekle')) { this.cemberAci = benimAcim; this.durumaGec('dolas'); }
    this.oncekiDusuk = dusuk;
    const cemberEk = dusuk ? MORAL.cember : 0;

    switch (this.durum) {
      case 'bos': case 'ara': case 'don': {
        this.comel(0, dt);
        this.suphe = al.algiliyor && this.savunma.can > 0 ? Math.min(1, this.suphe + al.hiz * ayar.supheHiz * dt) : Math.max(0, this.suphe - ALGI_KURT.bosalma * dt);
        if (this.suphe >= 1) { this.hizliFark = this.durum !== 'bos'; this.durumaGec('farkEtti'); break; }
        if (this.durum === 'bos') break;
        // Son görülen yere koku izini sürer (kaçmaz, #91); orada bakınır, sonra evine döner.
        const hedef = this.durum === 'ara' ? this.sonGorulen : this.ev;
        const e = kos(hedef.x, hedef.z, this.durum === 'ara' ? ARAMA.hizi.kurt : ARAMA.donus.kurt);
        if (e > 0.6) {
          adimHiz = this.hr.hiz;
          yuz(6, Math.atan2(hedef.x - k.x, hedef.z - k.z));
          if (this.durum === 'ara') this.t = 0;
        } else if (this.durum === 'ara') {
          yuz(2.5, this.bakis + 1.2 * Math.sign(Math.sin(this.t * 0.9) || 1));
          if (this.t >= ARAMA.sure) this.durumaGec('don');
        } else this.durumaGec('bos');
        break;
      }
      case 'farkEtti':
        yuz(8);
        this.comel(0.12, dt); // hırlar, eğilir
        if (this.t >= (this.hizliFark ? ARAMA.yenidenFark : HIRLAMA + this.kisilik.tepki)) { this.hizliFark = false; this.durumaGec('yaklas'); }
        break;
      case 'yaklas': {
        yuz(10);
        this.comel(0, dt);
        if (this.savunma.can <= 0) { this.durumaGec('bos'); break; }
        if (this.gorulmeyen >= ARAMA.kaybet) { this.durumaGec('ara'); break; }
        const hakli = (yandan || this.t > SABIR) && this.hak.iste(this);
        // Önder sırayı alınca bir kez seçer: kırmızı uzun sıçrama mı, beyaz atılma mı.
        if (hakli && this.kirmizi === null) this.kirmizi = this.onder && Math.random() < KIRMIZI_ORAN;
        const hedef = hakli ? (this.kirmizi ? SICRAMA_MESAFE : SALDIRI_MESAFE) : CEMBER + this.kisilik.cember + cemberEk;
        if (uzak > hedef + 0.3) {
          const y = yanasmaYonu(dx / uzak, dz / uzak, uzak - hedef, this.kisilik); // Kart 07: kendi yayından gelir
          const m = this.hr.yuru(dt, y.x, y.z, KOSMA * this.kisilik.hiz, uzak - hedef); // Kart 11: ivme + arrive
          const adim = Math.hypot(m.x, m.z);
          this.tasi(k.x + m.x, k.z + m.z);
          adimHiz = this.hr.hiz;
          // Kart 07: hak sahibi takılıp 1,5 sn yaklaşamazsa hakkı bırakır, yana dolanır.
          if (this.hak.sahipler.has(this) && this.takilma.guncelle(dt, adim, uzak - Math.hypot(oyuncu.x - k.x, oyuncu.z - k.z))) {
            this.kayma.ayarla(this.kisilik.aci < 0 ? -1 : 1);
            this.cemberAci = benimAcim + this.kayma.hedef * 0.9;
            this.durumaGec('dolas'); // hak geri verilir
            break;
          }
        } else if (hakli) this.durumaGec('bekle');
        else { this.cemberAci = benimAcim; this.durumaGec('dolas'); }
        break;
      }
      case 'dolas': {
        // Çevreler: biri önde yakın durup oyalar; diğerleri yana ve arkaya dolanır (4.3).
        this.comel(0.05, dt);
        if (this.savunma.can <= 0) { this.durumaGec('bos'); break; }
        if (this.gorulmeyen >= ARAMA.kaybet) { this.durumaGec('ara'); break; }
        const ondeki = this.ondekiKurt(oyuncu, oyuncuBakis) === this;
        if (ondeki) {
          this.cemberAci += aciFark(oyuncuBakis, this.cemberAci) * Math.min(1, 2 * dt);
        } else {
          // Oyuncunun arkasına doğru kay.
          const arka = oyuncuBakis + Math.PI;
          const fark = aciFark(arka, this.cemberAci);
          this.cemberAci += Math.sign(fark || this.kayma.deger) * Math.min(Math.abs(fark), CEMBER_KAYMA * this.kisilik.hiz * dt) + this.kayma.deger * 0.15 * dt;
        }
        const r = (ondeki ? ONDEN_CEMBER : CEMBER) + this.kisilik.cember * (ondeki ? 0.5 : 1) + cemberEk; // Kart 07: herkesin çemberi biraz farklı
        kos(oyuncu.x + Math.sin(this.cemberAci) * r, oyuncu.z + Math.cos(this.cemberAci) * r, KOSMA * this.kisilik.hiz);
        adimHiz = this.hr.hiz;
        yuz(10);
        this.kayma.guncelle(dt, 0.25); // Kart 11: en az 2,5 sn arayla, 0,4 sn yavaşla-dön
        // Sırası: yandan/arkadan olan önce ister; öndeki ancak çok beklediyse.
        if (this.t >= this.bekleSure && (yandan || this.t > SABIR) && this.hak.iste(this)) this.durumaGec('yaklas');
        break;
      }
      case 'bekle':
        yuz(12);
        this.comel(0.1, dt);
        if (this.gorulmeyen >= ARAMA.kaybet) { this.durumaGec('ara'); break; }
        if (uzak > (this.kirmizi ? SICRAMA_MESAFE : SALDIRI_MESAFE) + 0.8) { this.durumaGec('yaklas'); break; }
        if (!this.hak.iste(this)) { this.durumaGec('dolas'); break; }
        if (this.t >= 0.25 && this.hak.uyariIzin(this)) this.durumaGec('uyari'); // Kart 07: iki uyarı arası ≥0,35 sn
        break;
      case 'uyari': {
        yuz(6);
        const sure = ayar.uyariSure * (this.kirmizi ? 1.15 : UYARI_CARPAN);
        const p = Math.min(1, this.t / sure);
        this.uyariOran = p;
        this.comel(0.12 + 0.18 * p, dt * 3); // iyice eğilir
        if (p >= 1) {
          // Atılma noktası: oyuncunun şimdiki yeri (kaçınırsa ıskalar).
          this.atilmaBas.copy(k);
          const git = this.kirmizi ? uzak : Math.min(uzak, SALDIRI_MESAFE + 0.4);
          this.atilmaSon.set(k.x + (dx / uzak) * (git - 1.15), 0, k.z + (dz / uzak) * (git - 1.15));
          this.durumaGec('atil');
        }
        break;
      }
      case 'atil': {
        const sure = this.kirmizi ? SICRAMA_SURE : ATILMA_SURE;
        const p = Math.min(1, this.t / sure);
        this.atilOran = p;
        this.tasi(THREE.MathUtils.lerp(this.atilmaBas.x, this.atilmaSon.x, p), THREE.MathUtils.lerp(this.atilmaBas.z, this.atilmaSon.z, p));
        // Modelde sıçrama yüksekliği klipten gelir; önderin uzun sıçramasına yay eklenir.
        const yay = this.model.hazir ? (this.kirmizi ? 0.6 : 0) : this.kirmizi ? 1.0 : 0.35;
        this.ic.position.y = Math.sin(p * Math.PI) * yay;
        if (!this.model.hazir) this.ic.rotation.x = -0.25 * Math.sin(p * Math.PI);
        if (p >= 1) {
          this.ic.position.y = 0;
          this.ic.rotation.x = 0;
          const sonuc = this.savunma.coz(this.kirmizi === true, uzak, oyuncuYon, this.bakis,
            this.kirmizi ? ayar.kurtHasar * 2 : ayar.kurtHasar, this.ad, this.kirmizi ? SICRAMA_MENZIL : ATILMA_MENZIL);
          if (sonuc === 'savuşturdun') {
            // 4.3: savuşturma kurdu geri püskürtür, devrilir.
            this.parlama = 1;
            this.itme.set(-dx / uzak, 0, -dz / uzak).multiplyScalar(7);
            this.sonVurulma = sn;
            this.durumaGec('yerde');
          } else this.durumaGec('toparlan');
        }
        break;
      }
      case 'toparlan':
        this.comel(0, dt);
        if (this.t >= TOPARLAN) { this.hak.birak(this); this.durumaGec('dolas'); }
        break;
      case 'sarsildi':
        this.ic.rotation.z = 0.25 * Math.sin(Math.min(1, this.t / SARSILMA) * Math.PI);
        if (this.t >= SARSILMA) { this.ic.rotation.z = 0; this.durumaGec('dolas'); }
        break;
      case 'yerde':
        // Yan yatar: vurma (ve bitirme) fırsatı.
        if (!this.model.hazir) {
          this.ic.rotation.z = Math.min(1, this.t / 0.2) * 1.35;
          this.ic.position.y = 0.05;
        } else this.yanYat(THREE.MathUtils.smoothstep(this.t, 0, 0.25));
        if (this.t >= YERDE) {
          if (!this.model.hazir) { this.ic.rotation.z = 0; this.ic.position.y = 0; }
          this.denge = this.azamiDenge;
          this.durumaGec('dolas');
        }
        break;
      case 'duraksa':
        // Kart 09: arkadaşı öldü; kısa durur (kurt için yalnız durma), sonra sırasına döner.
        yuz(4);
        this.comel(0.05, dt);
        if (this.t >= this.duraksaSure) { this.cemberAci = benimAcim; this.durumaGec('dolas'); }
        break;
      case 'kacis': {
        if (this.t < dt * 1.5) this.kacisYon.set(-dx / uzak, 0, -dz / uzak);
        this.comel(0, dt);
        const m = this.hr.yuru(dt, this.kacisYon.x, this.kacisYon.z, KACIS_HIZ);
        this.tasi(k.x + m.x, k.z + m.z);
        yuz(10, Math.atan2(this.kacisYon.x, this.kacisYon.z));
        adimHiz = this.hr.hiz;
        if (this.t >= KACIS_KAYBOL) this.grup.visible = false;
        break;
      }
      case 'olu':
        this.dusus = Math.min(1, this.dusus + dt / 0.35);
        if (!this.model.hazir) {
          this.ic.rotation.z = 1.5 * this.dusus;
          this.ic.position.y = 0.05 * this.dusus;
        } else this.yanYat(THREE.MathUtils.smoothstep(this.dusus, 0, 1));
        if (this.t >= OLUM_KAYBOL) this.grup.visible = false;
        break;
    }
    // Kart 11: yürümediği karede frenler (uyarıda sert); atılma kendi eğrisiyle gider, ölünce durur. Dönüş sınırlı.
    if (this.durum === 'olu' || this.durum === 'atil') this.hr.dur();
    else {
      const m = this.hr.frenle(dt, this.durum === 'uyari' ? SERT_FREN : HAREKET.kurt.fren);
      if (m.x || m.z) this.tasi(k.x + m.x, k.z + m.z);
      if (this.durum !== 'yerde') adimHiz = Math.max(adimHiz, this.hr.yerHiz); // Kart 12: ayrışma itmesi dahil
    }
    this.bakis = donusSinirla(this.oncekiBakis, this.bakis, HAREKET.kurt.donus, dt);
    this.oncekiBakis = this.bakis;
    this.ic.rotation.y = this.bakis;
    // Modelde yan yatıştan kalkış yumuşak (devrilme bitince bir karede dikilmesin).
    if (this.model.hazir && this.durum !== 'yerde' && this.durum !== 'olu' && this.durum !== 'sarsildi' && this.durum !== 'atil') {
      const s = Math.min(1, dt * 10);
      this.ic.rotation.z -= this.ic.rotation.z * s;
      this.ic.position.y -= this.ic.position.y * s;
    }
    // Bacaklar ve kuyruk: koşarken sallanır.
    const sal = adimHiz > 0.2 ? Math.sin(sn * (8 + adimHiz)) * Math.min(0.7, adimHiz * 0.12) : 0;
    this.bacaklar.forEach((b, i) => { b.rotation.x = (i === 0 || i === 3 ? 1 : -1) * sal; });
    this.kuyruk.rotation.x = this.durum === 'uyari' ? 0.1 : 0.5 + sal * 0.3;
    // Kart 12: klip hızı yerdeki gerçek hıza bağlı (çarpışma/itişme yüzünden istenen hızdan yavaş kalabilir).
    const yerde = dt > 0 ? Math.min(15, Math.hypot(k.x - this.oncekiKonum.x, k.z - this.oncekiKonum.z) / dt) : 0;
    this.oncekiKonum.copy(k);
    if (adimHiz > 0) adimHiz = yerde;
    if (this.canli) efekt.kosuTozu(this, k, adimHiz, dt); // Kart 15: koşan kurdun ardında seyrek toz (kuru zeminde)
    this.model.guncelle(dt, {
      durum: this.durum === 'duraksa' ? 'bekle' : this.durum === 'ara' || this.durum === 'don' ? 'yaklas' : this.durum, t: this.t, hiz: adimHiz, uyariOran: this.uyariOran, atilOran: this.atilOran,
      onder: this.onder, parlama: this.parlama, bas: aciFark(this.bakHedef, this.bakis),
    });

    if (this.canli) {
      for (const o of this.suru.kurtlar) {
        if (o === this || !o.canli) continue;
        const ax = k.x - o.konum.x;
        const az = k.z - o.konum.z;
        const a = Math.hypot(ax, az);
        if (a > 1e-4 && a < ARA_MESAFE) {
          this.hr.itildi(ax, az, a, ARA_MESAFE); // Kart 11: konuma değil hıza
          if (a < AYRISMA_SERT) { const it = ((AYRISMA_SERT - a) / a) * 0.5; this.tasi(k.x + ax * it, k.z + az * it); }
        }
      }
      const m = this.hr.ayris(dt);
      if (m.x || m.z) this.tasi(k.x + m.x, k.z + m.z);
    }

    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.6;
    this.isaretler(sn, dt, oyuncu);
  }

  /** Model: kurt yanına yatar (o: 0 ayakta, 1 yan yatmış). Gövde ekseninde ~85°, yarı genişlik kadar kalkık. */
  private yanYat(o: number): void {
    this.ic.rotation.z = 1.48 * o;
    this.ic.position.y = KURT_YAN_YUKSEK * (this.onder ? 1.3 : 1) * o;
  }

  /** Sürüde oyuncunun önüne en yakın duran (oyalayıcı). */
  private ondekiKurt(oyuncu: THREE.Vector3, bakis: number): Kurt | null {
    let en: Kurt | null = null;
    let enAci = Infinity;
    for (const o of this.suru.kurtlar) {
      if (!o.canli || o.durum !== 'dolas') continue;
      const a = Math.abs(aciFark(Math.atan2(o.konum.x - oyuncu.x, o.konum.z - oyuncu.z), bakis));
      if (a < enAci) { enAci = a; en = o; }
    }
    return en;
  }

  /** Gövdeyi eğer (hırlama/pusu duruşu): 0 dik, 0,3 iyice yere yakın. */
  private comel(h: number, dt: number): void {
    this.bas.position.y += (0.82 - h * 1.2 - this.bas.position.y) * Math.min(1, 10 * dt);
  }

  private isaretler(sn: number, dt: number, oyuncu: THREE.Vector3): void {
    const p = this.konum;
    const q = this.kamera.quaternion;
    const algida = this.durum === 'bos' || this.durum === 'ara' || this.durum === 'don';
    this.isaret.guncelle(dt, p, algida ? this.suphe : 0, false, Math.hypot(p.x - oyuncu.x, p.z - oyuncu.z), !this.canli);
    this.isaret.sprite.position.y += p.y; // Kart 17: yükseltide yerden ölçülür (deneme alanında p.y = 0)
    const uyariyor = this.durum === 'uyari' || this.durum === 'atil';
    this.beyaz.visible = uyariyor && !this.kirmizi;
    this.kirmiziIsaret.visible = uyariyor && this.kirmizi === true;
    if (uyariyor) {
      const sure = ayar.uyariSure * (this.kirmizi ? 1.15 : UYARI_CARPAN);
      const o = this.durum === 'atil' ? 1 : Math.min(1, this.t / sure);
      const isaret = this.kirmizi ? this.kirmiziIsaret : this.beyaz;
      isaret.position.set(p.x, p.y + 2.75, p.z);
      isaret.quaternion.copy(q);
      isaret.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      uyariOklari.bildir(p, this.kirmizi === true, o);
    }
    this.cubuklar.visible = this.canli && (this.savas.hedef === this || sn - this.sonVurulma < CUBUK_GORUNUR);
    if (this.cubuklar.visible) {
      this.cubuklar.position.set(p.x, p.y + 1.6, p.z);
      this.cubuklar.quaternion.copy(q);
      this.canCubuk.oran(this.can / this.azamiCan);
      this.dengeCubuk.oran(this.denge / this.azamiDenge);
    }
  }
}

export function yildiz(dis: number, ic: number, uc: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < uc * 2; i++) {
    const r = i % 2 === 0 ? dis : ic;
    const a = (i / (uc * 2)) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}
