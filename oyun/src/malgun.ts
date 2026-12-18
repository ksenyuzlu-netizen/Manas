import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { efekt } from './efektler';
import type { Carpisma } from './sahne';
import { carpismaCoz, statikEngeller } from './carpisma';

/** Kart 05: sabit engellere çarpma yarıçapı (canlıyken carp.r ile aynı). */
const YARICAP_CARPISMA = 1.1;
import { ayar } from './ayarlar';
import type { Hedef, Savas } from './savas';
import type { Savunma } from './savunma';
import type { Yagmaci } from './dusman';
import { yildiz } from './kurt';
import { cinSesi, derinSes, savurusSesi, kalkanKirildiSesi, ulumaSesi, seslenmeSesi } from './ses';
import { uyariOklari } from './uyariOklari';
import { PatronCubugu } from './patronCubugu';
import { MalgunModel } from './malgunModel';
import type { Katir } from './katir';

// Adım 7.6a (Karar #55): Malgun, dış Beejin kapısının tek gözlü dev bekçisi (3.4, 4.4).
// Destan (Karalayev, K): önce kırk gözcü yenilir (L.61580–61610); mızrak ve kılıç işlemez, zayıf yeri tek gözü
// (L.61560–61575, 61800–61815); kör dev kaçar, Sırgak miğferini düşürür, Almambet bitirir (L.61816–61845).
// Oyun (4.4, #29): Aşama 1 korumalar · Aşama 2 süpürmeyi savuştur → göz açılır → vur; yere vurmadan kaç ·
// Aşama 3 (can %33) kör dev hücum eder, tökezleyince vurulur. Son vuruş Almambet'in (#30; ara sahne yer tutucu).
// Katırla saldırı sonraya (🎮). Görünüş 8.5: Meshy modeli (malgunModel.ts); bloklar yalnız yüklenene kadar.

const CAN = 300;
const BOY = 4.3;
const YURUME = 1.04; // Kart 12: yürüme klibinin doğal hızı (savaş tasarımcısı onayı; eski 1,3)
const DONUS = 1.2;
const SUPURME_MENZIL = 4.2;
const SUPURME_HASAR = 20;
const VURMA_MENZIL = 4.5; // yere vurma: çevresindeki halka
const VURMA_HASAR = 30;
const HUCUM_HIZ = 7;
const HUCUM_YOL = 11;
const HUCUM_HASAR = 25;
const GOZ_ACIK = 2.0; // sn: savuşturunca göz açık kalır
const GOZ_CARPAN = 1;
const TOKEZLE = 2.0;
const TOKEZLE_CARPAN = 0.7;
const GECIS = 2.5; // sn: aşama geçişi (4.4: 2–3 sn, saldırı yok)
const UYANMA_MENZIL = 18;
const SIS = 22; // m: bu yakındaysa patron kamerası ve çubuğu
/** Kart 21 (savaş tasarımcısı): katır çağrısı. Aşama 2 ikinci yarısı, iki yaya saldırıdan sonra; aralık ≥12 sn, en çok 4. */
const ISLIK = 0.6;
const CAGRI_ARA = 12;
const CAGRI_EN_COK = 4;
const CAGRI_YAYA = 2;
/** m/sn: şeritten çekilme. Kural bekçisi (#67): yürüme klibinin üst sınırında (1,04 × 1,55), gidilen yöne dönerek; ayak kaymaz.
 * Katır, Malgun yolu açana dek şaha kalkmaz (katir.ts malgunHazir). */
const CEKIL_HIZ = YURUME * 1.55;
const CEKIL_DONUS = 4; // rad/sn
const YAN_PAY = 6; // m: çekilirken oyuncunun x'inden yana (sinematograf: Malgun kamera hattının dışında kalsın)

type Durum = 'uyuyor' | 'gecis' | 'yaklas' | 'bekle' | 'uyari' | 'saldir' | 'saplandi' | 'gozAcik'
  | 'dinle' | 'hucumUyari' | 'hucum' | 'tokezle' | 'diz' | 'olu' | 'cagir';
type Saldiri = 'supurme' | 'vurma';

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

export class Malgun implements Hedef {
  readonly ad = 'Malgun';
  readonly patron = true; // 7.7a: Kırk Çilten patrona saldırmaz
  readonly grup = new THREE.Group();
  readonly tutamak: THREE.Mesh;
  private ic = new THREE.Group();
  private gurzKol = new THREE.Group();
  private solKol = new THREE.Group();
  private bas = new THREE.Group();
  private gozMat: THREE.MeshStandardMaterial;
  private goz: THREE.Mesh;
  private govdeMat: THREE.MeshStandardMaterial;
  readonly carp: { tur: 'daire'; x: number; z: number; r: number };

  can = CAN;
  asama = 1;
  private asamaBasiCan = CAN;
  private durum: Durum = 'uyuyor';
  private t = 0;
  private bakis = Math.PI;
  private saldiri: Saldiri = 'supurme';
  private kirmizi = false;
  private ikinciVurma = false;
  private seri = 0;
  private ipucu = 0;
  private bekleSure = 1;
  private sonGecis = 0; // geçişten sonra hangi aşamaya
  private hucumYon = 0;
  private hucumGitti = 0;
  private hucumVurdu = false;
  private parlama = 0;
  private sonUyariYazi = -Infinity;
  private itme = new THREE.Vector3();
  private dusus = 0;

  private beyaz: THREE.Group;
  private kirmiziIsaret: THREE.Mesh;
  private halka: THREE.Mesh; // yere vurma alanı (kırmızı)
  private cubuk = new PatronCubugu();
  private model: MalgunModel;
  /** Son vuruşta (Almambet) çağrılır: ara sahne yer tutucusu. */
  bitince: (() => void) | null = null;
  /**
   * Kart 19: bölümden yer ve duvar (yalnız Sarı-Bel; deneme alanında null, davranış aynen).
   * sinir: Malgun'u arenada tutar (duvardan uzak; süpürme duvarı kesmez). arenaDisi: oyuncu arenadan uzaktaysa
   * Malgun donar (güncellenmez, çubuk ve patron kamerası kapalı; can ve aşama kalır; #91 kaçmaz, kovalamaz).
   */
  sinir: ((p: THREE.Vector3) => void) | null = null;
  arenaDisi: ((oyuncu: THREE.Vector3) => boolean) | null = null;
  /** Kart 21: Sarı-Bel arenasının katırı (deneme alanında null; davranış aynen). */
  katir: Katir | null = null;
  private yayaSayac = 0;
  private sonCagri = -Infinity;
  cagriSayisi = 0;
  private cekiliyor = false;
  private cekilHiz = 0;
  private cekilYan = 0; // −1 batı, +1 doğu: çekilme yanı (çağrıda seçilir)

  constructor(
    private ev: { x: number; z: number },
    sahne: THREE.Scene,
    carpismalar: Carpisma[],
    private savas: Savas,
    private savunma: Savunma,
    private kamera: THREE.Camera,
    private korumalar: Yagmaci[],
  ) {
    // Yer tutucu: ~4,3 m dev, koyu demir zırh, tek iri göz, sivri miğfer, sağ elde gürz. Halk izi yok (#11).
    const zirh = new THREE.MeshStandardMaterial({ color: 0x7a7e84, roughness: 0.5, metalness: 0.35 });
    this.govdeMat = new THREE.MeshStandardMaterial({ color: 0x6e5a48, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0 });
    const ten = new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.8 });
    const agac = new THREE.MeshStandardMaterial({ color: 0x5a3e24, roughness: 0.9 });
    const parca = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, eb: THREE.Object3D = this.ic) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      eb.add(m);
      return m;
    };
    parca(new THREE.BoxGeometry(0.5, 1.7, 0.55), this.govdeMat, -0.4, 0.85, 0);
    parca(new THREE.BoxGeometry(0.5, 1.7, 0.55), this.govdeMat, 0.4, 0.85, 0);
    parca(new THREE.BoxGeometry(1.5, 1.55, 0.95), zirh, 0, 2.45, 0);
    // Baş: tek iri göz önde, miğfer üstte.
    parca(new THREE.SphereGeometry(0.45, 16, 12), ten, 0, 0, 0, this.bas);
    this.gozMat = new THREE.MeshStandardMaterial({ color: 0xe8e2c8, roughness: 0.3, emissive: 0xffd27a, emissiveIntensity: 0.15 });
    this.goz = parca(new THREE.SphereGeometry(0.16, 14, 10), this.gozMat, 0, 0.05, 0.38, this.bas);
    parca(new THREE.ConeGeometry(0.5, 0.7, 14), zirh, 0, 0.5, 0, this.bas);
    this.bas.position.set(0, 3.6, 0.05);
    this.ic.add(this.bas);
    // Kollar.
    parca(new THREE.BoxGeometry(0.38, 1.4, 0.4), this.govdeMat, 0, -0.65, 0, this.solKol);
    this.solKol.position.set(-0.95, 3.0, 0);
    this.ic.add(this.solKol);
    parca(new THREE.BoxGeometry(0.38, 1.4, 0.4), this.govdeMat, 0, -0.65, 0, this.gurzKol);
    const sap = parca(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 8), agac, 0, -1.35, 0.85, this.gurzKol);
    sap.rotation.x = Math.PI / 2;
    parca(new THREE.DodecahedronGeometry(0.42), zirh, 0, -1.35, 1.85, this.gurzKol);
    this.gurzKol.position.set(0.95, 3.0, 0);
    this.ic.add(this.gurzKol);
    this.grup.add(this.ic);
    this.model = new MalgunModel(this.ic, [...this.ic.children]);

    this.tutamak = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    this.tutamak.position.y = 2.2;
    this.grup.add(this.tutamak);

    const beyazMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide });
    this.beyaz = new THREE.Group();
    for (const m of [new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 40), beyazMat), new THREE.Mesh(new THREE.CircleGeometry(0.18, 28), beyazMat)]) {
      m.renderOrder = 11;
      this.beyaz.add(m);
    }
    this.kirmiziIsaret = new THREE.Mesh(
      new THREE.ShapeGeometry(yildiz(0.55, 0.19, 6)),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, depthTest: false, transparent: true, side: THREE.DoubleSide }),
    );
    this.kirmiziIsaret.renderOrder = 11;
    this.halka = new THREE.Mesh(
      new THREE.RingGeometry(VURMA_MENZIL - 0.25, VURMA_MENZIL, 64),
      new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.halka.rotation.x = -Math.PI / 2;
    this.beyaz.visible = this.kirmiziIsaret.visible = this.halka.visible = false;
    sahne.add(this.grup, this.beyaz, this.kirmiziIsaret, this.halka);


    this.carp = { tur: 'daire', x: ev.x, z: ev.z, r: 1.1 };
    carpismalar.push(this.carp);
    savas.hedefler.push(this);
    this.sifirla();
  }

  get konum(): THREE.Vector3 { return this.grup.position; }
  get canli(): boolean { return this.durum !== 'olu'; }
  /** Can bitince diz çöker; Vuruş'a dokununca son sahne (Almambet). */
  get bitirilebilir(): boolean { return this.durum === 'diz'; }
  /** Patron kamerası ve çubuğu için: dövüş başladı mı, oyuncu yakında mı. */
  savasta(oyuncu: THREE.Vector3): boolean {
    if (this.arenaDisi?.(oyuncu)) return false;
    return this.asama >= 2 && this.durum !== 'olu' && Math.hypot(oyuncu.x - this.konum.x, oyuncu.z - this.konum.z) < SIS;
  }

  sifirla(): void {
    this.asama = 1;
    this.asamaBasiCan = CAN;
    this.can = CAN;
    this.durumaGec('uyuyor');
    this.yerineKoy();
    this.grup.visible = true;
  }

  /** Oyuncu düşünce (4.4): o aşamanın başından devam. Korumalar ölü kalır. */
  asamadanDevam(): void {
    if (this.asama < 2 || !this.canli) { this.sifirla(); return; }
    this.can = this.asamaBasiCan;
    this.yerineKoy();
    this.durumaGec(this.asama >= 3 ? 'dinle' : 'bekle');
  }

  private yerineKoy(): void {
    this.dusus = 0;
    this.yayaSayac = 0;
    this.sonCagri = -Infinity;
    this.cagriSayisi = 0;
    this.katir?.sifirla();
    this.ikinciVurma = false;
    this.seri = 0;
    this.hucumVurdu = false;
    this.itme.set(0, 0, 0);
    this.ic.rotation.set(0, 0, 0);
    this.ic.position.set(0, 0, 0);
    this.bas.rotation.set(0, 0, 0);
    this.gurzKol.rotation.set(0, 0, 0);
    this.carp.r = 1.1;
    this.bakis = Math.PI;
    this.tasi(this.ev.x, this.ev.z);
    this.gozMat.color.setHex(this.asama >= 3 ? 0x553333 : 0xe8e2c8);
  }

  /** Deneme için: doğrudan bir aşamaya geç (panel). */
  asamayaGec(a: number): void {
    for (const k of this.korumalar) if (k.canli) k.bitir(new THREE.Vector2(1, 0));
    this.asama = a;
    this.can = a >= 3 ? CAN * 0.33 : CAN;
    this.asamaBasiCan = this.can;
    this.yerineKoy();
    this.durumaGec(this.asama >= 3 ? 'dinle' : 'bekle');
  }

  /** Kart 21: katır çağrılmalı mı (yalnız Sarı-Bel; Aşama 2 ikinci yarısı). */
  private katirCagirmali(sn: number): boolean {
    const k = this.katir;
    return !!k && k.cagrilabilir && this.asama === 2 && this.can <= CAN * 0.66 && this.yayaSayac >= CAGRI_YAYA
      && sn - this.sonCagri >= CAGRI_ARA && this.cagriSayisi < CAGRI_EN_COK;
  }

  durumSatiri(): string {
    return `Malgun: aşama ${this.asama} · can ${Math.round(this.can)}/${CAN} · ${this.durum}${this.durum === 'uyari' ? ` (${this.saldiri})` : ''}`;
  }

  private tasi(x: number, z: number): void {
    // Kart 05: duvar ve kayaların içine girmez, sürtünerek kayar.
    const p = this.grup.position;
    p.x = x;
    p.z = z;
    carpismaCoz(p, YARICAP_CARPISMA, statikEngeller);
    this.sinir?.(p);
    this.carp.x = p.x;
    this.carp.z = p.z;
  }

  private acik(): number {
    if (this.durum === 'gozAcik') return GOZ_CARPAN;
    if (this.durum === 'tokezle') return TOKEZLE_CARPAN;
    return 0;
  }

  vurul(yon: THREE.Vector2, guc: number, hasar: number): void | 'kalkan' {
    if (!this.canli || this.durum === 'diz' || this.durum === 'gecis') return 'kalkan';
    const c = this.acik();
    if (c === 0) {
      // Destan: mızrak ve kılıç işlemez (K L.61560). Manas geri seker.
      this.savunma.sek(new THREE.Vector3(-yon.x, 0, -yon.y), 3);
      const sn = oyunSaati() / 1000;
      if (sn - this.sonUyariYazi > 3) {
        this.sonUyariYazi = sn;
        this.savunma.metin(this.asama >= 3 ? 'İşlemiyor: tökezlemesini bekle' : 'Silah işlemiyor: süpürmeyi savuştur, gözünü vur', '#d9d2c3');
      }
      return 'kalkan';
    }
    this.can -= hasar * c;
    this.parlama = 1;
    this.itme.set(yon.x, 0, yon.y).multiplyScalar(0.3 * guc);
    if (this.asama === 2 && this.can <= CAN * 0.33) {
      // Aşama 3: göz kör olur (destanda Sırgak'ın mızrağı; burada Manas'ın vuruşu).
      this.can = CAN * 0.33;
      this.gecisBaslat(3, 'Malgun\'un gözü kör oldu! Hücumundan kaç');
      this.katir?.urk(); // Kart 21: Aşama 3'te katır yok (ürker, çöker; arenadan çıkmaz)
      return;
    }
    if (this.can <= 0) {
      this.can = 0;
      this.durumaGec('diz');
      this.savunma.metin('Malgun diz çöktü! Vuruş\'a dokun', '#f2c85b');
    }
  }

  bitir(): void {
    // Karar #30: son vuruş Almambet'te kalır. Ara sahne gelince yerini alacak.
    this.durumaGec('olu');
    this.carp.r = 0;
    this.savunma.metin('Sırgak miğferini düşürür, Almambet son vuruşu vurur', '#f2c85b');
    this.bitince?.();
  }

  private gecisBaslat(sonraki: number, yazi: string): void {
    this.sonGecis = sonraki;
    this.durumaGec('gecis');
    this.savunma.metin(yazi, '#f2c85b');
    ulumaSesi();
    this.savas.etki(0.15, 0.7);
  }

  private durumaGec(d: Durum): void {
    this.durum = d;
    this.t = 0;
    if (d === 'bekle') this.bekleSure = 0.6 + Math.random() * 0.8;
    if (d === 'uyari' || d === 'hucumUyari') { if (this.kirmizi) derinSes(); else cinSesi(); }
    if (d === 'saldir') savurusSesi(2);
    if (d === 'gozAcik') this.savunma.metin('Gözü açık! Vur', '#f2c85b');
    if (d === 'tokezle') { kalkanKirildiSesi(); this.savunma.metin('Tökezledi! Vur', '#f2c85b'); }
    if (d === 'cagir') { seslenmeSesi(); this.savunma.metin('Malgun katırını çağırıyor!', '#ff8a6a'); } // ıslık: var olan ses (yer tutucu)
  }

  guncelle(dt: number, oyuncu: THREE.Vector3): void {
    if (this.arenaDisi?.(oyuncu)) {
      this.beyaz.visible = this.kirmiziIsaret.visible = this.halka.visible = false;
      this.cubuk.goster(false, `Malgun · Aşama ${this.asama}`, this.can / CAN);
      return;
    }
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
    const yuz = (carpan = 1) => {
      const f = aciFark(oyuncuYon, this.bakis);
      this.bakis += Math.sign(f) * Math.min(Math.abs(f), DONUS * carpan * dt);
    };
    const oyuncuCanli = this.savunma.can > 0;
    let yuruyor = false;
    let diz = 0; // 0 ayakta, 1 diz çökmüş (göz erişilir)

    switch (this.durum) {
      case 'uyuyor':
        // Aşama 1: korumalar yenilene kadar dev uzakta bekler (destan: önce kırk gözcü).
        if (this.korumalar.every((y) => !y.canli) && uzak <= UYANMA_MENZIL && oyuncuCanli) {
          this.asama = 2;
          this.asamaBasiCan = CAN;
          this.gecisBaslat(2, 'Malgun uyandı! Süpürmeyi savuştur, gözüne vur');
        }
        break;
      case 'gecis': {
        // 4.4: 2–3 sn kısa sahne; saldırı yok. Doğrulur, gürzünü kaldırır.
        yuz(1.5);
        const p = Math.min(1, this.t / GECIS);
        this.gurzKol.rotation.x = -1.6 * Math.sin(p * Math.PI);
        if (this.sonGecis === 3) this.gozMat.color.setHex(0x553333);
        if (this.t >= GECIS) {
          this.asama = this.sonGecis;
          this.asamaBasiCan = this.can;
          this.durumaGec(this.asama >= 3 ? 'dinle' : 'bekle');
        }
        break;
      }
      case 'yaklas':
        yuz();
        if (!oyuncuCanli) break;
        if (this.katir?.etkin) { this.durumaGec('bekle'); break; } // Kart 21: katır koşarken Malgun şeride yürümez
        if (uzak > SUPURME_MENZIL - 0.5 && Math.abs(aciFark(oyuncuYon, this.bakis)) < 0.7) {
          const adim = Math.min(uzak - (SUPURME_MENZIL - 0.6), YURUME * dt);
          this.tasi(k.x + Math.sin(this.bakis) * adim, k.z + Math.cos(this.bakis) * adim);
          yuruyor = true;
        } else if (uzak <= SUPURME_MENZIL - 0.4) this.durumaGec('bekle');
        break;
      case 'bekle':
        yuz();
        if (!oyuncuCanli) break;
        if (this.katir?.etkin) { this.t = 0; break; } // Kart 21: katır uyarı/hücum/sendelemedeyken saldırı başlatmaz
        if (this.katirCagirmali(sn)) {
          // Çekilme yanı ıslıkta bir kez seçilir (arena ortasına doğru); çekilme ıslıkla başlar (sinematograf, savaş tasarımcısı).
          const m = this.katir!.merkezX - oyuncu.x;
          this.cekilYan = Math.abs(m) > 1 ? Math.sign(m) : -this.katir!.yon;
          this.durumaGec('cagir');
          break;
        }
        if (uzak > SUPURME_MENZIL + 0.3) { this.durumaGec('yaklas'); break; }
        if (this.t >= this.bekleSure) {
          // Yakındaysa yere vurma (kırmızı) olasılığı artar; süpürme daha sık (göz fırsatı).
          // Aynı saldırı üst üste en çok 2 kez (sıkmasın; göz fırsatı düzenli gelsin).
          const vurmaOlasi = this.seri >= 2 ? (this.saldiri === 'vurma' ? 0 : 1) : uzak < 2.8 ? 0.4 : 0.2;
          const yeni: Saldiri = Math.random() < vurmaOlasi ? 'vurma' : 'supurme';
          this.seri = yeni === this.saldiri ? this.seri + 1 : 1;
          this.saldiri = yeni;
          this.kirmizi = this.saldiri === 'vurma';
          this.durumaGec('uyari');
        }
        break;
      case 'uyari': {
        yuz(this.kirmizi ? 0.3 : 0.7);
        const sure = ayar.uyariSure * (this.ikinciVurma ? 0.8 : this.kirmizi ? 1.4 : 1.15);
        const p = Math.min(1, this.t / sure);
        if (this.kirmizi) this.gurzKol.rotation.x = -2.6 * p; // gürzü başının üstüne kaldırır
        else { this.gurzKol.rotation.y = 1.3 * p; this.gurzKol.rotation.x = -1.2 * p; } // yana çeker
        if (p >= 1) {
          let sonuc;
          if (this.kirmizi) {
            // Yere vurma: çevresine; yön fark etmez (halka).
            sonuc = this.savunma.coz(true, uzak, oyuncuYon, oyuncuYon, VURMA_HASAR, 'Malgun (yere vurma)', VURMA_MENZIL);
            this.savas.etki(0.1, 0.8);
            // Kart 15: toz yalnız son vuruşta; ikinci yere vurma gelecekse (aşama 2 sonu) toz onun uyarısını örtmesin (E.2).
            if (!(!this.ikinciVurma && this.can <= CAN * 0.66)) efekt.cikar('yereVurmaToz', { x: this.konum.x + Math.sin(this.bakis) * 1.5, y: this.konum.y, z: this.konum.z + Math.cos(this.bakis) * 1.5 }, this.bakis);
          } else {
            sonuc = this.savunma.coz(false, uzak, oyuncuYon, this.bakis, SUPURME_HASAR, 'Malgun (süpürme)', SUPURME_MENZIL);
          }
          this.durumaGec('saldir');
          // Kullanıcı denemesi: gözüne nasıl vurulacağı anlaşılmadı. Süpürme savuşturulamazsa ilk 3 kez yol göster.
          if (!this.kirmizi && sonuc !== 'savuşturdun' && this.ipucu < 3) {
            this.ipucu++;
            setTimeout(() => this.savunma.metin('Beyaz parıltıda Savuştur\'a bas: gözü açılır', '#f2c85b'), 900);
          }
          if (sonuc === 'savuşturdun') {
            // Gürz geri teper, dev diz çöker: tek göz erişilir (K L.61800).
            this.itme.set(-dx / uzak, 0, -dz / uzak).multiplyScalar(1.2);
            this.durumaGec('gozAcik');
          }
        }
        break;
      }
      case 'saldir': {
        const p = Math.min(1, this.t / 0.22);
        if (this.kirmizi) this.gurzKol.rotation.x = THREE.MathUtils.lerp(-2.6, -0.9, p);
        else this.gurzKol.rotation.y = THREE.MathUtils.lerp(1.3, -1.4, p);
        if (p >= 1) {
          if (this.kirmizi) {
            // Aşama 2'nin ikinci yarısında (can %66 altı) yere iki kez vurur.
            if (!this.ikinciVurma && this.can <= CAN * 0.66) { this.ikinciVurma = true; this.durumaGec('uyari'); }
            else { this.ikinciVurma = false; this.durumaGec('saplandi'); }
          } else this.durumaGec('saplandi');
        }
        break;
      }
      case 'saplandi':
        // Gürzü toparlar (vurulmaz: gövde zırhlı).
        if (this.t >= 0.9) { this.yayaSayac++; this.durumaGec('bekle'); }
        break;
      case 'cagir':
        // Kart 21: ıslık (0,6 sn); sonra katır gelir. Çağrı aralığı ıslıktan ölçülür.
        yuz();
        if (this.t >= ISLIK) {
          this.katir?.cagir(oyuncu);
          this.cagriSayisi++;
          this.sonCagri = sn;
          this.yayaSayac = 0;
          this.durumaGec('bekle');
        }
        break;
      case 'gozAcik':
        diz = Math.min(1, this.t / 0.25);
        if (this.t >= GOZ_ACIK) this.durumaGec('bekle');
        break;
      case 'dinle':
        // Aşama 3: kör; sesi dinler, sonra oyuncunun o anki yerine hücum eder.
        if (!oyuncuCanli) break;
        this.bas.rotation.y = 0.5 * Math.sin(sn * 2.5);
        if (this.t >= 1.6) {
          this.hucumYon = oyuncuYon;
          this.kirmizi = true;
          this.durumaGec('hucumUyari');
        }
        break;
      case 'hucumUyari': {
        // Yöne döner, ayaklarını yere vurur; yön kilitlenir (yana çıkan kurtulur).
        const f = aciFark(this.hucumYon, this.bakis);
        this.bakis += Math.sign(f) * Math.min(Math.abs(f), 4 * dt);
        this.ic.rotation.x = 0.15 * Math.min(1, this.t / 0.4);
        if (this.t >= ayar.uyariSure * 1.3) {
          this.bakis = this.hucumYon;
          this.hucumGitti = 0;
          this.hucumVurdu = false;
          savurusSesi(2);
          this.durumaGec('hucum');
        }
        break;
      }
      case 'hucum': {
        const adim = HUCUM_HIZ * dt;
        this.tasi(k.x + Math.sin(this.bakis) * adim, k.z + Math.cos(this.bakis) * adim);
        this.hucumGitti += adim;
        yuruyor = true;
        if (!this.hucumVurdu && uzak < 1.9) {
          this.hucumVurdu = true;
          // Yakalayıp savurur: kırmızı, kaçılır. Darbe alınırsa uzağa fırlar.
          const sonuc = this.savunma.coz(true, uzak, oyuncuYon, oyuncuYon, HUCUM_HASAR, 'Malgun (hücum)', 2.2);
          if (sonuc === 'darbe aldın') this.savunma.sek(new THREE.Vector3(Math.sin(this.bakis), 0, Math.cos(this.bakis)), 9);
        }
        if (this.hucumGitti >= HUCUM_YOL) this.durumaGec('tokezle');
        break;
      }
      case 'tokezle':
        diz = Math.min(1, this.t / 0.3) * 0.7;
        if (this.t >= TOKEZLE) this.durumaGec('dinle');
        break;
      case 'diz':
        diz = 1;
        break;
      case 'olu':
        this.dusus = Math.min(1, this.dusus + dt / 0.8);
        this.ic.rotation.x = -Math.PI / 2 * this.dusus;
        if (this.t >= 4) this.grup.visible = false;
        break;
    }

    // Kart 21 (sinematograf B, savaş tasarımcısı): katır çağrılınca Malgun şeritten ≥3 m uzakta durur (gerekirse çekilir).
    // Sinematograf: kamera güneyden baktığı için Malgun oyuncunun x'inden ≥6 m yana da kayar (şeridi ve oyuncuyu örtmesin);
    // yan, çağrıda bir kez seçilir (arena ortasına doğru), katır döngüsü bitene dek değişmez. Toplam hız ≤3,5 m/sn.
    this.cekiliyor = false;
    this.cekilHiz = 0;
    if (this.katir && (this.durum === 'cagir' || (this.katir.etkin && (this.durum === 'bekle' || this.durum === 'yaklas')))) {
      const enAz = this.durum === 'cagir' ? this.katir.malgunEnAzZTahmin(oyuncu) : this.katir.malgunEnAzZ;
      // Şerit payı (z) önceliklidir: yan hedef, Malgun'un o z'de arenaya sığdığı genişlikle sınırlanır.
      const yS = this.katir.malgunYanSinir(Math.max(k.z, enAz)), mx = this.katir.merkezX;
      const yanHedef = THREE.MathUtils.clamp(oyuncu.x + this.cekilYan * YAN_PAY, mx - yS, mx + yS);
      let vx = Math.abs(k.x - oyuncu.x) < YAN_PAY - 0.01 || Math.abs(k.x - mx) > yS ? yanHedef - k.x : 0, vz = Math.max(0, enAz - k.z);
      // Şeridin kuzeyindeyse (duvar tarafı) önce yana çıkar, sonra güneye geçer (oyuncunun üstünden geçmesin).
      if (k.z < this.katir.cizgiZ && vx !== 0) vz = 0;
      const L = Math.hypot(vx, vz);
      if (L > 0.05) {
        // Gidilen yöne döner, baktığı yöne yürür (ayak kaymasın); dönerken yavaşlar.
        const yon = Math.atan2(vx, vz), f = aciFark(yon, this.bakis);
        this.bakis += Math.sign(f) * Math.min(Math.abs(f), CEKIL_DONUS * dt);
        const hiz = CEKIL_HIZ * Math.max(0, Math.cos(aciFark(yon, this.bakis)));
        const adim = Math.min(L, hiz * dt);
        this.tasi(k.x + Math.sin(this.bakis) * adim, k.z + Math.cos(this.bakis) * adim);
        this.cekiliyor = true;
        this.cekilHiz = hiz;
      }
    }
    if (this.katir) this.katir.malgunHazir = !this.cekiliyor;
    if (this.katir && !this.katir.etkin && this.durum !== 'cagir') this.cekilYan = 0;
    this.katir?.guncelle(dt, oyuncu);
    // Duruş: diz çökünce gövde alçalır, baş öne eğilir (göz kılıç boyuna iner).
    if (this.durum !== 'olu' && this.durum !== 'hucumUyari') {
      this.ic.position.y = -1.2 * diz + (yuruyor ? Math.abs(Math.sin(sn * (this.durum === 'hucum' ? 9 : 4))) * 0.08 : 0);
      this.ic.rotation.x = 0.35 * diz;
    }
    if (this.durum !== 'uyari' && this.durum !== 'saldir' && this.durum !== 'gecis') {
      this.gurzKol.rotation.x += (0 - this.gurzKol.rotation.x) * Math.min(1, 4 * dt);
      this.gurzKol.rotation.y += (0 - this.gurzKol.rotation.y) * Math.min(1, 4 * dt);
    }
    if (this.durum !== 'dinle') this.bas.rotation.y *= Math.max(0, 1 - 6 * dt);
    this.ic.rotation.y = this.bakis;

    this.parlama = Math.max(0, this.parlama - dt / 0.12);
    this.govdeMat.emissiveIntensity = this.parlama * 0.5;
    const gozParla = this.durum === 'gozAcik' ? 1.4 + 0.6 * Math.sin(sn * 12) : this.asama >= 3 ? 0 : 0.15;
    this.gozMat.emissiveIntensity = gozParla;
    // Açık nokta açıkça görünsün: göz büyür ve parlar.
    this.goz.scale.setScalar(this.durum === 'gozAcik' ? 1.6 + 0.2 * Math.sin(sn * 12) : 1);
    if (this.asama < 3 && this.durum !== 'gecis') this.gozMat.color.setHex(0xe8e2c8);
    this.modeliGuncelle(dt, yuruyor, sn);
    this.isaretler(oyuncu);
  }

  /** Model yüklüyse: blok duruşunun (alçalma, eğilme) yerine klip ve kod duruşu. */
  private modeliGuncelle(dt: number, yuruyor: boolean, sn: number): void {
    const m = this.model;
    if (!m.hazir) return;
    this.ic.position.y = 0;
    this.ic.rotation.x = 0;
    // Kart 21: ıslıkta ayakta durur (çağır klibi yok; malgunModel değişmez); şeritten çekilirken yürür.
    const d = this.cekiliyor ? 'yaklas' : this.durum === 'cagir' ? 'bekle' : this.durum;
    const vurma = this.saldiri === 'vurma' && (d === 'uyari' || d === 'saldir' || d === 'saplandi');
    let p = 0;
    if (d === 'uyari') p = this.t / (ayar.uyariSure * (this.ikinciVurma ? 0.8 : this.kirmizi ? 1.4 : 1.15));
    else if (d === 'saldir') p = this.t / 0.22;
    else if (d === 'gecis') p = this.t / GECIS;
    else if (d === 'hucumUyari') p = this.t / (ayar.uyariSure * 1.3);
    m.guncelle(dt, d, this.t, {
      vurma, ikinci: this.ikinciVurma && (d === 'uyari' || d === 'saldir'), p: Math.min(1, p),
      hiz: this.cekiliyor ? this.cekilHiz : yuruyor ? (d === 'hucum' ? HUCUM_HIZ : YURUME) : 0,
      basDon: d === 'dinle' ? this.bas.rotation.y : 0,
      dusus: d === 'olu' ? this.dusus : 0,
      parlama: this.parlama,
    });
    // Göz: olağanda sönük amber, açıkken nabız gibi parlar; kör olunca söner.
    m.gozParla(d === 'gozAcik' ? 2.5 + 0.5 * Math.sin(sn * 12) : this.asama >= 3 || (d === 'gecis' && this.sonGecis === 3 && this.t > GECIS * 0.3) ? 0 : 1);
  }

  private isaretler(oyuncu: THREE.Vector3): void {
    const p = this.konum;
    const q = this.kamera.quaternion;
    const uyari = this.durum === 'uyari' || this.durum === 'hucumUyari';
    this.beyaz.visible = uyari && !this.kirmizi;
    this.kirmiziIsaret.visible = uyari && this.kirmizi;
    this.halka.visible = this.durum === 'uyari' && this.saldiri === 'vurma';
    if (uyari) {
      const sure = this.durum === 'hucumUyari' ? ayar.uyariSure * 1.3 : ayar.uyariSure * (this.kirmizi ? 1.4 : 1.15);
      const o = Math.min(1, this.t / sure);
      const isaret = this.kirmizi ? this.kirmiziIsaret : this.beyaz;
      isaret.position.set(p.x, p.y + BOY + 0.9, p.z);
      isaret.quaternion.copy(q);
      isaret.scale.setScalar(0.7 + 0.6 * o + (o > 0.85 ? 0.25 : 0));
      uyariOklari.bildir(p, this.kirmizi, o);
      if (this.halka.visible) {
        this.halka.position.set(p.x, p.y + 0.04, p.z);
        (this.halka.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.5 * o;
      }
    }
    // Patron çubuğu.
    const goster = this.savasta(oyuncu);
    this.cubuk.goster(goster, `Malgun · Aşama ${this.asama}`, this.can / CAN);
  }
}
