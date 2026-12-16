import * as THREE from 'three';
import type { Savas, Hedef } from './savas';
import type { Savunma } from './savunma';
import type { Yagmaci } from './dusman';
import { uyariOklari } from './uyariOklari';
import { ilkKez } from './hud';
import { seslenmeSesi, ruzgarSesi, vurusSesi } from './ses';
import { AlmambetModel } from './almambetModel';
import { carpismaCoz, statikEngeller } from './carpisma';
import { korkuBildir } from './kisilik';

/** Kart 11: yada taşı yakındaki (≤12 m) düşmanların moralini düşürür (savaş tasarımcısı: 0,30; kurtlar da). */
const YADA_KORKU = 0.3, YADA_KORKU_R = 12;

// Adım 7.7b (Karar #59): yoldaş Almambet, Manas'ın kan kardeşi (3.5, #12).
// Kesin kurallar (#30): ölmez, son vuruşu çalmaz, Manas'tan güçlü değildir.
// - Bir yağmacıyı oyalar: o yağmacı Manas'a saldırmaz, Almambet'le dövüşür.
// - "Arkanda!/Solunda!/Sağında!": ekranda görünmeyen saldırıda bağırır (4.7 kenar okuna ek).
// - Yada taşı (Güç; kodda 'hava taşı'): yakındaki düşmanlar 3 sn kar fırtınasında donar, 20 sn bekler.
//   Destanda yada taşı havayı değiştirir, yaz ortasında kış getirir ✅; "dondurma" oyun uyarlaması 🎮.
// Patron dövüşlerinde karışmaz (Güç o dövüşün gücüdür), geride bekler.

const TAKIP_UZAK = 2.6;
const HIZ = 6.5;
const OYALAMA_MENZIL = 10; // m: Manas'a bu kadar yakın yağmacıları oyalar
const YARICAP_CARPISMA = 0.3; // Kart 07: sabit engellere çarpma yarıçapı (yağmacıyla aynı)
const VURUS_ARA = 1.6;
const VURUS_HASAR = 5;
const VURUS_DENGE = 8;
const SESLEN_ARA = 4;
const DONDUR_SURE = 3;
const DONDUR_BEKLE = 20;
const DONDUR_R = 10;
const KAR_SAYI = 400;

export class Almambet {
  readonly grup = new THREE.Group();
  private kilic: THREE.Mesh;
  private kol = new THREE.Group();
  private hedef: Yagmaci | null = null;
  private vurusBekle = 0;
  private seslenBekle = 0;
  private dondurBekle = 0;
  private dondurKalan = 0;
  private oncekiGuc: number | null = null;
  private yazi: HTMLDivElement;
  private yaziSure = 0;
  private buzlar: THREE.Mesh[] = [];
  private kar: THREE.Points;
  private karHiz: Float32Array;
  private sonDonuk: Set<object> = new Set();
  private model: AlmambetModel;
  /** Patron dövüşünde: geride bekler. */
  geride = false;

  constructor(sahne: THREE.Scene, private savas: Savas, private savunma: Savunma) {
    // Yer tutucu: Manas'la aynı boyda kapsül, koyu deniz yeşili kaftan; görünüş Aşama 8'de birlikte seçilecek.
    const govde = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 4, 12), new THREE.MeshStandardMaterial({ color: 0x2f5d62, roughness: 0.9 }));
    govde.position.y = 0.82;
    govde.castShadow = true;
    const kusak = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.6 }));
    kusak.position.y = 0.8;
    const bas = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1f3d40, roughness: 0.9 }));
    bas.position.y = 1.62;
    this.kilic = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.9), new THREE.MeshStandardMaterial({ color: 0xd7dde2, metalness: 0.6, roughness: 0.3 }));
    this.kilic.position.set(0, 0, 0.45);
    this.kol.position.set(0.36, 1.1, 0.05);
    this.kol.add(this.kilic);
    this.grup.add(govde, kusak, bas, this.kol);
    this.grup.position.set(-2, 0, 1.5);
    sahne.add(this.grup);
    this.model = new AlmambetModel(this.grup); // 8.4: yüklenince yer tutucu gizlenir

    const buzMat = new THREE.MeshStandardMaterial({ color: 0xcfe6ff, emissive: 0x6fa8ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.45, roughness: 0.2, depthWrite: false });
    const buzGeo = new THREE.CylinderGeometry(0.55, 0.65, 1.9, 6);
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(buzGeo, buzMat);
      b.visible = false;
      sahne.add(b);
      this.buzlar.push(b);
    }
    const konumlar = new Float32Array(KAR_SAYI * 3);
    this.karHiz = new Float32Array(KAR_SAYI);
    for (let i = 0; i < KAR_SAYI; i++) this.karHiz[i] = 2 + Math.random() * 3;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(konumlar, 3));
    this.kar = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.9, depthWrite: false }));
    this.kar.visible = false;
    this.kar.frustumCulled = false;
    sahne.add(this.kar);

    this.yazi = document.createElement('div');
    Object.assign(this.yazi.style, {
      // Denetim: altyazı gibi altta ortada; savaş yazısıyla çakışmasın.
      position: 'fixed', left: '50%', bottom: 'calc(env(safe-area-inset-bottom) + 14px)', transform: 'translateX(-50%)', zIndex: '3', pointerEvents: 'none',
      font: '700 18px system-ui', color: '#ffe9b0', textShadow: '0 0 3px #000, 0 2px 6px #000', background: '#0007', padding: '3px 12px', borderRadius: '8px', whiteSpace: 'nowrap', opacity: '0', transition: 'opacity .15s',
    });
    document.body.appendChild(this.yazi);
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get donmusVar(): boolean { return this.dondurKalan > 0; }

  durumSatiri(): string {
    return `Almambet: ${this.geride ? 'geride (patron)' : this.hedef ? `oyalıyor: ${this.hedef.ad}` : 'yanında'} · hava taşı ${this.dondurKalan > 0 ? `${this.dondurKalan.toFixed(1)} sn` : this.dondurBekle > 0 ? `bekliyor ${Math.ceil(this.dondurBekle)} sn` : 'hazır'}`;
  }

  private soyle(s: string): void {
    this.yazi.textContent = s;
    this.yazi.style.opacity = '1';
    this.yaziSure = 1.4;
  }

  /** Bu karede donmuş mu (oyuncu.ts güncellemesini atlar). */
  donuk(d: object): boolean { return this.dondurKalan > 0 && this.sonDonuk.has(d); }

  private isinla = true;

  sifirla(): void {
    this.isinla = true;
    this.hedefBirak();
    this.dondurKalan = 0;
    this.dondurBekle = 0;
    this.sonDonuk.clear();
    for (const b of this.buzlar) b.visible = false;
    this.kar.visible = false;
  }

  private hedefBirak(): void {
    if (this.hedef) this.hedef.oyalayan = null;
    this.hedef = null;
  }

  private hedefUygun(y: Yagmaci, oyuncu: THREE.Vector3): boolean {
    return y.canli && !y.bitirilebilir && y.durumu !== 'bos' && y.durumu !== 'farkEtti' && y.konum.distanceTo(oyuncu) < OYALAMA_MENZIL;
  }

  /** Güç basılınca: hava taşı. Döndürdüğü düşmanlar 3 sn donar. */
  private havaTasi(oyuncu: THREE.Vector3, dusmanlar: Hedef[]): void {
    if (this.dondurBekle > 0) { this.savunma.metin(`Yada taşı dinleniyor (${Math.ceil(this.dondurBekle)} sn)`, '#9fb8d8'); return; }
    this.sonDonuk.clear();
    for (const d of dusmanlar) if (d.canli && !d.patron && d.konum.distanceTo(oyuncu) < DONDUR_R) this.sonDonuk.add(d);
    this.dondurKalan = DONDUR_SURE;
    this.dondurBekle = DONDUR_BEKLE;
    this.soyle('Almambet yada taşını kaldırdı: kar fırtınası!');
    korkuBildir(oyuncu, YADA_KORKU, YADA_KORKU_R);
    this.model.tas();
    ruzgarSesi();
    this.savas.etki(0.08, 0.4);
    // Kar fırtınası: Manas'ın çevresine kar dökülür.
    const k = this.kar.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < KAR_SAYI; i++) k.setXYZ(i, oyuncu.x + (Math.random() - 0.5) * 2 * DONDUR_R, Math.random() * 6, oyuncu.z + (Math.random() - 0.5) * 2 * DONDUR_R);
    k.needsUpdate = true;
    this.kar.visible = true;
  }

  guncelle(dt: number, oyuncu: THREE.Vector3, oyuncuYon: number, yagmacilar: Yagmaci[], dusmanlar: Hedef[], gucBasili: number | null, patronda: boolean, gizli = false): void {
    this.geride = patronda;
    this.vurusBekle -= dt;
    this.seslenBekle -= dt;
    this.dondurBekle = Math.max(0, this.dondurBekle - dt);
    if (this.yaziSure > 0) { this.yaziSure -= dt; if (this.yaziSure <= 0) this.yazi.style.opacity = '0'; }

    // Güç: basıldığı an (patron dövüşünde Güç o dövüşündür).
    const yeniBasis = gucBasili !== null && gucBasili !== this.oncekiGuc;
    this.oncekiGuc = gucBasili;
    if (yeniBasis && !patronda && this.savunma.can > 0) this.havaTasi(oyuncu, dusmanlar);

    // Donma ve kar
    if (this.dondurKalan > 0) {
      this.dondurKalan -= dt;
      let i = 0;
      for (const d of this.sonDonuk) {
        const h = d as Hedef;
        if (!h.canli || i >= this.buzlar.length) continue;
        const b = this.buzlar[i++];
        b.visible = true;
        b.position.set(h.konum.x, 0.95, h.konum.z);
      }
      for (; i < this.buzlar.length; i++) this.buzlar[i].visible = false;
      const k = this.kar.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let j = 0; j < KAR_SAYI; j++) {
        let y = k.getY(j) - this.karHiz[j] * dt;
        if (y < 0) y += 6;
        k.setXYZ(j, k.getX(j) + 1.5 * dt, y, k.getZ(j));
      }
      k.needsUpdate = true;
      (this.kar.material as THREE.PointsMaterial).opacity = Math.min(0.9, this.dondurKalan * 1.5);
      if (this.dondurKalan <= 0) {
        for (const b of this.buzlar) b.visible = false;
        this.kar.visible = false;
        this.sonDonuk.clear();
      }
    }

    // "Arkanda!": geçen karede ekran dışından saldırı uyarısı vardı.
    const yon = uyariOklari.ekranDisi;
    if (yon && this.seslenBekle <= 0 && this.savunma.can > 0) {
      this.seslenBekle = SESLEN_ARA;
      this.soyle(`Almambet: «${yon}!»`);
      seslenmeSesi();
      this.model.seslen();
    }

    // Hedef seçimi: Manas'ın hedef almadığı, ona yakın bir yağmacı.
    if (patronda || this.savunma.can <= 0) this.hedefBirak();
    else {
      // Denetim: yağmacı sıfırlanınca oyalayan boşalır; Almambet de bırakır.
      if (this.hedef && (this.hedef.oyalayan !== this.grup.position || !this.hedefUygun(this.hedef, oyuncu))) this.hedefBirak();
      if (!this.hedef) {
        let en: Yagmaci | null = null;
        let enU = Infinity;
        for (const y of yagmacilar) {
          if (!this.hedefUygun(y, oyuncu) || y === (this.savas.hedef as unknown) || y.oyalayan) continue;
          if (y.durumu === 'uyari' || y.durumu === 'savur') continue; // saldırısını kesmez; uyarıyı Manas karşılar
          const u = y.konum.distanceTo(this.grup.position);
          if (u < enU) { enU = u; en = y; }
        }
        if (en) {
          this.hedef = en;
          en.oyalayan = this.grup.position;
          ilkKez('almambet', () => this.savunma.metin('Almambet bir düşmanı üstüne çekti · Güç: yada taşı', '#ffe9b0'));
        }
      }
    }

    // Hareket
    const p = this.grup.position;
    let hx: number, hz: number, dur: number, bak: number | null = null;
    if (this.hedef) {
      const a = Math.atan2(p.x - this.hedef.konum.x, p.z - this.hedef.konum.z);
      hx = this.hedef.konum.x + Math.sin(a) * 1.6;
      hz = this.hedef.konum.z + Math.cos(a) * 1.6;
      dur = 0.1;
      bak = Math.atan2(this.hedef.konum.x - p.x, this.hedef.konum.z - p.z);
    } else {
      // Manas'ın sol arkasında (patron dövüşünde daha geride).
      const geri = patronda ? 7 : TAKIP_UZAK;
      // Denetim: kamerayla Manas arasına girmesin; yanında, biraz önde dursun (patronda geride).
      // Kullanıcı denemesi: Manas otta gizlenince Almambet de eğilip hemen arkasında yürür.
      const ileri = patronda ? -geri * 0.7 : gizli ? -0.6 : 0.4;
      const yan = patronda ? 1.4 : gizli ? 1.6 : 2.4;
      // 8.3: gizlenirken yanda eğilir; tam arkada durunca kamerayı kapatıyordu.
      hx = oyuncu.x + Math.sin(oyuncuYon) * ileri - Math.cos(oyuncuYon) * yan;
      hz = oyuncu.z + Math.cos(oyuncuYon) * ileri + Math.sin(oyuncuYon) * yan;
      dur = 0.6;
    }
    const dx = hx - p.x;
    const dz = hz - p.z;
    const u = Math.hypot(dx, dz);
    if (this.isinla || Math.hypot(oyuncu.x - p.x, oyuncu.z - p.z) > 25) { p.set(hx, 0, hz); this.isinla = false; } // çok geride kaldıysa yetişir
    else if (u > dur) {
      const adim = Math.min(u - dur, (u > 5 ? HIZ * 1.4 : HIZ) * dt);
      p.x += (dx / u) * adim;
      p.z += (dz / u) * adim;
      if (bak === null) bak = Math.atan2(dx, dz);
    }
    carpismaCoz(p, YARICAP_CARPISMA, statikEngeller); // Kart 07: duvar ve kayaların içine girmez (Kart 05 ile aynı çözüm)
    if (bak === null) bak = oyuncuYon;
    this.grup.rotation.y += Math.atan2(Math.sin(bak - this.grup.rotation.y), Math.cos(bak - this.grup.rotation.y)) * Math.min(1, 8 * dt);

    // Vuruş: yavaş, hafif; öldürmez (son vuruş Manas'ın, #30).
    let kolHedef = -0.3;
    if (this.hedef && this.vurusBekle <= 0 && this.hedef.konum.distanceTo(p) < 2.0 && !this.donuk(this.hedef)) {
      this.vurusBekle = VURUS_ARA;
      const h = this.hedef;
      // 8.4: hasar, kılıcın çarptığı karede (hareketin darbe anı) verilir.
      const vur = (): void => {
        if (!h.canli) return;
        const can = (h as unknown as { can?: number }).can;
        const hasar = typeof can === 'number' ? Math.max(0, Math.min(VURUS_HASAR, can - 1)) : 0;
        h.vurul(new THREE.Vector2(h.konum.x - this.grup.position.x, h.konum.z - this.grup.position.z).normalize(), 1, hasar, VURUS_DENGE);
        vurusSesi(1);
      };
      if (this.model.hazir) this.model.saldir(vur);
      else vur();
    }
    if (this.vurusBekle > VURUS_ARA - 0.25) kolHedef = 1.3;
    this.kol.rotation.x += (kolHedef - this.kol.rotation.x) * Math.min(1, 14 * dt);
    if (this.model.hazir) this.model.guncelle(dt, !!this.hedef, gizli && !this.hedef);
    else {
      const boy = gizli && !this.hedef ? 0.62 : 1;
      this.grup.scale.y += (boy - this.grup.scale.y) * Math.min(1, 10 * dt);
    }
  }
}
