import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import { Cubuk } from './dusman';
import { yildiz } from './kurt';
import { derinSes, kalkanKirildiSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { KatirModel, KATIR_OMUZ } from './katirModel';

// Kart 21 (#109): Malgun'un boz katırı ("боз качыр", Karalayev c.1, L.61351 civarı). Binicisiz ayrı bir düşman; yalnız
// Sarı-Bel arenasında, Aşama 2'nin ikinci yarısında Malgun ıslıkla çağırır. Duvara paralel, oyuncunun hizasında
// (duvardan 3–6,5 m) kırmızı şeritle uyarır, koşar; sonra sendeler (2 sn vurma penceresi), karşı uca yürür.
// Uyarlama (B.7): destanda katırı Sırgak vurur, katır saldırmaz; oyunda Malgun'un çağırdığı saldırgandır. Ölümü kısa,
// onurlu bir yıkılış: yan yatar, yerde kalır (kan yok, #91 kaçmaz). Sayılar savaş tasarımcısının (Kart 20 §2).

const CAN = 90;
const UYARI = 1.4; // sn: şahlanma ve şerit
const PARLA = 0.4; // sn: uyarının son parlaması
const HIZ = 12; // m/sn
const HASAR = 25;
const YAVASLA = 0.5; // sn (12 → 0 m/sn, ~3 m)
const SENDELE = 2.0; // sn: vurma penceresi
const GELIS_HIZ = 5; // m/sn: arena dışından çizgi ucuna (yürüyüş klibinin sınırında; ayak kayması)
const DONUS_HIZ = 5; // m/sn: karşı uca yürüyüş
const SERIT_UYARI = 3.0; // m: uyarı şeridi
const SERIT_HASAR = 2.4; // m: hasar alanı
const YANA = 1.3; // m: şerit ortasından bu kadar yana çıkan kurtulur (hasar alanı yarısı + gövde payı)
const ON = 2.6, ARKA = 2.4; // m: gövdenin önü ve arkası (çarpma kutusu, çizgi boyunca)
const UC_PAY = 1; // m: kiriş ucundan pay
const CIZGI_EN_AZ = 3, CIZGI_EN_COK = 6.5; // m: duvardan
const CIZGI_KAYMA = 2.0; // m/sn: uyarıda çizginin oyuncuyu izleme hızı; son 0,4 sn parlamada kilitli (savaş tasarımcısı)
const MALGUN_PAY = 3 + SERIT_UYARI / 2; // m: Malgun şerit kenarından ≥3 m (çizgi ortasından 4,5 m)
const CUBUK_GORUNUR = 3;
const YIKILIS = 0.8; // sn
const GELIS_BEKLE = 6; // sn: Malgun yolu açmazsa bu kadar sonra yine de uyarır

export type KatirDurum = 'yok' | 'gelis' | 'uyari' | 'hucum' | 'yavasla' | 'sendele' | 'donus' | 'bekle' | 'urk' | 'yerde';

export interface KatirArena { x: number; z: number; r: number; y: number }

export class Katir implements Hedef {
  readonly ad = 'Katır';
  readonly bitirilebilir = false;
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private model: KatirModel;
  private govdeMat: THREE.MeshStandardMaterial;

  can = CAN;
  durum: KatirDurum = 'yok';
  t = 0;
  bakis = 0;
  /** Çizginin duvardan uzaklığı (m) ve x uçları; hücum yönü (+1 doğuya, −1 batıya). */
  cizgiD = 4;
  yon = 1;
  /** Bu çağrıda koşulan yol (m) ve çarptı mı. */
  private gitti = 0;
  private vurdu = false;
  private hiz = 0;
  private sahlan = 0;
  private yatis = 0;
  private parlama = 0;
  private sonVurulma = -Infinity;
  /** Deneme için: son hücumun sonucu ('darbe aldın' / 'kaçtın' / null = kurtuldu). */
  sonSonuc: string | null = null;
  hucumSayisi = 0;
  /** Malgun şeritten çekilmeyi bitirdi mi (malgun.ts her kare yazar); bitmeden şaha kalkılmaz (en çok GELIS_BEKLE sn). */
  malgunHazir = true;

  private serit: THREE.Group;
  private seritCerceve: THREE.Mesh;
  private seritDolgu: THREE.Mesh;
  private kirmiziIsaret: THREE.Mesh;
  private canCubuk = new Cubuk(0xd0453a, 1.2, 0.08);

  constructor(
    sahne: THREE.Scene,
    private arena: KatirArena,
    private savas: Savas,
    private savunma: Savunma,
    private kamera: THREE.Camera,
  ) {
    // Yer tutucu (model yüklenene kadar): kül gri gövde, dört bacak, baş.
    this.govdeMat = new THREE.MeshStandardMaterial({ color: 0x8a8279, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0 });
    const parca = (g: THREE.BufferGeometry, x: number, y: number, z: number) => { const m = new THREE.Mesh(g, this.govdeMat); m.position.set(x, y, z); m.castShadow = true; this.ic.add(m); return m; };
    parca(new THREE.BoxGeometry(1.3, 1.3, 3.6), 0, 2.2, 0);
    for (const [x, z] of [[-0.45, 1.4], [0.45, 1.4], [-0.45, -1.4], [0.45, -1.4]]) parca(new THREE.BoxGeometry(0.3, 1.6, 0.3), x, 0.8, z);
    parca(new THREE.BoxGeometry(0.6, 1.4, 0.6), 0, 3.1, 2.0).rotation.x = 0.6;
    this.grup.add(this.ic);
    this.model = new KatirModel(this.ic, [...this.ic.children]);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = KATIR_OMUZ * 0.7;
    this.grup.add(this.tutamak);

    // Şerit (E.2 kırmızı = kaç; sinematograf): koyu kırmızı çerçeve (3,0 m) + önden arkaya dolan hasar alanı (2,4 m).
    this.serit = new THREE.Group();
    const duz = (en: number, renk: number, op: number, sira: number) => {
      const g = new THREE.PlaneGeometry(1, en);
      g.rotateX(-Math.PI / 2);
      g.translate(0.5, 0, 0); // x: 0 → 1 (çizgi boyunca ölçeklenir)
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }));
      m.renderOrder = sira;
      this.serit.add(m);
      return m;
    };
    this.seritCerceve = duz(SERIT_UYARI, 0x4a0a06, 0.55, 2);
    this.seritDolgu = duz(SERIT_HASAR, 0xc0281c, 0.7, 3);
    this.seritDolgu.position.y = 0.01;
    this.serit.visible = false;
    this.kirmiziIsaret = new THREE.Mesh(
      new THREE.ShapeGeometry(yildiz(0.55, 0.19, 6)),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, depthTest: false, transparent: true, side: THREE.DoubleSide }),
    );
    this.kirmiziIsaret.renderOrder = 11;
    this.kirmiziIsaret.visible = false;
    this.canCubuk.grup.visible = false;
    sahne.add(this.grup, this.serit, this.kirmiziIsaret, this.canCubuk.grup);
    savas.hedefler.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  /** Hedef alınır mı: çağrıldıysa ve ayaktaysa. */
  get canli(): boolean { return this.durum !== 'yok' && this.durum !== 'yerde' && this.durum !== 'urk'; }
  get yerde(): boolean { return this.durum === 'yerde'; }
  /** Malgun bunu çağırabilir mi (ayakta, saldırmıyor, Aşama 3'te ürkmemiş). */
  get cagrilabilir(): boolean { return this.durum === 'yok' || this.durum === 'bekle'; }
  /** Uyarıdan sendelemenin sonuna dek: Malgun saldırı başlatmaz (E.3, vurma penceresi). */
  get etkin(): boolean { return ['gelis', 'uyari', 'hucum', 'yavasla', 'sendele'].includes(this.durum); }
  /** E.3: saldıran sayılır. */
  get saldiriyor(): boolean { return this.durum === 'uyari' || this.durum === 'hucum'; }
  /** Sinematograf koşulu A ve B: uyarı ve hücum süresince kamera duvar normaline döner, geri ve dik çekilir. */
  get kameraIste(): boolean { return this.durum === 'uyari' || this.durum === 'hucum' || this.durum === 'yavasla'; }
  /** Malgun'un bu z'de arenada (yay kenarından 1,1 m içeride) kalabileceği en büyük |x − orta| (şerit payı öncelikli). */
  malgunYanSinir(z: number): number {
    const R = this.arena.r - 1.1, d = z - this.arena.z;
    return Math.sqrt(Math.max(0, R * R - d * d)) - 0.05;
  }
  /** Arenanın ortası (x): Malgun'un çekilme yanı için. */
  get merkezX(): number { return this.arena.x; }
  /** Çizginin z'si (dünya). */
  get cizgiZ(): number { return this.arena.z + this.cizgiD; }
  /** Malgun'un çizgi ortasından en az bu kadar güneyde durması (şeritten ≥3 m). */
  get malgunEnAzZ(): number { return this.cizgiZ + MALGUN_PAY; }
  /** Islık sırasında (çizgi henüz seçilmeden): oyuncunun yerine göre seçilecek çizgiden Malgun'un payı. */
  malgunEnAzZTahmin(oyuncu: THREE.Vector3): number { return this.arena.z + this.cizgiSec(oyuncu) + MALGUN_PAY; }

  /** Çizginin uçları (kiriş − 1 m pay her uçta). */
  private uclar(d = this.cizgiD): [number, number] {
    const y = Math.sqrt(Math.max(0, this.arena.r * this.arena.r - d * d)) - UC_PAY;
    return [this.arena.x - y, this.arena.x + y];
  }

  sifirla(): void {
    this.can = CAN;
    this.hucumSayisi = 0;
    this.sonSonuc = null;
    this.yatis = 0;
    this.sahlan = 0;
    this.hiz = 0;
    this.durumaGec('yok');
    this.grup.visible = false;
    this.grup.position.set(this.arena.x, this.arena.y, this.arena.z + CIZGI_EN_AZ);
  }

  durumSatiri(): string {
    return `Katır: can ${Math.round(this.can)}/${CAN} · ${this.durum} · çizgi duvardan ${this.cizgiD.toFixed(1)} m · hücum ${this.hucumSayisi}`;
  }

  private durumaGec(d: KatirDurum): void {
    this.durum = d;
    this.t = 0;
    if (d === 'uyari') derinSes(); // yer tutucu ses (Kart 21: yeni ses yok)
    if (d === 'sendele') this.savunma.metin('Katır sendeliyor! Vur', '#f2c85b');
  }

  /** Oyuncunun duvardan uzaklığına göre çizgi (3–6,5 m, #109). Malgun şeritle çakışmasın diye kendisi çekilir (malgun.ts). */
  private cizgiSec(oyuncu: THREE.Vector3): number {
    return THREE.MathUtils.clamp(oyuncu.z - this.arena.z, CIZGI_EN_AZ, CIZGI_EN_COK);
  }

  /** Malgun'un ıslığı (Kart 21): katır gelir (ilk kez arena kenarından), çizgi ucunda şaha kalkar. */
  cagir(oyuncu: THREE.Vector3): void {
    if (!this.cagrilabilir) return;
    this.cizgiD = this.cizgiSec(oyuncu);
    const [x1, x2] = this.uclar();
    if (this.durum === 'yok') {
      // İlk çağrı: oyuncudan uzak uçtan, arenanın dışından (yay kenarının 4 m ötesi) girer.
      this.yon = Math.abs(oyuncu.x - x1) > Math.abs(oyuncu.x - x2) ? 1 : -1;
      const bas = this.yon > 0 ? x1 : x2;
      this.grup.position.set(bas - this.yon * 5, this.arena.y, this.cizgiZ);
      this.grup.visible = true;
    } else {
      // Sonraki çağrılar: bulunduğu uca yakın uçtan.
      this.yon = Math.abs(this.konum.x - x1) < Math.abs(this.konum.x - x2) ? 1 : -1;
    }
    this.bakis = this.yon > 0 ? Math.PI / 2 : -Math.PI / 2;
    this.durumaGec('gelis');
  }

  /** Aşama 3'e geçiş (#91, Kart 21): canı kalsa da yerinde ürker ve çöker; arenadan çıkmaz. */
  urk(): void {
    if (!this.canli) return;
    // Arena dışından gelirken ürkerse çizgi ucunda çöker (arenada kalır).
    if (this.durum === 'gelis') { const [x1, x2] = this.uclar(); this.konum.set(this.yon > 0 ? x1 : x2, this.arena.y, this.cizgiZ); }
    this.durumaGec('urk');
  }

  vurul(yon: THREE.Vector2, _guc: number, hasar: number): void | 'kalkan' {
    if (!this.canli) return 'kalkan';
    this.can -= hasar;
    this.parlama = 1;
    this.sonVurulma = oyunSaati() / 1000;
    void yon;
    if (this.can <= 0) {
      this.can = 0;
      this.durumaGec('yerde');
      kalkanKirildiSesi();
      this.savunma.metin('Katır yere serildi', '#f2c85b');
    }
  }

  bitir(): void { /* katırın bitiricisi yok */ }

  guncelle(dt: number, oyuncu: THREE.Vector3): void {
    if (this.durum === 'yok') { this.isaretler(false, 0); return; }
    this.t += dt;
    const p = this.konum;
    const [x1, x2] = this.uclar();
    const bas = this.yon > 0 ? x1 : x2, son = this.yon > 0 ? x2 : x1;
    let seritOran = -1; // ≥0: şerit görünür, dolum oranı
    this.sahlan = 0;
    switch (this.durum) {
      case 'gelis': {
        // Çizgi ucuna koşar (çizgi oyuncuyu izler).
        this.cizgiD += THREE.MathUtils.clamp(this.cizgiSec(oyuncu) - this.cizgiD, -CIZGI_KAYMA * dt, CIZGI_KAYMA * dt);
        const hx = bas - p.x, hz = this.cizgiZ - p.z, L = Math.hypot(hx, hz);
        this.hiz = GELIS_HIZ;
        if (L < 0.3) {
          p.set(bas, this.arena.y, this.cizgiZ);
          this.hiz = 0;
          this.bakis = this.yon > 0 ? Math.PI / 2 : -Math.PI / 2;
          if (this.malgunHazir || this.t > GELIS_BEKLE) this.durumaGec('uyari'); // Malgun şeritten çekilene dek çizgi ucunda bekler
          break;
        }
        const adim = Math.min(L, GELIS_HIZ * dt);
        p.x += (hx / L) * adim; p.z += (hz / L) * adim;
        this.bakis = Math.atan2(hx, hz);
        break;
      }
      case 'uyari': {
        // Şaha kalkar (1,4 sn); şerit önden arkaya dolar; çizgi oyuncuyu izler, parlama başlayınca (son 0,4 sn) kilitlenir.
        if (this.t < UYARI - PARLA) this.cizgiD += THREE.MathUtils.clamp(this.cizgiSec(oyuncu) - this.cizgiD, -CIZGI_KAYMA * dt, CIZGI_KAYMA * dt);
        p.set(bas, this.arena.y, this.cizgiZ);
        this.hiz = 0;
        const hedefBakis = this.yon > 0 ? Math.PI / 2 : -Math.PI / 2;
        this.bakis += Math.atan2(Math.sin(hedefBakis - this.bakis), Math.cos(hedefBakis - this.bakis)) * Math.min(1, 8 * dt);
        const o = Math.min(1, this.t / UYARI);
        this.sahlan = o < 0.4 ? THREE.MathUtils.smoothstep(o, 0, 0.4) : o < 0.75 ? 1 - 0.08 * Math.sin((o - 0.4) * 18) : 1 - THREE.MathUtils.smoothstep(o, 0.75, 1);
        seritOran = Math.min(1, this.t / (UYARI - PARLA));
        if (this.t >= UYARI) {
          this.bakis = hedefBakis;
          this.gitti = 0;
          this.vurdu = false;
          this.sonSonuc = null;
          this.hucumSayisi++;
          this.durumaGec('hucum');
        }
        break;
      }
      case 'hucum': {
        const L = Math.max(0.5, Math.abs(son - bas) - HIZ * YAVASLA / 2); // yavaşlama yolu (3 m) çizginin içinde kalır
        const adim = HIZ * dt;
        p.x += this.yon * adim;
        this.gitti += adim;
        this.hiz = HIZ;
        seritOran = 1;
        this.carpma(oyuncu);
        if (this.gitti >= L) this.durumaGec('yavasla');
        break;
      }
      case 'yavasla': {
        this.hiz = HIZ * Math.max(0, 1 - this.t / YAVASLA);
        p.x += this.yon * this.hiz * dt;
        seritOran = 1; // çarpma sürdükçe şerit (soluk) görünür
        this.carpma(oyuncu);
        if (this.t >= YAVASLA) this.durumaGec('sendele');
        break;
      }
      case 'sendele':
        // Yerinde sendeler (bekleme klibi + kodla yalpalama; yürümez, ayak kaymaz).
        this.hiz = 0;
        if (this.t >= SENDELE) { this.yon = -this.yon; this.bakis = this.yon > 0 ? Math.PI / 2 : -Math.PI / 2; this.durumaGec('donus'); }
        break;
      case 'donus': {
        // Karşı uca yürür (saldırmaz, arenada kalır).
        const hedefX = this.yon > 0 ? x2 : x1;
        const kalan = hedefX - p.x;
        this.hiz = DONUS_HIZ;
        p.x += Math.sign(kalan) * Math.min(Math.abs(kalan), DONUS_HIZ * dt);
        if (Math.abs(kalan) < 0.05) { this.hiz = 0; this.yon = -this.yon; this.bakis = this.yon > 0 ? Math.PI / 2 : -Math.PI / 2; this.durumaGec('bekle'); }
        break;
      }
      case 'bekle':
        this.hiz = 0;
        break;
      case 'urk':
        this.sahlan = 0.35 * Math.sin(Math.min(1, this.t / 0.6) * Math.PI);
        if (this.t >= 0.6) this.durumaGec('yerde');
        break;
      case 'yerde':
        this.hiz = 0;
        break;
    }
    this.yatis = this.durum === 'yerde' ? Math.min(1, this.t / YIKILIS) : 0;
    this.ic.rotation.y = this.bakis;
    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.5;
    // Yer tutucu yan yatış (model yoksa).
    if (!this.model.hazir) { this.ic.rotation.z = (Math.PI / 2) * this.yatis; this.ic.rotation.x = -0.6 * this.sahlan; }
    this.model.guncelle(dt, { durum: this.durum, t: this.t, hiz: this.hiz, sahlan: this.sahlan, yatis: this.yatis, parlama: this.parlama });
    this.seritCiz(seritOran, bas, son);
    this.isaretler(this.durum === 'uyari', Math.min(1, this.t / UYARI));
  }

  /** Hücumda çarpma: oyuncu gövdenin boyunda ve şerit ortasına 1,3 m'den yakınsa (bir kez). Savrulma yok. */
  private carpma(oyuncu: THREE.Vector3): void {
    if (this.vurdu) return;
    const boyunca = (oyuncu.x - this.konum.x) * this.yon;
    const yana = Math.abs(oyuncu.z - this.cizgiZ);
    if (boyunca > ON || boyunca < -ARKA || yana >= YANA) return;
    this.vurdu = true;
    const oyuncuYon = Math.atan2(oyuncu.x - this.konum.x, oyuncu.z - this.konum.z);
    const s = this.savunma.coz(true, 0, oyuncuYon, oyuncuYon, HASAR, 'Katır (hücum)', 1);
    this.sonSonuc = s;
    this.savas.etki(0.1, 0.6);
  }

  private seritCiz(oran: number, bas: number, son: number): void {
    this.serit.visible = oran >= 0;
    if (!this.serit.visible) return;
    const L = Math.abs(son - bas);
    this.serit.position.set(bas, this.arena.y + 0.05, this.cizgiZ);
    this.serit.rotation.y = this.yon > 0 ? 0 : Math.PI;
    this.seritCerceve.scale.x = L;
    this.seritDolgu.scale.x = Math.max(0.001, L * oran);
    const m = this.seritDolgu.material as THREE.MeshBasicMaterial;
    const parla = this.durum === 'uyari' && this.t > UYARI - PARLA;
    m.color.setHex(parla ? 0xff3a22 : 0xc0281c);
    m.opacity = parla ? 0.75 + 0.2 * Math.sin(this.t * 40) : this.durum === 'uyari' ? 0.7 : 0.35;
  }

  private isaretler(uyari: boolean, o: number): void {
    const p = this.konum;
    this.kirmiziIsaret.visible = uyari;
    if (uyari) {
      this.kirmiziIsaret.position.set(p.x, p.y + KATIR_OMUZ + 2.0, p.z);
      this.kirmiziIsaret.quaternion.copy(this.kamera.quaternion);
      this.kirmiziIsaret.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      uyariOklari.bildir(p, true, o);
    }
    const sn = oyunSaati() / 1000;
    const c = this.canCubuk.grup;
    c.visible = this.canli && (this.savas.hedef === this || sn - this.sonVurulma < CUBUK_GORUNUR || this.durum === 'sendele');
    if (c.visible) {
      c.position.set(p.x, p.y + KATIR_OMUZ + 1.2, p.z);
      c.quaternion.copy(this.kamera.quaternion);
      this.canCubuk.oran(this.can / CAN);
    }
  }
}
