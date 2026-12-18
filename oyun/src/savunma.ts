import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { efekt } from './efektler';
import { zorluk } from './zorluk';
import type { Carpisma } from './sahne';
import { ayar } from './ayarlar';
import { Kukla, type Savas } from './savas';
import { uyariOklari } from './uyariOklari';
import { cinSesi, derinSes, savusturmaSesi, korunmaSesi, vurusSesi, kalkanKirildiSesi } from './ses';

// Adım 7.3 (Karar #47): kaçınma (dokun = yana adım, çift dokun = yuvarlanma) ve savuşturma
// (darbeden hemen önce dokun = savuştur, basılı tut = aybaltayla korun), saldıran deneme kuklasına karşı.
// Uyarılar Karar #35: beyaz yuvarlak + "çın" = savuşturulabilir; kırmızı sivri yıldız + derin ses = kaçılmalı.

const BOSA_SAVUSTURMA_BEKLE = 400; // ms
const MENZIL_FARK = 6; // m: oyuncu bu kadar yakınsa kukla saldırıya hazırlanır
const VURUS_MENZIL = 2.6; // m
const YAKLAS = { hiz: 1.6, mesafe: 1.9, evdenEnCok: 4 }; // bekerken oyuncuya sekerek yaklaşır
const EV = { x: -5, z: 6.5 };
const VURUS_ACI = (70 * Math.PI) / 180;
const BEKLE = [1.2, 2.2]; // sn, iki saldırı arası (rastgele)
const KIRMIZI_ORAN = 0.3;
const SAVURMA = 0.15; // sn, darbe sonrası savurma animasyonu
const TOPARLAN = 0.6;
const SENDELE = 2.0; // sn (4.2: 2–3 sn)
const GEC_TOLERANS = 50; // ms: darbeden hemen sonraki basış da sayılır (dokunma gecikmesi)

type Durum = 'bekle' | 'uyari' | 'savur' | 'toparlan' | 'sendele';
export type Sonuc = 'savuşturdun' | 'korundun' | 'kaçtın' | 'darbe aldın';

const CAN_EN = 100;
const KIMIZ_YUDUM = 3; // 4.2
const KIMIZ_CAN = CAN_EN / 3;
const KUKLA_HASAR = 15;

export interface Kacinma { tur: 'adim' | 'yuvarlanma'; sure: number; mesafe: number }

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

const KORUNMA_BOSALMA_BEKLE = 2000; // ms
const KORUNMA_BOSALMA = 0.3; // saniyede

function yildiz(dis: number, ic: number, uc: number): THREE.Shape {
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

export class Savunma {
  /** Saldıran kukla açık mı (panel düğmesi). */
  acik = true;
  private kukla: Kukla;
  private kol = new THREE.Group(); // omuz ekseni; sopa buna bağlı
  private durum: Durum = 'bekle';
  private t = 0;
  private bekleSure = 1.5;
  private kirmizi = false;
  private bakis = 0;

  private beyaz: THREE.Group;
  private kirmiziIsaret: THREE.Mesh;

  private sonKacin = -Infinity;
  private kacinTur: 'adim' | 'yuvarlanma' = 'adim';
  private dokunulmazBitis = -Infinity;
  private sonSavustur = -Infinity;
  private savusturBasili: number | null = null;
  private bekleyenItme: THREE.Vector3 | null = null;
  /** Korunma göstergesi (Karar #52): her karşılamada dolar; dolunca korunma kırılır, Manas sersemler. */
  korunmaYuk = 0;
  /** >0: korunması kırıldı; korunamaz, savuşturamaz, kaçamaz, vuramaz. */
  sersemSure = 0;
  private sonKorunma = -Infinity;

  /** Oyuncunun canı ve kımız tulumu (4.2, Karar #48). */
  can = CAN_EN;
  readonly canEn = CAN_EN;
  kimiz = KIMIZ_YUDUM;
  readonly kimizEn = KIMIZ_YUDUM;
  private canHedef = CAN_EN; // kımız canı yavaşça doldurur
  /** Can bitince main.ts bağlar. */
  olunce: () => void = () => {};

  get darbeSayisi(): number { return this.sayac['darbe aldın']; }
  private sayac: Record<Sonuc, number> = { savuşturdun: 0, korundun: 0, kaçtın: 0, 'darbe aldın': 0 };
  private son = '—';
  private yazi: HTMLDivElement;
  private kizil: HTMLDivElement;

  constructor(sahne: THREE.Scene, carpismalar: Carpisma[], private savas: Savas, private kamera: THREE.Camera) {
    this.kukla = new Kukla('saldıran kukla', EV.x, EV.z, sahne, carpismalar, 0xa8322a, false);
    savas.kuklalar.push(this.kukla); // sallanması güncellenir
    savas.hedefler.push(this.kukla); // hedef seçilebilir ve vurulabilir

    // Sopa: sağ omuzda döner.
    const sopa = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.08, 1.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.8 }),
    );
    sopa.position.y = -0.55;
    sopa.castShadow = true;
    this.kol.add(sopa);
    this.kol.position.set(0.38, 1.45, 0);
    this.kukla.ic.add(this.kol);

    // Uyarı işaretleri (her şeyin önünde, kameraya dönük).
    const ust = (m: THREE.Mesh) => { m.renderOrder = 11; return m; };
    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.beyaz = new THREE.Group();
    this.beyaz.add(ust(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 40), beyazMat)));
    this.beyaz.add(ust(new THREE.Mesh(new THREE.CircleGeometry(0.12, 28), beyazMat)));
    this.kirmiziIsaret = ust(new THREE.Mesh(
      new THREE.ShapeGeometry(yildiz(0.38, 0.13, 6)),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, depthTest: false, transparent: true, side: THREE.DoubleSide }),
    ));
    this.beyaz.visible = this.kirmiziIsaret.visible = false;
    sahne.add(this.beyaz, this.kirmiziIsaret);

    // Ekran yazısı ve darbe kızıllığı.
    this.yazi = document.createElement('div');
    Object.assign(this.yazi.style, {
      position: 'fixed', left: '50%', top: '28%', transform: 'translate(-50%,-50%)', pointerEvents: 'none',
      font: '700 26px system-ui,sans-serif', color: '#fff', textShadow: '0 0 3px #000, 0 2px 6px #000', opacity: '0', zIndex: '1',
    });
    this.kizil = document.createElement('div');
    Object.assign(this.kizil.style, {
      position: 'fixed', inset: '0', pointerEvents: 'none', boxShadow: 'inset 0 0 90px 30px #d0201a', opacity: '0', zIndex: '1',
    });
    document.body.append(this.kizil, this.yazi);
  }

  durumSatiri(): string {
    const c = this.sayac;
    return `Can ${Math.round(this.can)}/${CAN_EN} · kımız ${this.kimiz}/${KIMIZ_YUDUM} · Savunma: savuşturma ${c['savuşturdun']} · korunma ${c['korundun']} · kaçış ${c['kaçtın']} · darbe ${c['darbe aldın']} · korunma göstergesi ${Math.round(this.korunmaYuk * 100)}%${this.sersemSure > 0 ? ' · sersem' : ''} · son: ${this.son}`;
  }

  /** Kaçın tuşu: ilk dokunuş yana adım; çift dokunuş adımı yuvarlanmaya çevirir. */
  kacinBasti(an: number): Kacinma {
    const cift = this.kacinTur === 'adim' && an - this.sonKacin <= ayar.ciftDokunma * 1000;
    this.sonKacin = an;
    if (cift) {
      this.kacinTur = 'yuvarlanma';
      this.dokunulmazBitis = an + ayar.yuvarlanmaDokunulmaz * 1000;
      return { tur: 'yuvarlanma', sure: 0.45, mesafe: 4 };
    }
    this.kacinTur = 'adim';
    this.dokunulmazBitis = an + ayar.adimDokunulmaz * 1000;
    return { tur: 'adim', sure: 0.22, mesafe: 2 };
  }

  /** Denetim kararı: boşa savuşturmadan sonra 0,4 sn yeniden basılamaz (seri basış cezasız olmasın). */
  private sonSavusturBasarili = true;
  savusturBasti(an: number): void {
    if (!this.sonSavusturBasarili && an - this.sonSavustur < ayar.savusturPencere * 1000 + BOSA_SAVUSTURMA_BEKLE) return;
    this.sonSavustur = an;
    this.sonSavusturBasarili = false;
  }

  /** Kımız iç: canın üçte biri, yarım saniyede dolar. Can doluysa ya da tulum boşsa içilmez. */
  kimizIc(): boolean {
    if (this.kimiz <= 0 || this.canHedef >= CAN_EN || this.can <= 0) return false;
    this.kimiz--;
    this.canHedef = Math.min(CAN_EN, this.canHedef + KIMIZ_CAN);
    this.yaziGoster('Kımız', '#f4f1ea');
    return true;
  }

  /** Yeni başlangıç: can ve tulum dolu. */
  yenile(): void {
    this.can = this.canHedef = CAN_EN;
    this.kimiz = KIMIZ_YUDUM;
    this.korunmaYuk = 0;
    this.sersemSure = 0;
  }

  /** 7.5c: kalkana çarpan vuruşta Manas geri seker. */
  /** 7.7a: Çilten ısırığı kalkana gelirse Manas sekmesin. */
  sekYok = false;
  sek(yon: THREE.Vector3, guc: number): void {
    if (this.sekYok) return;
    this.bekleyenItme = yon.clone().setY(0).normalize().multiplyScalar(guc);
  }

  /** Bu kare biriken itme (m/sn); okununca sıfırlanır. */
  itmeAl(): THREE.Vector3 | null {
    const i = this.bekleyenItme;
    this.bekleyenItme = null;
    return i;
  }

  /** Her kare, düşmanlardan önce. */
  private oyuncuKonum: THREE.Vector3 | null = null; // Kart 15: kıvılcımın yeri için
  guncelle(dt: number, oyuncu: THREE.Vector3, savusturBasili: number | null): void {
    this.oyuncuKonum = oyuncu;
    this.savusturBasili = savusturBasili;
    this.sersemSure = Math.max(0, this.sersemSure - dt);
    // Bir süre karşılama olmazsa gösterge yavaşça boşalır.
    if (oyunSaati() - this.sonKorunma > KORUNMA_BOSALMA_BEKLE) this.korunmaYuk = Math.max(0, this.korunmaYuk - KORUNMA_BOSALMA * dt);
    if (this.canHedef > this.can) this.can = Math.min(this.canHedef, this.can + (KIMIZ_CAN / 0.5) * dt);
    const k = this.kukla.konum;
    const dx = oyuncu.x - k.x;
    const dz = oyuncu.z - k.z;
    const uzak = Math.hypot(dx, dz);
    const oyuncuYon = Math.atan2(dx, dz);
    // Oyuncuya dön (savururken dönmez).
    if (this.durum === 'bekle' || this.durum === 'uyari' || this.durum === 'toparlan') {
      this.bakis += aciFark(oyuncuYon, this.bakis) * Math.min(1, (this.durum === 'uyari' ? 3 : 5) * dt);
    }
    this.kukla.ic.rotation.y = this.bakis;

    this.t += dt;
    switch (this.durum) {
      case 'bekle':
        this.kolHedef(0.2, dt);
        if (!this.acik || uzak > MENZIL_FARK) { this.t = 0; this.yaklas(EV.x, EV.z, 0, dt); break; }
        if (uzak > YAKLAS.mesafe) this.yaklas(oyuncu.x, oyuncu.z, YAKLAS.mesafe, dt);
        if (this.t >= this.bekleSure) {
          this.durum = 'uyari';
          this.t = 0;
          this.kirmizi = Math.random() < KIRMIZI_ORAN;
          if (this.kirmizi) derinSes(); else cinSesi();
        }
        break;
      case 'uyari': {
        const p = Math.min(1, this.t / ayar.uyariSure);
        this.kol.rotation.x = THREE.MathUtils.lerp(0.2, 2.6, 1 - (1 - p) * (1 - p)); // geri kaldır
        if (this.t >= ayar.uyariSure) {
          this.kuklaDarbesi(uzak, oyuncuYon);
          if (this.durum === 'uyari') { this.durum = 'savur'; this.t = 0; }
        }
        break;
      }
      case 'savur':
        this.kol.rotation.x = THREE.MathUtils.lerp(2.6, -0.9, Math.min(1, this.t / SAVURMA));
        if (this.t >= SAVURMA) { this.durum = 'toparlan'; this.t = 0; }
        break;
      case 'toparlan':
        this.kolHedef(0.2, dt);
        if (this.t >= TOPARLAN) this.yeniBekle();
        break;
      case 'sendele':
        // Geriye sendeler, sonra toparlanır.
        this.kukla.ekEgim = -0.35 * Math.sin(Math.min(1, this.t / SENDELE) * Math.PI);
        this.kolHedef(-0.4, dt);
        if (this.t >= SENDELE) { this.kukla.ekEgim = 0; this.yeniBekle(); }
        break;
    }
    this.isaretGuncelle();
    this.efektGuncelle(dt);
  }

  /** Hedefe doğru, durma uzaklığına kadar, evden çok uzaklaşmadan kayar (sekerek). */
  private yaklas(hx: number, hz: number, dur: number, dt: number): void {
    const k = this.kukla.konum;
    const dx = hx - k.x;
    const dz = hz - k.z;
    const d = Math.hypot(dx, dz);
    if (d <= dur + 0.05) { k.y = 0; return; }
    const adim = Math.min(d - dur, YAKLAS.hiz * dt);
    let nx = k.x + (dx / d) * adim;
    let nz = k.z + (dz / d) * adim;
    const ex = nx - EV.x;
    const ez = nz - EV.z;
    const e = Math.hypot(ex, ez);
    if (e > YAKLAS.evdenEnCok) { nx = EV.x + (ex / e) * YAKLAS.evdenEnCok; nz = EV.z + (ez / e) * YAKLAS.evdenEnCok; }
    this.kukla.tasi(nx, nz);
    k.y = Math.abs(Math.sin(oyunSaati() / 110)) * 0.12; // direğin üstünde sekme
  }

  private yeniBekle(): void {
    this.durum = 'bekle';
    this.t = 0;
    this.bekleSure = BEKLE[0] + Math.random() * (BEKLE[1] - BEKLE[0]);
  }

  private kolHedef(hedef: number, dt: number): void {
    this.kol.rotation.x += (hedef - this.kol.rotation.x) * Math.min(1, 8 * dt);
  }

  private kuklaDarbesi(uzak: number, oyuncuYon: number): void {
    const sonuc = this.coz(this.kirmizi, uzak, oyuncuYon, this.bakis, KUKLA_HASAR, 'kukla');
    if (sonuc === 'savuşturdun') {
      this.kukla.vurul(new THREE.Vector2(-Math.sin(oyuncuYon), -Math.cos(oyuncuYon)), 2); // geriye sendeler
      this.durum = 'sendele';
      this.t = 0;
    }
  }

  /**
   * Bir saldırının sonucu (her saldıran için ortak): menzil dışı → boşa; dokunulmazlık → kaçış;
   * savuşturma (yalnız beyaz) → korunma (yalnız beyaz) → darbe (can azalır).
   * oyuncuYon: saldırandan oyuncuya yön; bakis: saldıranın baktığı yön. Sonuç null = boşa gitti.
   */
  coz(kirmizi: boolean, uzak: number, oyuncuYon: number, bakis: number, hasar: number, kim: string, menzil = VURUS_MENZIL, ok = false): Sonuc | null {
    const simdi = oyunSaati();
    const renk = kirmizi ? 'kırmızı' : 'beyaz';
    if (uzak > menzil || Math.abs(aciFark(oyuncuYon, bakis)) > VURUS_ACI) {
      this.son = `${kim}: ${renk} saldırı boşa gitti`;
      return null;
    }
    let sonuc: Sonuc;
    if (simdi <= this.dokunulmazBitis) sonuc = 'kaçtın';
    else if (this.sersemSure > 0) sonuc = 'darbe aldın'; // korunması kırık: açık
    else if (!kirmizi && this.sonSavustur >= simdi - ayar.savusturPencere * 1000 && this.sonSavustur <= simdi + GEC_TOLERANS) sonuc = 'savuşturdun';
    else if (!kirmizi && this.savusturBasili !== null) sonuc = 'korundun';
    else sonuc = 'darbe aldın';

    this.sayac[sonuc]++;
    const fark = this.sonSavustur > -Infinity ? Math.round(simdi - this.sonSavustur) : null;
    this.son = `${kim}: ${renk} → ${sonuc}${fark !== null && fark < 1500 ? ` (savuştur ${fark} ms önce)` : ''}`;
    const itmeYon = new THREE.Vector3(Math.sin(oyuncuYon), 0, Math.cos(oyuncuYon));

    if (sonuc === 'savuşturdun') {
      this.yaziGoster('Savuşturdun!', '#ffffff');
      this.sonSavusturBasarili = true;
      this.savas.kutEkle(20);
      savusturmaSesi();
      this.savas.etki(0.12, 0.35);
      // Kart 15: silahların değdiği yerde kıvılcım (Manas'ın 0,6 m önü, saldırana doğru; 1,3 m yükseklik).
      if (this.oyuncuKonum) efekt.cikar('kivilcim', { x: this.oyuncuKonum.x - itmeYon.x * 0.6, y: 1.3, z: this.oyuncuKonum.z - itmeYon.z * 0.6 });
    } else if (sonuc === 'korundun') {
      this.sonKorunma = simdi;
      this.korunmaYuk += ayar.korunmaYuk;
      if (this.korunmaYuk >= 1 - 1e-6) {
        // Korunma kırıldı: bu vuruş karşılandı ama Manas sersemler ve açık kalır.
        this.korunmaYuk = 0;
        this.sersemSure = ayar.sersem;
        this.yaziGoster('Korunma kırıldı!', '#ff8a1a');
        kalkanKirildiSesi();
        this.savas.etki(0.1, 0.5);
        this.bekleyenItme = itmeYon.multiplyScalar(4);
        this.son += ' · korunma kırıldı';
      } else {
        this.yaziGoster('Korundun', '#efe4cc');
        korunmaSesi();
        this.savas.etki(0.05, 0.25);
        this.bekleyenItme = itmeYon.multiplyScalar(2); // ~0,2 m
      }
    } else if (sonuc === 'kaçtın') {
      this.yaziGoster('Kaçtın', '#9fd0ff');
    } else if (ok) {
      // Karar #24: Akkübe'ye ok işlemez. Can gitmez ama ok çarpınca Manas bir an sarsılır, saldırısı kesilir (#53).
      this.yaziGoster('Ok Akkübe\'ye işlemedi', '#d9d2c3');
      this.son = `${kim}: ok Akkübe'ye işlemedi (sarsıldın)`;
      korunmaSesi();
      this.savas.iptal();
      this.savas.etki(0.06, 0.3);
      this.bekleyenItme = itmeYon.multiplyScalar(3);
    } else {
      this.yaziGoster('Darbe!', '#ff7a6b');
      this.kizilOpak = 1;
      vurusSesi(2);
      this.savas.etki(0.08, 0.6);
      this.bekleyenItme = itmeYon.multiplyScalar(5); // ~0,5 m
      this.savas.kutEkle(4);
      hasar *= zorluk.hasarAl(); // 7.8
      this.can = Math.max(0, this.can - hasar);
      this.canHedef = Math.min(this.canHedef, this.can);
      if (this.can <= 0) this.olunce();
    }
    return sonuc;
  }

  private yaziOpak = 0;
  private kizilOpak = 0;

  /** Patronda yazı ekranın altına iner (devin başı ve gözü üstte kalsın; sinematograf). */
  yaziAltta(alt: boolean): void {
    const top = alt ? '88%' : '28%';
    if (this.yazi.style.top === top) return;
    this.yazi.style.top = top;
    this.yazi.style.fontSize = alt ? '20px' : '26px';
    this.yazi.style.background = alt ? 'rgba(0,0,0,0.35)' : 'none';
    this.yazi.style.padding = alt ? '2px 10px' : '0';
    this.yazi.style.borderRadius = alt ? '6px' : '0';
  }

  /** Ekranda kısa yazı (başka modüller için). */
  metin(metin: string, renk: string): void { this.yaziGoster(metin, renk); }

  private yaziGoster(metin: string, renk: string): void {
    this.yazi.textContent = metin;
    this.yazi.style.color = renk;
    this.yaziOpak = 1;
  }

  private efektGuncelle(dt: number): void {
    this.yaziOpak = Math.max(0, this.yaziOpak - dt / 0.8);
    this.kizilOpak = Math.max(0, this.kizilOpak - dt / 0.5);
    this.yazi.style.opacity = String(Math.min(1, this.yaziOpak * 1.5));
    this.kizil.style.opacity = String(this.kizilOpak);
  }

  private isaretGuncelle(): void {
    const goster = this.durum === 'uyari';
    this.beyaz.visible = goster && !this.kirmizi;
    this.kirmiziIsaret.visible = goster && this.kirmizi;
    if (!goster) return;
    const p = Math.min(1, this.t / ayar.uyariSure);
    const isaret = this.kirmizi ? this.kirmiziIsaret : this.beyaz;
    const k = this.kukla.konum;
    isaret.position.set(k.x, 2.75, k.z); // hedef işaretinin üstünde
    isaret.quaternion.copy(this.kamera.quaternion);
    // Darbeye yaklaştıkça büyür; son anda parlar.
    isaret.scale.setScalar(0.7 + 0.6 * p + (p > 0.85 ? 0.25 : 0));
    uyariOklari.bildir(k, this.kirmizi, p); // ekran dışındaysa kenarda ok (4.7)
  }
}
