import * as THREE from 'three';
import { zeminY } from './bolumler/zemin';
import type { Savas, Hedef } from './savas';
import type { Savunma } from './savunma';

// Adım 7.7a (Karar #58): Kırk Çilten. Manas haykırınca kırk koruyucu ruh yardıma gelir (3.5, K L.86666).
// Görünüş A: ışıltılı boz kurtlar (1.1, K12; oyunun adı "Kökcal" = boz yeleli kurt). 🎮 8 sn sürer.
// Kesin kural: Manas'ın bitirici vuruşunu almazlar. Sendeleyen düşmanı Manas'a bırakırlar, öldürmezler.

const SURE = 8;
const SAYI = 6; // ekranda 6 ruh; "kırk" sayısı ışık ve yazıyla verilir (çizim sınırı, 05-E)
const HIZ = 9;
const ARAYIS = 14; // m: bu yarıçaptaki düşmanlara saldırır
const ISIRIK_ARA = 0.9;
const ISIRIK_HASAR = 8;
const ISIRIK_DENGE = 22;

class Ruh {
  readonly grup = new THREE.Group();
  hedef: Hedef | null = null;
  bekle = 0;
  aci: number;
  private bacaklar: THREE.Mesh[] = [];
  private adim = Math.random() * 6;

  constructor(mat: THREE.Material, koyu: THREE.Material, i: number) {
    this.aci = (i / SAYI) * Math.PI * 2;
    const parca = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
      const p = new THREE.Mesh(geo, m);
      p.position.set(x, y, z);
      this.grup.add(p);
      return p;
    };
    parca(new THREE.BoxGeometry(0.34, 0.36, 0.95), mat, 0, 0.62, 0);
    parca(new THREE.BoxGeometry(0.4, 0.42, 0.36), koyu, 0, 0.7, 0.3); // yele
    parca(new THREE.BoxGeometry(0.26, 0.24, 0.3), mat, 0, 0.84, 0.6); // baş
    parca(new THREE.BoxGeometry(0.12, 0.11, 0.22), koyu, 0, 0.78, 0.82); // burun
    for (const x of [-0.08, 0.08]) parca(new THREE.ConeGeometry(0.05, 0.14, 4), koyu, x, 1.02, 0.55);
    for (const [x, z] of [[-0.11, 0.32], [0.11, 0.32], [-0.11, -0.32], [0.11, -0.32]] as const) {
      this.bacaklar.push(parca(new THREE.BoxGeometry(0.09, 0.46, 0.09), koyu, x, 0.23, z));
    }
    const kuyruk = parca(new THREE.BoxGeometry(0.08, 0.08, 0.45), koyu, 0, 0.64, -0.65);
    kuyruk.rotation.x = 0.5;
    this.grup.scale.setScalar(1.15);
  }

  kos(dt: number, hiz: number): void {
    this.adim += dt * hiz * 2.2;
    this.bacaklar.forEach((b, i) => { b.rotation.x = Math.sin(this.adim + (i % 2 ? Math.PI : 0)) * 0.6 * Math.min(1, hiz / 4); });
  }
}

export class KirkCilten {
  private ruhlar: Ruh[] = [];
  private mat: THREE.MeshStandardMaterial;
  private koyu: THREE.MeshStandardMaterial;
  private isik: THREE.PointLight;
  private halka: THREE.Mesh;
  private kalan = 0;
  private halkaSure = 0;
  private sayim = new Map<Hedef, number>();

  constructor(sahne: THREE.Scene, private savas: Savas, private savunma: Savunma) {
    this.mat = new THREE.MeshStandardMaterial({ color: 0xc9d1d8, emissive: 0x9fc4ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.85, roughness: 1 });
    this.koyu = new THREE.MeshStandardMaterial({ color: 0x8e979f, emissive: 0x7fa8e0, emissiveIntensity: 0.7, transparent: true, opacity: 0.85, roughness: 1 });
    for (let i = 0; i < SAYI; i++) {
      const r = new Ruh(this.mat, this.koyu, i);
      r.grup.visible = false;
      sahne.add(r.grup);
      this.ruhlar.push(r);
    }
    this.isik = new THREE.PointLight(0xbfd8ff, 0, 14);
    sahne.add(this.isik);
    this.halka = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.1, 48),
      new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.halka.rotation.x = -Math.PI / 2;
    this.halka.visible = false;
    sahne.add(this.halka);
  }

  /** Kart 19: Sarı-Bel'de Malgun yenilene kadar kilitli (sonunda verilir; plan §1). Deneme alanında hep açık. */
  kilitli = false;

  get aktif(): boolean { return this.kalan > 0; }

  durum(): string {
    return `Kut ${Math.round(this.savas.kut)}/${this.savas.kutEn}${this.kilitli ? ' · Kırk Çilten henüz verilmedi' : ''}${this.aktif ? ` · Kırk Çilten ${this.kalan.toFixed(1)} sn` : ''}`;
  }

  /** Kut doluysa Kırk Çilten gelir; doluysa true. */
  cagir(oyuncu: THREE.Vector3): boolean {
    if (this.kilitli || this.savas.kut < this.savas.kutEn || this.aktif) return false;
    this.savas.kut = 0;
    this.kalan = SURE;
    this.halkaSure = 0.8;
    this.halka.visible = true;
    this.halka.position.set(oyuncu.x, oyuncu.y + 0.05, oyuncu.z);
    this.ruhlar.forEach((r, i) => {
      r.aci = (i / SAYI) * Math.PI * 2;
      r.grup.position.set(oyuncu.x + Math.sin(r.aci) * 2, oyuncu.y, oyuncu.z + Math.cos(r.aci) * 2);
      r.grup.rotation.y = r.aci;
      r.grup.visible = true;
      r.hedef = null;
      r.bekle = 0.4 + i * 0.08;
    });
    this.savas.etki(0.1, 0.5);
    this.savunma.metin('Kırk Çilten geldi!', '#dfeaff');
    return true;
  }

  bitir(): void {
    this.kalan = 0;
    for (const r of this.ruhlar) r.grup.visible = false;
    this.isik.intensity = 0;
    this.halka.visible = false;
  }

  /** Ruhların saldıracağı düşmanlar: canlı, görünür, sendelemeyen (bitirici Manas'ın). Kukla ve patron değil. */
  private uygun(h: Hedef, oyuncu: THREE.Vector3): boolean {
    return h.canli && !h.gorunmez && !h.patron && !h.bitirilebilir && !this.savas.kuklalar.includes(h as never) && h.konum.distanceTo(oyuncu) < ARAYIS;
  }

  guncelle(dt: number, oyuncu: THREE.Vector3): void {
    if (this.halkaSure > 0) {
      this.halkaSure -= dt;
      const t = 1 - this.halkaSure / 0.8;
      this.halka.scale.setScalar(1 + t * 9);
      (this.halka.material as THREE.MeshBasicMaterial).opacity = 1 - t;
      if (this.halkaSure <= 0) this.halka.visible = false;
    }
    if (!this.aktif) return;
    this.kalan -= dt;
    // Gelişte ve gidişte ışık yavaşça yanıp söner.
    const sonum = Math.min(1, this.kalan / 0.8, (SURE - this.kalan) / 0.4);
    this.mat.opacity = this.koyu.opacity = 0.85 * Math.max(0, sonum);
    this.isik.intensity = 3 * Math.max(0, sonum);
    this.isik.position.set(oyuncu.x, oyuncu.y + 2.5, oyuncu.z);
    if (this.kalan <= 0) { this.bitir(); this.savunma.metin('Çiltenler çekildi', '#9fb8d8'); return; }

    const sayim = this.sayim;
    sayim.clear();
    for (const r of this.ruhlar) if (r.hedef) sayim.set(r.hedef, (sayim.get(r.hedef) ?? 0) + 1);
    for (const r of this.ruhlar) {
      if (r.hedef && !this.uygun(r.hedef, oyuncu)) { sayim.set(r.hedef, (sayim.get(r.hedef) ?? 1) - 1); r.hedef = null; }
      if (!r.hedef) {
        // En az ruhun saldırdığı, en yakın düşman: ruhlar yayılır.
        let en: Hedef | null = null;
        let enPuan = Infinity;
        for (const h of this.savas.hedefler) {
          if (!this.uygun(h, oyuncu)) continue;
          const p = h.konum.distanceTo(r.grup.position) + (sayim.get(h) ?? 0) * 6;
          if (p < enPuan) { enPuan = p; en = h; }
        }
        r.hedef = en;
        if (en) sayim.set(en, (sayim.get(en) ?? 0) + 1);
      }
      r.bekle -= dt;
      let hedefX: number, hedefZ: number, yakin: number;
      if (r.hedef) {
        const a = Math.atan2(r.grup.position.x - r.hedef.konum.x, r.grup.position.z - r.hedef.konum.z);
        hedefX = r.hedef.konum.x + Math.sin(a) * 1.1;
        hedefZ = r.hedef.konum.z + Math.cos(a) * 1.1;
        yakin = 0.15;
      } else {
        // Düşman yok: Manas'ın çevresinde döner.
        r.aci += dt * 1.2;
        hedefX = oyuncu.x + Math.sin(r.aci) * 2.6;
        hedefZ = oyuncu.z + Math.cos(r.aci) * 2.6;
        yakin = 0.05;
      }
      const dx = hedefX - r.grup.position.x;
      const dz = hedefZ - r.grup.position.z;
      const u = Math.hypot(dx, dz);
      let hiz = 0;
      if (u > yakin) {
        const adim = Math.min(u, HIZ * dt);
        r.grup.position.x += (dx / u) * adim;
        r.grup.position.z += (dz / u) * adim;
        hiz = dt > 1e-5 ? adim / dt : 0;
      }
      const bak = r.hedef ? Math.atan2(r.hedef.konum.x - r.grup.position.x, r.hedef.konum.z - r.grup.position.z) : Math.atan2(dx, dz);
      r.grup.rotation.y = bak;
      r.kos(dt, hiz);
      if (r.hedef && r.bekle <= 0 && r.hedef.konum.distanceTo(r.grup.position) < 1.5 + 0.1) {
        r.bekle = ISIRIK_ARA;
        const can = (r.hedef as unknown as { can?: number }).can;
        // Öldürmez: canı ne olursa olsun en az 1 bırakır (son vuruş Manas'ın, #30).
        const hasar = typeof can === 'number' ? Math.max(0, Math.min(ISIRIK_HASAR, can - 1)) : 0;
        const yon = new THREE.Vector2(r.hedef.konum.x - r.grup.position.x, r.hedef.konum.z - r.grup.position.z).normalize();
        this.savunma.sekYok = true;
        try { r.hedef.vurul(yon, 1, hasar, ISIRIK_DENGE); } finally { this.savunma.sekYok = false; }
        r.grup.position.y = zeminY(r.grup.position.x, r.grup.position.z) + 0.25; // sıçrayış (Kart 19: yükseltide yerden)
      } else {
        const yer = zeminY(r.grup.position.x, r.grup.position.z);
        r.grup.position.y = Math.max(yer, Math.min(r.grup.position.y, yer + 0.25) - dt * 1.5);
      }
    }
  }
}
