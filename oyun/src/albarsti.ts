import * as THREE from 'three';
import type { Carpisma } from './sahne';
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import { ayar } from './ayarlar';
import { cinSesi, supheSesi, kalkanKirildiSesi, savurusSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { PatronCubugu } from './patronCubugu';
import { AlbarstiModel } from './albarstiModel';

// Adım 7.6c (Karar #57): Albarstı (Bölüm 2, Altay geçidi). 3.2/3.4/4.4: uzun dağınık kızıl-sarı saç, bakır tırnak;
// yalnız kartal görür; keçi, sarı köpek, çam ağacı kılığına girer; demirden ve kırmızıdan korkar; saçını kesenin
// buyruğuna girer (D1, D2, K17). Öldürülmez, bağlanır (#23). Lohusa yönü gösterilmez (1.5): bir kar ruhu.
// Görünüş A (kullanıcı): insan dışı kar ruhu, yüzü belirsiz.
// Oyun: Aşama 1 görünmez, arkadan pençe (beyaz; karda ayak izi, fısıltı); Güç = Akşumkar, onu görünür kılar ·
// Aşama 2 (%66) üç kılık, biri gerçek; Akşumkar gerçeğin üstünde döner; sahteye vurursan arkadan saldırır ·
// Aşama 3 (%33) bütün kılıklar saldırır · Son: Vuruş → demir bıçakla saçını keser. Demir kazıklı ocak közü: yaklaşamaz 🎮 (#62).

const CAN = 120;
const MERKEZ = { x: -5, z: 58 };
const ARENA_R = 14;
const SAVAS_MENZIL = 20;
const PENCE_MENZIL = 2.4;
const PENCE_HASAR = 15;
const SAHTE_HASAR = 8;
const SERSEM = 2.0;
const AKSUMKAR_SURE = 4;
const AKSUMKAR_BEKLE = 7;
const OCAK_R = 2.6;
const OCAKLAR = [{ x: -11, z: 53 }, { x: 2, z: 54 }, { x: -5, z: 66 }];

type Durum = 'bekliyor' | 'gizli' | 'sokul' | 'uyari' | 'sersem' | 'kiliklar' | 'gecis' | 'diz' | 'bagli';
type KilikTur = 'keci' | 'kopek' | 'cam';

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

/** Kılık: keçi, sarı köpek ya da çam ağacı. Biri gerçek (vurulunca Albarstı'nın canı gider). */
class Kilik implements Hedef {
  readonly patron = true; // 7.7a: Kırk Çilten patrona saldırmaz
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  readonly ad: string;
  gercek = false;
  aktif = false;
  private dagil = 0;
  saldiriT = 0;
  uyariT = -1;
  private mat: THREE.MeshStandardMaterial;

  constructor(readonly tur: KilikTur, sahne: THREE.Scene, private sahip: Albarsti) {
    this.ad = tur === 'keci' ? 'keçi' : tur === 'kopek' ? 'sarı köpek' : 'çam ağacı';
    const renk = tur === 'keci' ? 0x8a7a64 : tur === 'kopek' ? 0xd9a33a : 0x2f5a3a;
    this.mat = new THREE.MeshStandardMaterial({ color: renk, roughness: 0.9, transparent: true, emissive: 0xffffff, emissiveIntensity: 0 });
    const m = (geo: THREE.BufferGeometry, x: number, y: number, z: number) => {
      const p = new THREE.Mesh(geo, this.mat);
      p.position.set(x, y, z);
      p.castShadow = true;
      this.grup.add(p);
      return p;
    };
    if (tur === 'cam') {
      m(new THREE.ConeGeometry(0.9, 2.6, 10), 0, 1.6, 0);
      m(new THREE.CylinderGeometry(0.12, 0.15, 0.5, 6), 0, 0.25, 0);
    } else {
      const b = tur === 'keci' ? 1 : 0.85;
      m(new THREE.BoxGeometry(0.4 * b, 0.4 * b, 0.9 * b), 0, 0.65 * b, 0);
      m(new THREE.BoxGeometry(0.25 * b, 0.3 * b, 0.35 * b), 0, 0.95 * b, 0.55 * b);
      for (const [x, z] of [[-0.13, 0.3], [0.13, 0.3], [-0.13, -0.3], [0.13, -0.3]]) m(new THREE.BoxGeometry(0.08, 0.45 * b, 0.08), x * b, 0.22 * b, z * b);
      if (tur === 'keci') { m(new THREE.ConeGeometry(0.04, 0.3, 5), -0.07, 1.25, 0.5); m(new THREE.ConeGeometry(0.04, 0.3, 5), 0.07, 1.25, 0.5); }
    }
    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(tur === 'cam' ? 1.1 : 0.8, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 0.9;
    this.grup.add(this.tutamak);
    this.grup.visible = false;
    sahne.add(this.grup);
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.aktif && this.dagil === 0; }
  get bitirilebilir(): boolean { return false; }

  kur(x: number, z: number, gercek: boolean): void {
    this.grup.position.set(x, 0, z);
    this.gercek = gercek;
    this.aktif = true;
    this.dagil = 0;
    this.saldiriT = 1.5 + Math.random() * 2;
    this.uyariT = -1;
    this.grup.visible = true;
    this.grup.scale.setScalar(1);
    this.mat.opacity = 1;
  }

  kaldir(): void { this.aktif = false; this.grup.visible = false; this.uyariT = -1; }

  /** Sahte: karda dağılır. */
  dagit(): void { this.dagil = 0.001; this.uyariT = -1; }

  vurul(yon: THREE.Vector2, guc: number, hasar: number): void | 'kalkan' {
    if (!this.canli) return;
    if (this.gercek) {
      this.mat.emissiveIntensity = 0.8;
      this.grup.position.x += yon.x * 0.25 * guc;
      this.grup.position.z += yon.y * 0.25 * guc;
      this.sahip.hasarAl(hasar);
    } else {
      this.dagit();
      this.sahip.sahteVuruldu();
    }
  }

  bitir(): void { /* kılıklar bitirilmez */ }

  guncelle(dt: number, oyuncu: THREE.Vector3): void {
    if (!this.aktif) return;
    if (this.dagil > 0) {
      this.dagil = Math.min(1, this.dagil + dt / 0.5);
      this.grup.scale.setScalar(1 + this.dagil * 0.6);
      this.mat.opacity = 1 - this.dagil;
      if (this.dagil >= 1) this.kaldir();
      return;
    }
    this.mat.emissiveIntensity = Math.max(0, this.mat.emissiveIntensity - dt * 6);
    const dx = oyuncu.x - this.grup.position.x;
    const dz = oyuncu.z - this.grup.position.z;
    const d = Math.hypot(dx, dz) || 1e-4;
    if (this.tur !== 'cam') this.grup.rotation.y = Math.atan2(dx, dz);
    // Yavaşça sokulur (çam ağacı kımıldamaz gibi, ama o da sürünür).
    if (d > 2.0 && this.uyariT < 0) {
      const v = (this.tur === 'cam' ? 0.6 : 1.4) * dt;
      this.grup.position.x += (dx / d) * v;
      this.grup.position.z += (dz / d) * v;
    }
    this.grup.position.y = this.tur === 'cam' ? 0.05 * Math.sin(performance.now() / 300) : 0;
  }
}

export class Albarsti implements Hedef {
  readonly ad = 'Albarstı';
  readonly patron = true; // 7.7a: Kırk Çilten patrona saldırmaz
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private model: AlbarstiModel;
  private sac: THREE.Mesh[] = [];
  private ruhMat: THREE.MeshStandardMaterial;
  private sacMat: THREE.MeshStandardMaterial;
  private kilikler: Kilik[];
  private kartal = new THREE.Group();
  private kar: THREE.Points;
  private izler: THREE.Mesh[] = [];
  private izYas: number[] = [];
  private izSira = 0;
  private sonIz = new THREE.Vector3();
  private beyaz: THREE.Group;
  private cubuk = new PatronCubugu();
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = CAN;
  asama = 1;
  private asamaBasiCan = CAN;
  private durum: Durum = 'bekliyor';
  private t = 0;
  private bakis = 0;
  private aci = 0; // oyuncunun çevresinde dolanma açısı
  private gizliSure = 2;
  private aksumkar = 0; // kalan görünürlük süresi
  private aksumkarBekle = 0;
  private gucOnce = false;
  private sonrakiAsama = 2;
  private uyariKilik: Kilik | null = null;
  private sonOcakYazi = -Infinity;
  private kozMat!: THREE.MeshStandardMaterial;
  private alevMat!: THREE.MeshBasicMaterial;
  private alevler: THREE.Mesh[] = [];
  private hizliSaldiri = false; // sahteye vurulunca hemen arkadan

  constructor(sahne: THREE.Scene, carpismalar: Carpisma[], private savas: Savas, private savunma: Savunma, private kamera: THREE.Camera) {
    // Karlı geçit: kar örtüsü, çamlar, demir kazıklı ocaklar, yağan kar.
    const karZemin = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R + 4, 48), new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 1 }));
    karZemin.rotation.x = -Math.PI / 2;
    karZemin.position.set(MERKEZ.x, 0.015, MERKEZ.z);
    karZemin.receiveShadow = true;
    sahne.add(karZemin);
    const camMat = new THREE.MeshStandardMaterial({ color: 0x24432e, roughness: 0.9 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      if (Math.abs(aciFark(a, -Math.PI / 2)) < 0.4) continue; // giriş açık
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4, 8), camMat);
      c.position.set(MERKEZ.x + Math.cos(a) * (ARENA_R + 2), 2, MERKEZ.z + Math.sin(a) * (ARENA_R + 2));
      c.castShadow = true;
      sahne.add(c);
    }
    // Karar #62: çaputlu ardıç yerine demir kazık + ocak közü (genel Türk inancında Albastı demirden ve ateşten çekinir;
    // Kırgızlara özgü olduğu doğrulanmadı ❓; kaynak D3: Moldosultanova Avcı ve Borubayeva 2019, s. 1807). Dinî sembol değil (B.5).
    const tasMat = new THREE.MeshStandardMaterial({ color: 0x6f6a64, roughness: 1 });
    const demirMat = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.7, roughness: 0.45 });
    this.kozMat = new THREE.MeshStandardMaterial({ color: 0x4a1a0a, emissive: 0xff6a1a, emissiveIntensity: 1.2, roughness: 1 });
    const tasGeo = new THREE.TorusGeometry(0.45, 0.13, 5, 9);
    const kozGeo = new THREE.SphereGeometry(0.32, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    const kazikGeo = new THREE.CylinderGeometry(0.04, 0.025, 1.5, 6);
    const alevGeo = new THREE.ConeGeometry(0.2, 0.55, 7);
    this.alevMat = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.85, depthWrite: false });
    for (const c of OCAKLAR) {
      const tas = new THREE.Mesh(tasGeo, tasMat);
      tas.rotation.x = -Math.PI / 2;
      tas.position.set(c.x, 0.08, c.z);
      const koz = new THREE.Mesh(kozGeo, this.kozMat);
      koz.scale.y = 0.6;
      koz.position.set(c.x, 0.06, c.z);
      const alev = new THREE.Mesh(alevGeo, this.alevMat);
      alev.position.set(c.x, 0.4, c.z);
      this.alevler.push(alev);
      sahne.add(tas, koz, alev);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const k = new THREE.Mesh(kazikGeo, demirMat);
        k.position.set(c.x + Math.cos(a) * 0.85, 0.6, c.z + Math.sin(a) * 0.85);
        k.rotation.z = Math.cos(a) * 0.12;
        k.rotation.x = -Math.sin(a) * 0.12;
        k.castShadow = true;
        sahne.add(k);
      }
      carpismalar.push({ tur: 'daire', x: c.x, z: c.z, r: 0.6 });
    }
    const kn = 500;
    const kp = new Float32Array(kn * 3);
    for (let i = 0; i < kn; i++) {
      kp[i * 3] = MERKEZ.x + (Math.random() - 0.5) * 34;
      kp[i * 3 + 1] = Math.random() * 8;
      kp[i * 3 + 2] = MERKEZ.z + (Math.random() - 0.5) * 34;
    }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.BufferAttribute(kp, 3));
    this.kar = new THREE.Points(kg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
    sahne.add(this.kar);

    // Albarstı: insan dışı kar ruhu (A). Soluk mavi-beyaz uzun gövde, yüzü belirsiz koyu oval, kızıl-sarı uzun saç, bakır tırnaklar.
    this.ruhMat = new THREE.MeshStandardMaterial({ color: 0x7f9fbd, roughness: 0.6, transparent: true, opacity: 0.85, emissive: 0xffffff, emissiveIntensity: 0 });
    this.sacMat = new THREE.MeshStandardMaterial({ color: 0xd9822e, roughness: 0.7, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const bakir = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.35, metalness: 0.8, transparent: true });
    const yuz = new THREE.MeshBasicMaterial({ color: 0x1a2028, transparent: true, opacity: 0.8 });
    const govde = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.9, 10, 1, true), this.ruhMat);
    govde.position.y = 1.0;
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), this.ruhMat);
    bas.position.y = 2.05;
    const ov = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), yuz);
    ov.position.set(0, 2.03, 0.19);
    this.ic.add(govde, bas, ov);
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.6), this.sacMat);
      const a = (i / 7) * Math.PI * 2;
      s.position.set(Math.sin(a) * 0.15, 1.35, Math.cos(a) * 0.15 - 0.08);
      s.rotation.y = a;
      this.sac.push(s);
      this.ic.add(s);
    }
    for (const x of [-0.42, 0.42]) {
      const kol = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), this.ruhMat);
      kol.position.set(x, 1.3, 0.12);
      kol.rotation.x = -0.6;
      const tirnak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 5), bakir);
      tirnak.position.set(x, 0.95, 0.42);
      tirnak.rotation.x = Math.PI / 2;
      this.ic.add(kol, tirnak);
    }
    this.grup.add(this.ic);
    this.model = new AlbarstiModel(this.ic, [...this.ic.children]);
    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 1.1;
    this.grup.add(this.tutamak);

    // Akşumkar (beyaz şahin/kartal): gövde ve iki kanat.
    const kus = new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.6, emissive: 0xf2c85b, emissiveIntensity: 0.25 });
    const kb = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 6), kus);
    kb.rotation.x = Math.PI / 2;
    const kanat = new THREE.BufferGeometry();
    kanat.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.15, 0.9, 0, -0.1, 0, 0, -0.2]), 3));
    kanat.computeVertexNormals();
    const k1 = new THREE.Mesh(kanat, new THREE.MeshStandardMaterial({ color: 0xf4f0e6, side: THREE.DoubleSide }));
    const k2 = k1.clone();
    k2.scale.x = -1;
    this.kartal.add(kb, k1, k2);
    this.kartal.visible = false;
    this.kartal.scale.setScalar(1.7);

    // Ayak izleri (karda, aşama 1 uyarısı).
    const izMat = new THREE.MeshBasicMaterial({ color: 0x6f7c88, transparent: true, opacity: 0 , depthWrite: false });
    for (let i = 0; i < 14; i++) {
      const iz = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), izMat.clone());
      iz.rotation.x = -Math.PI / 2;
      iz.scale.set(1, 1.6, 1);
      iz.visible = false;
      this.izler.push(iz);
      this.izYas.push(0);
      sahne.add(iz);
    }
    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.beyaz = new THREE.Group();
    for (const m of [new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 40), beyazMat), new THREE.Mesh(new THREE.CircleGeometry(0.12, 28), beyazMat)]) {
      m.renderOrder = 11;
      this.beyaz.add(m);
    }
    this.beyaz.visible = false;
    sahne.add(this.grup, this.kartal, this.beyaz);

    this.kilikler = (['keci', 'kopek', 'cam'] as KilikTur[]).map((t) => new Kilik(t, sahne, this));
    for (const k of this.kilikler) savas.hedefler.push(k);
    this.carp = { tur: 'daire', x: MERKEZ.x, z: MERKEZ.z, r: 0 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'bagli'; }
  get bitirilebilir(): boolean { return this.durum === 'diz'; }
  /** Görünmezken hedef alınmaz: yalnız Akşumkar varken, sersemken ve diz çökünce görünür. */
  get gorunmez(): boolean {
    if (this.durum === 'diz' || this.durum === 'sersem' || this.durum === 'bagli') return false;
    if (this.durum === 'kiliklar' || this.durum === 'gecis' || this.durum === 'bekliyor') return true;
    return this.aksumkar <= 0;
  }

  savasta(oyuncu: THREE.Vector3): boolean {
    return this.durum !== 'bekliyor' && this.durum !== 'bagli' && Math.hypot(oyuncu.x - MERKEZ.x, oyuncu.z - MERKEZ.z) < SAVAS_MENZIL;
  }

  sifirla(): void {
    this.asama = 1;
    this.can = this.asamaBasiCan = CAN;
    this.aksumkar = this.aksumkarBekle = 0;
    for (const k of this.kilikler) k.kaldir();
    this.grup.position.set(MERKEZ.x, 0, MERKEZ.z + 4);
    this.ic.rotation.set(0, 0, 0);
    this.ic.position.y = 0;
    for (const s of this.sac) s.scale.y = 1;
    this.model?.sacKes(false);
    this.durumaGec('bekliyor');
  }

  asamadanDevam(): void {
    if (this.asama < 2 || !this.canli) { this.sifirla(); return; }
    this.can = this.asamaBasiCan;
    this.aksumkar = this.aksumkarBekle = 0;
    for (const k of this.kilikler) k.kaldir();
    this.kiliklaraGec();
  }

  asamayaGec(a: number): void {
    this.sifirla();
    this.asama = a;
    this.can = this.asamaBasiCan = a >= 3 ? CAN * 0.33 : a === 2 ? CAN * 0.66 : CAN;
    if (a >= 2) this.kiliklaraGec(); else this.durumaGec('gizli');
  }

  durumSatiri(): string {
    const g = this.kilikler.filter((k) => k.aktif).map((k) => k.ad + (k.gercek ? '*' : '')).join(',');
    return `Albarstı: aşama ${this.asama} · can ${Math.round(this.can)}/${CAN} · ${this.durum}${this.gorunmez ? ' (görünmez)' : ''} · Akşumkar ${this.aksumkar > 0 ? 'uçuyor' : this.aksumkarBekle > 0 ? `${this.aksumkarBekle.toFixed(1)} sn` : 'hazır'}${g ? ' · ' + g : ''}`;
  }

  private durumaGec(d: Durum): void {
    this.durum = d;
    this.t = 0;
    if (d === 'gizli') this.gizliSure = 1.8 + Math.random() * 1.6;
    if (d === 'uyari') cinSesi();
    if (d === 'sersem') this.savunma.metin('Sersemledi! Vuruş\'a dokun', '#f2c85b');
  }

  private kiliklaraGec(): void {
    // Üç kılık oyuncunun çevresinde belirir; biri gerçek (rastgele).
    const gercek = Math.floor(Math.random() * 3);
    const bas = Math.random() * Math.PI * 2;
    for (const [i, k] of this.kilikler.entries()) {
      const a = bas + (i / 3) * Math.PI * 2;
      const x = THREE.MathUtils.clamp(MERKEZ.x + Math.cos(a) * 6, MERKEZ.x - ARENA_R + 1, MERKEZ.x + ARENA_R - 1);
      const z = THREE.MathUtils.clamp(MERKEZ.z + Math.sin(a) * 6, MERKEZ.z - ARENA_R + 1, MERKEZ.z + ARENA_R - 1);
      k.kur(x, z, i === gercek);
    }
    this.uyariKilik = null;
    this.durumaGec('kiliklar');
  }

  hasarAl(hasar: number): void {
    this.can -= hasar;
    this.ruhMat.emissiveIntensity = 0.8;
    if (this.asama === 1 && this.can <= CAN * 0.66) { this.can = CAN * 0.66; this.gecisBaslat(2, 'Kılık değiştiriyor! Akşumkar gerçeğini gösterir'); return; }
    if (this.asama === 2 && this.can <= CAN * 0.33) { this.can = CAN * 0.33; this.gecisBaslat(3, 'Bütün kılıkları birden saldırıyor!'); return; }
    if (this.can <= 0) {
      this.can = 0;
      for (const k of this.kilikler) k.kaldir();
      const g = this.kilikler.find((k) => k.gercek);
      if (g) this.grup.position.copy(g.konum);
      this.durumaGec('diz');
      kalkanKirildiSesi();
      this.savunma.metin('Diz çöktü! Vuruş\'a dokun: saçını kes', '#f2c85b');
      return;
    }
    // Gerçek kılık iki kez vurulunca kılıklar yer değiştirir.
    if (this.durum === 'kiliklar' && Math.random() < 0.5) {
      for (const k of this.kilikler) k.kaldir();
      this.kiliklaraGec();
    }
  }

  sahteVuruldu(): void {
    // Sahteye vurdun: kar dağılır, gerçek arkandan saldırır (aşama 2–3).
    supheSesi();
    this.savunma.metin('Sahte kılık!', '#d9d2c3');
    this.hizliSaldiri = true;
  }

  private gecisBaslat(a: number, yazi: string): void {
    this.sonrakiAsama = a;
    for (const k of this.kilikler) k.kaldir();
    this.savunma.metin(yazi, '#f2c85b');
    supheSesi();
    this.durumaGec('gecis');
  }

  vurul(_yon: THREE.Vector2, _guc: number, hasar: number): void | 'kalkan' {
    if (this.gorunmez || this.durum === 'diz' || this.durum === 'bagli') return;
    this.hasarAl(hasar);
  }

  bitir(): void {
    // #23: öldürülmez. Manas demir bıçakla saçını keser; Albarstı onun buyruğuna girer (D2).
    this.durumaGec('bagli');
    for (const s of this.sac) s.scale.y = 0.35;
    this.model.sacKes(true);
    this.savas.etki(0.15, 0.5);
    kalkanKirildiSesi();
    this.savunma.metin('Saçı kesildi: Albarstı Manas\'ın buyruğuna girdi', '#f2c85b');
  }

  private ocagaYakin(x: number, z: number): boolean {
    return OCAKLAR.some((c) => Math.hypot(x - c.x, z - c.z) < OCAK_R);
  }

  private ocakUyarisi(): void {
    const sn = performance.now() / 1000;
    this.model?.cekin();
    if (sn - this.sonOcakYazi > 4) { this.sonOcakYazi = sn; this.savunma.metin('Demirden ve közden çekindi', '#d9d2c3'); }
  }

  guncelle(dt: number, oyuncu: THREE.Vector3, oyuncuYon: number, gucBasili: number | null): void {
    const yakin = Math.hypot(oyuncu.x - MERKEZ.x, oyuncu.z - MERKEZ.z) < SAVAS_MENZIL + 6;
    this.kar.visible = yakin;
    if (yakin) this.kozMat.emissiveIntensity = 1 + 0.25 * Math.sin(performance.now() / 130) + 0.15 * Math.sin(performance.now() / 47); // köz titrer
    if (yakin) this.alevler.forEach((a, i) => { const t = performance.now() / 90 + i * 2; a.scale.set(1, 0.85 + 0.25 * Math.sin(t) + 0.1 * Math.sin(t * 2.7), 1); });
    if (!yakin && this.durum === 'bekliyor') return;
    const sn = performance.now() / 1000;
    this.t += dt;
    const k = this.konum;
    const dx = oyuncu.x - k.x;
    const dz = oyuncu.z - k.z;
    const uzak = Math.hypot(dx, dz) || 1e-4;
    const oyuncuCanli = this.savunma.can > 0;
    const ocakta = this.ocagaYakin(oyuncu.x, oyuncu.z);

    // Akşumkar (Güç): basınca kartal uçar; aşama 1'de Albarstı'yı, 2–3'te gerçek kılığı gösterir.
    const gucBasti = gucBasili !== null && !this.gucOnce;
    this.gucOnce = gucBasili !== null;
    this.aksumkar = Math.max(0, this.aksumkar - dt);
    this.aksumkarBekle = Math.max(0, this.aksumkarBekle - dt);
    if (gucBasti && this.savasta(oyuncu) && this.durum !== 'diz') {
      if (this.aksumkarBekle > 0) this.savunma.metin(`Akşumkar dinleniyor (${Math.ceil(this.aksumkarBekle)} sn)`, '#d9d2c3');
      else { this.aksumkar = AKSUMKAR_SURE; this.aksumkarBekle = AKSUMKAR_BEKLE; this.savunma.metin('Akşumkar!', '#f2c85b'); }
    }

    switch (this.durum) {
      case 'bekliyor':
        if (oyuncuCanli && Math.hypot(oyuncu.x - MERKEZ.x, oyuncu.z - MERKEZ.z) < 12) {
          this.savunma.metin('Tipide bir şey var… Güç: Akşumkar', '#d9d2c3');
          this.durumaGec('gizli');
        }
        break;
      case 'gizli': {
        // Görünmez, oyuncunun çevresinde dolanır (ocağa yaklaşmaz).
        this.aci += dt * 0.9;
        const hx = oyuncu.x + Math.cos(this.aci) * 6;
        const hz = oyuncu.z + Math.sin(this.aci) * 6;
        this.git(hx, hz, 3, dt);
        if (!oyuncuCanli) break;
        if (this.t >= this.gizliSure) {
          if (ocakta) { this.ocakUyarisi(); this.t = 0; break; }
          this.durumaGec('sokul');
        }
        break;
      }
      case 'sokul': {
        // Arkasına sokulur; karda ayak izleri belirir.
        const hx = oyuncu.x - Math.sin(oyuncuYon) * 1.6;
        const hz = oyuncu.z - Math.cos(oyuncuYon) * 1.6;
        this.git(hx, hz, 4.5, dt);
        this.izBirak(dt);
        if (ocakta) { this.ocakUyarisi(); this.durumaGec('gizli'); break; }
        if (Math.hypot(hx - k.x, hz - k.z) < 0.4 || this.t > 3) this.durumaGec('uyari');
        break;
      }
      case 'uyari': {
        this.bakis = Math.atan2(dx, dz);
        const sure = this.hizliSaldiri ? ayar.uyariSure * 0.9 : ayar.uyariSure * 1.1;
        if (ocakta) { this.ocakUyarisi(); this.hizliSaldiri = false; this.durumaGec(this.asama >= 2 ? 'kiliklar' : 'gizli'); break; }
        if (this.t >= sure) {
          savurusSesi(1);
          const sonuc = this.savunma.coz(false, uzak, Math.atan2(dx, dz), this.bakis, PENCE_HASAR, 'Albarstı (bakır tırnak)', PENCE_MENZIL);
          this.hizliSaldiri = false;
          if (sonuc === 'savuşturdun' && this.asama === 1) this.durumaGec('sersem');
          else this.durumaGec(this.asama >= 2 ? 'kiliklar' : 'gizli');
        }
        break;
      }
      case 'sersem':
        this.ic.rotation.z = 0.2 * Math.sin(this.t * 10);
        if (this.t >= SERSEM) { this.ic.rotation.z = 0; this.durumaGec('gizli'); }
        break;
      case 'kiliklar': {
        // Aşama 2: yalnız gerçek kılık saldırır. Aşama 3: hepsi.
        if (this.hizliSaldiri) {
          // Sahteye vurdun: gerçek ruh arkandan pençeler.
          const hx = oyuncu.x - Math.sin(oyuncuYon) * 1.6;
          const hz = oyuncu.z - Math.cos(oyuncuYon) * 1.6;
          this.grup.position.set(hx, 0, hz);
          this.durumaGec('uyari');
          break;
        }
        if (!oyuncuCanli) break;
        for (const kl of this.kilikler) {
          kl.guncelle(dt, oyuncu);
          if (!kl.canli) continue;
          if (!kl.gercek && this.asama < 3) continue;
          if (kl.uyariT < 0) {
            kl.saldiriT -= dt;
            const kd = Math.hypot(oyuncu.x - kl.konum.x, oyuncu.z - kl.konum.z);
            if (kl.saldiriT <= 0 && kd < 3 && !this.uyariKilik) {
              if (ocakta) { this.ocakUyarisi(); kl.saldiriT = 1; continue; }
              kl.uyariT = 0;
              this.uyariKilik = kl;
              cinSesi();
            }
          } else {
            kl.uyariT += dt;
            if (kl.uyariT >= ayar.uyariSure) {
              savurusSesi(1);
              const yon = Math.atan2(oyuncu.x - kl.konum.x, oyuncu.z - kl.konum.z);
              const sonuc = this.savunma.coz(false, Math.hypot(oyuncu.x - kl.konum.x, oyuncu.z - kl.konum.z), yon, yon,
                kl.gercek ? PENCE_HASAR : SAHTE_HASAR, `Albarstı (${kl.ad})`, PENCE_MENZIL + 0.4);
              kl.uyariT = -1;
              kl.saldiriT = (this.asama >= 3 ? 1.6 : 2.6) + Math.random() * 1.5;
              this.uyariKilik = null;
              if (sonuc === 'savuşturdun' && !kl.gercek) kl.dagit(); // savuşturulan sahte dağılır
            }
          }
        }
        // Bütün sahteler dağıldıysa yeniden kılık alır.
        if (this.kilikler.every((x) => !x.canli || x.gercek) && this.kilikler.some((x) => x.canli) && this.t > 6) { for (const x of this.kilikler) x.kaldir(); this.kiliklaraGec(); }
        if (this.kilikler.every((x) => !x.aktif)) this.kiliklaraGec();
        break;
      }
      case 'gecis':
        if (this.t >= 1.5) {
          this.asama = this.sonrakiAsama;
          this.asamaBasiCan = this.can;
          this.kiliklaraGec();
        }
        break;
      case 'diz':
        this.ic.rotation.x = 0.5;
        this.ic.position.y = -0.4;
        break;
      case 'bagli':
        this.ic.rotation.x = 0.3;
        this.ic.position.y = -0.3;
        break;
    }

    // Görünüş: görünmezken neredeyse saydam (kar parıltısı), Akşumkar varken altın kenar.
    const gorunur = !this.gorunmez && this.durum !== 'kiliklar' && this.durum !== 'gecis';
    const hedefOp = this.durum === 'bekliyor' || this.durum === 'kiliklar' || this.durum === 'gecis' ? 0 : gorunur ? 0.85 : 0.04;
    this.ruhMat.opacity += (hedefOp - this.ruhMat.opacity) * Math.min(1, 8 * dt);
    this.sacMat.opacity = this.ruhMat.opacity;
    this.grup.visible = this.ruhMat.opacity > 0.02;
    this.ruhMat.emissiveIntensity = Math.max(this.aksumkar > 0 ? 0.25 : 0, this.ruhMat.emissiveIntensity - dt * 4);
    this.ruhMat.emissive.setHex(this.aksumkar > 0 ? 0xf2c85b : 0xffffff);
    for (const [i, s] of this.sac.entries()) s.rotation.z = 0.25 * Math.sin(sn * 3 + i); // tipi gibi dalgalanır
    this.ic.rotation.y = this.bakis;
    if (this.model.hazir) {
      // Duruşlar modelde (kodla kemik); yer tutucunun eğimleri sıfırlanır.
      this.ic.rotation.x = this.ic.rotation.z = 0;
      this.ic.position.y = 0;
      const uyariSure = this.hizliSaldiri ? ayar.uyariSure * 0.9 : ayar.uyariSure * 1.1;
      this.model.guncelle(dt, this.durum, this.t, {
        uyari: uyariSure, opaklik: this.ruhMat.opacity, parlama: this.ruhMat.emissiveIntensity,
        parlamaRenk: this.aksumkar > 0 ? 0xf2c85b : 0xffffff,
      });
    }

    // Kartal: Akşumkar uçarken hedefin üstünde döner.
    this.kartal.visible = this.aksumkar > 0;
    if (this.kartal.visible) {
      const g = this.durum === 'kiliklar' ? this.kilikler.find((x) => x.gercek && x.canli) : null;
      const m = g ? g.konum : k;
      const a = sn * 2.4;
      this.kartal.position.set(m.x + Math.cos(a) * 1.4, 3.6 + 0.2 * Math.sin(sn * 5), m.z + Math.sin(a) * 1.4);
      this.kartal.rotation.y = -a;
      this.kartal.children[1].rotation.z = 0.4 * Math.sin(sn * 14);
      this.kartal.children[2].rotation.z = -0.4 * Math.sin(sn * 14);
    }

    // Yağan kar.
    if (this.kar.visible) {
      const p = this.kar.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - 1.6 * dt;
        if (y < 0) y += 8;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(sn + i) * 0.4 * dt);
      }
      p.needsUpdate = true;
    }
    for (const [i, iz] of this.izler.entries()) {
      if (!iz.visible) continue;
      this.izYas[i] += dt;
      (iz.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 * (1 - this.izYas[i] / 2.5));
      if (this.izYas[i] > 2.5) iz.visible = false;
    }
    this.isaretler(oyuncu);
  }

  private git(hx: number, hz: number, hiz: number, dt: number): void {
    const k = this.konum;
    let x = hx, z = hz;
    // Ocaktan uzak dur.
    for (const c of OCAKLAR) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < OCAK_R) { x = c.x + ((x - c.x) / (d || 1)) * OCAK_R; z = c.z + ((z - c.z) / (d || 1)) * OCAK_R; }
    }
    const ddx = x - k.x;
    const ddz = z - k.z;
    const d = Math.hypot(ddx, ddz);
    if (d < 0.01) return;
    const adim = Math.min(d, hiz * dt);
    k.x += (ddx / d) * adim;
    k.z += (ddz / d) * adim;
    this.bakis = Math.atan2(ddx, ddz);
  }

  private izBirak(_dt: number): void {
    if (this.konum.distanceTo(this.sonIz) < 0.55) return;
    this.sonIz.copy(this.konum);
    const iz = this.izler[this.izSira];
    this.izSira = (this.izSira + 1) % this.izler.length;
    const yan = (this.izSira % 2 ? 1 : -1) * 0.12;
    iz.position.set(this.konum.x + Math.cos(this.bakis) * yan, 0.03, this.konum.z - Math.sin(this.bakis) * yan);
    iz.rotation.z = -this.bakis;
    iz.visible = true;
    this.izYas[this.izler.indexOf(iz)] = 0;
  }

  private isaretler(oyuncu: THREE.Vector3): void {
    const q = this.kamera.quaternion;
    let p: THREE.Vector3 | null = null;
    let o = 0;
    if (this.durum === 'uyari') {
      p = this.konum;
      o = Math.min(1, this.t / (this.hizliSaldiri ? ayar.uyariSure * 0.9 : ayar.uyariSure * 1.1));
    } else if (this.uyariKilik && this.uyariKilik.uyariT >= 0) {
      p = this.uyariKilik.konum;
      o = Math.min(1, this.uyariKilik.uyariT / ayar.uyariSure);
    }
    this.beyaz.visible = p !== null;
    if (p) {
      this.beyaz.position.set(p.x, 2.6, p.z);
      this.beyaz.quaternion.copy(q);
      this.beyaz.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      uyariOklari.bildir(p, false, o);
    }
    this.cubuk.goster(this.savasta(oyuncu), `Albarstı · Aşama ${this.asama}`, this.can / CAN);
  }
}
