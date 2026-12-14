import * as THREE from 'three';
import type { Kontrol, Tus } from './kontrol';
import type { Carpisma } from './sahne';
import { ayar } from './ayarlar';
import { Savas, type Hedef } from './savas';
import { Savunma } from './savunma';
import { Yagmaci, SaldiriHakki } from './dusman';
import { Kurt, Suru } from './kurt';
import { Gozcu } from './gozcu';
import { Kalkanli } from './kalkanli';
import { Uzakci } from './uzakci';
import { Malgun } from './malgun';
import { Kocacas } from './kocacas';
import { Albarsti } from './albarsti';
import { KirkCilten } from './cilten';
import { ManasModel } from './manasModel';
import type { OtAlani } from './sahne';
import { Almambet } from './almambet';
import { zorluk } from './zorluk';

// Deneme oyuncusu. Adım 7.1 (Karar #44): yürüme/koşma, hızlanma-durma, dönüş,
// yaylı kamera takibi, duvar çarpışması ve dövüş modunda geri çekilen kamera (4.7).
const GOVDE_YARICAP = 0.35;
const BAS_YUKSEKLIK = 1.4; // kameranın baktığı nokta
const GERI_DONUS_BEKLE = 2000; // ms, 4.7: elle oynandıktan 2 sn sonra arkaya döner
const OMUZ = 0.45; // keşifte omuz üstü kayma (m); dövüşte 0
/**
 * 8.5 patron kamerası (sinematograf kararı): uzaklık, eğim, odak kayması k×(patron−oyuncu) (yatay, en çok ust m),
 * patron boyu (başı ekranın üst %20'sinin altında tutulur). Kocacaş uzaktayken (14 m+) fov 62°.
 */
const PATRON_KAM = {
  malgun: { uzak: 8.5, yakinUzak: 8.5, egim: 0.34, k: 0.4, ust: 2.0, boy: 4.3 },
  kocacas: { uzak: 11, yakinUzak: 11, egim: 0.3, k: 0.6, ust: 4.0, boy: 1.8 },
  albarsti: { uzak: 7.5, yakinUzak: 6.5, egim: 0.38, k: 0.35, ust: 2.5, boy: 2.5 },
};
const PATRON_OMUZ = 0.6;
const BAS_SINIR = 0.2; // patron başı ekranın üstünden bu oranın altında kalsın (HUD %12 + pay)
const EGIM = { kesif: 0.22, dovus: 0.42 }; // kamera bakış eğimi (radyan)
const KAM_PAY = 0.25; // duvarla kamera arasında bırakılan boşluk
const KAM_EN_YAKIN = 0.8;
const ISIN_KAYMA = 0.22; // kalın ışın: merkez + 4 yan ışın

/** Kritik sönümlü yay (Unity SmoothDamp yöntemi): hedefi geçmeden yumuşakça yaklaşır. */
function yay(simdi: number, hedef: number, hiz: { v: number }, sure: number, dt: number): number {
  if (sure <= 0.0001) { hiz.v = 0; return hedef; }
  const omega = 2 / sure;
  const x = omega * dt;
  const us = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const fark = simdi - hedef;
  const ara = (hiz.v + omega * fark) * dt;
  hiz.v = (hiz.v - omega * ara) * us;
  return hedef + (fark + ara) * us;
}

function aciFark(a: number, b: number): number {
  const f = a - b;
  return Math.atan2(Math.sin(f), Math.cos(f));
}

export class Oyuncu {
  private yon = 0; // karakterin baktığı yön (radyan, y ekseni)
  private hiz = new THREE.Vector3(); // m/sn, yatay
  private kamYaw = Math.PI;
  private kamPitch = EGIM.kesif;
  dovus = false;

  // Kamera yayları
  private odak = new THREE.Vector3();
  private odakHiz = [{ v: 0 }, { v: 0 }, { v: 0 }];
  private uzak = 4.5;
  private uzakHiz = { v: 0 };
  private egimHiz = { v: 0 };
  private omuz = OMUZ;
  private omuzHiz = { v: 0 };
  private odakKay = new THREE.Vector3(); // patronda odağın patrona doğru kayması
  private dikeyEk = 0; // patron başı üst şeride girerse odak yukarı (m)
  private uzakEk = 0; // o da yetmezse uzaklık (m)
  private egimEk = 0; // patron oyuncuyu kapatırsa kamera yukarıdan bakar (rad)
  private kayCarp = 1; // oyuncunun ayağı ipucu yazısına inerse odak kayması azalır
  private fovHedef = 0;
  private gercekUzak = 4.5; // çarpışmadan sonra
  private gercekHiz = { v: 0 };
  private carpti = false;
  private ilkKare = true;
  private isin = new THREE.Raycaster();

  private kacinSure = 0;
  private kacinToplam = 0;
  private kacinHiz = 0;
  private yuvarlaniyor = false;
  private kacinYon = new THREE.Vector3();
  private itme = new THREE.Vector3(); // darbe alınca geri itilme (m/sn)
  private koruyor = false;
  private halka: THREE.Mesh;
  private halkaSure = 0;
  private model: ManasModel;
  private sonDarbe = 0;
  private parilti: THREE.PointLight;
  private pariltiSure = 0;
  /** Tuşa basıldığı an → bu karede çizilecek tepkiler; gecikme ölçümü için. */
  bekleyenDokunus: number[] = [];
  readonly savas: Savas;
  readonly savunma: Savunma;
  readonly yagmacilar: Yagmaci[];
  readonly hak: SaldiriHakki;
  readonly suru = new Suru();
  readonly gozculer: Gozcu[] = [];
  readonly kalkanlilar: Kalkanli[] = [];
  readonly uzakcilar: Uzakci[] = [];
  readonly malgunKorumalari: Yagmaci[] = [];
  readonly malgun: Malgun;
  readonly kocacas: Kocacas;
  readonly albarsti: Albarsti;
  readonly cilten: KirkCilten;
  readonly almambet: Almambet;
  /** 7.5b: uzun otta kendiliğinden eğilir (4.1); gözcüler daha zor görür. */
  gizli = false;
  /** 8.3: uzun otta çömelir, kısa çimde yüz üstü uzanır. */
  gizlenme: 'yok' | 'comel' | 'yuzustu' = 'yok';
  private gizliYazi: HTMLDivElement;
  private olumSure = 0; // >0: düştü, karartma sürüyor
  private karartma: HTMLDivElement;

  constructor(
    private govde: THREE.Group,
    private kamera: THREE.PerspectiveCamera,
    sahne: THREE.Scene,
    private engeller: THREE.Object3D[],
    private carpismalar: Carpisma[],
    private otlar: OtAlani[] = [],
  ) {
    this.halka = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 0.75, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }),
    );
    this.halka.rotation.x = -Math.PI / 2;
    this.halka.visible = false;
    sahne.add(this.halka);
    this.model = new ManasModel(this.govde);
    this.parilti = new THREE.PointLight(0xf2c85b, 0, 8);
    sahne.add(this.parilti);
    this.govde.position.set(0, 0, 3);
    this.savas = new Savas(sahne, carpismalar, kamera);
    this.savunma = new Savunma(sahne, carpismalar, this.savas, kamera);
    this.cilten = new KirkCilten(sahne, this.savas, this.savunma);
    this.almambet = new Almambet(sahne, this.savas, this.savunma);
    this.govde.rotation.order = 'YXZ'; // yuvarlanmada öne takla
    // 7.4a: ilk düşman, yaya at yağmacısı. Başlangıçta sağda, ~11 m ötede.
    // 7.4b: üçlü grup; aynı anda en çok 2'si saldırır (4.3).
    this.hak = new SaldiriHakki(2);
    zorluk.dinle(() => { this.hak.enCok = zorluk.deger.saldiran; }); // 7.8
    this.yagmacilar = [];
    for (const [i, ev] of ([[-11, 2], [-12.2, 3.8], [-12.2, 0.2]] as const).entries()) {
      this.yagmacilar.push(new Yagmaci(`yağmacı ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, this.savas, this.savunma, kamera, this.hak, this.yagmacilar));
    }
    // 7.5a: kurt sürüsü, başlangıcın önünde ~16 m ötede (kuklaların arkasında). Hak yağmacılarla ortak.
    for (const [i, ev] of ([[-1.5, 19], [1.5, 19.5], [0, 21], [0, 19.8]] as const).entries()) {
      new Kurt(i === 3 ? 'boz önder' : `kurt ${i + 1}`, i === 3, { x: ev[0], z: ev[1] }, sahne, carpismalar, this.savas, this.savunma, kamera, this.hak, this.suru);
    }
    // 7.5b: ot tarlasının ötesinde iki gözcü devriye gezer; boru sesine kamptaki iki yağmacı koşar.
    for (const [i, ev] of ([[28, -1], [28, 2]] as const).entries()) {
      this.yagmacilar.push(new Yagmaci(`kamp yağmacısı ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, this.savas, this.savunma, kamera, this.hak, this.yagmacilar));
    }
    new Gozcu('gözcü 1', { x: 17.5, z: -6 }, { x: 17.5, z: 3 }, sahne, carpismalar, this.savas, this.yagmacilar, this.gozculer);
    new Gozcu('gözcü 2', { x: 10, z: -9.5 }, { x: 16, z: -9.5 }, sahne, carpismalar, this.savas, this.yagmacilar, this.gozculer);
    // 7.5c: kalkanlı mızrakçı ve yanında bir yağmacı (birbirinin zayıf yanını kapatsınlar). Başlangıcın arkasında.
    this.yagmacilar.push(new Yagmaci('yağmacı (kalkanlının yanında)', { x: 5, z: -10.5 }, sahne, carpismalar, this.savas, this.savunma, kamera, this.hak, this.yagmacilar));
    this.kalkanlilar.push(new Kalkanli('kalkanlı mızrakçı', { x: 3, z: -9 }, sahne, carpismalar, this.savas, this.savunma, kamera, this.hak, this.yagmacilar));
    // 7.5d: okçu ve tüfekçi, önlerinde bir yağmacı. Yurdun arkasında (−x, −z).
    this.yagmacilar.push(new Yagmaci('yağmacı (okçuların önünde)', { x: -9, z: -12 }, sahne, carpismalar, this.savas, this.savunma, kamera, this.hak, this.yagmacilar));
    this.uzakcilar.push(new Uzakci('okçu', 'okcu', { x: -10, z: -17 }, sahne, carpismalar, this.savas, this.savunma, kamera, this.yagmacilar, this.hak));
    this.uzakcilar.push(new Uzakci('tüfekçi', 'tufekci', { x: -13.5, z: -14 }, sahne, carpismalar, this.savas, this.savunma, kamera, this.yagmacilar, this.hak));
    // 7.6a: Malgun arenası (sağ önde, ~35 m). Önce 3 koruma (destandaki kırk gözcünün yerine), dev arkada bekler.
    for (const [i, ev] of ([[-27, 21], [-30, 20.5], [-33, 21]] as const).entries()) {
      const y = new Yagmaci(`Malgun'un koruması ${i + 1}`, { x: ev[0], z: ev[1] }, sahne, carpismalar, this.savas, this.savunma, kamera, this.hak, this.malgunKorumalari);
      this.malgunKorumalari.push(y);
      this.yagmacilar.push(y);
    }
    this.malgun = new Malgun({ x: -30, z: 28 }, sahne, carpismalar, this.savas, this.savunma, kamera, this.malgunKorumalari);
    // 7.6b: Kocacaş arenası (sol önde, sur boyu; giriş 25, 18).
    this.kocacas = new Kocacas(sahne, carpismalar, engeller, this.savas, this.savunma, kamera);
    // 7.6c: Albarstı, karlı geçit (ileride; giriş -5, 44).
    this.albarsti = new Albarsti(sahne, carpismalar, this.savas, this.savunma, kamera);
    this.gizliYazi = document.createElement('div');
    this.gizliYazi.id = 'gizli';
    this.gizliYazi.textContent = 'Gizlisin';
    document.body.appendChild(this.gizliYazi);
    this.karartma = document.createElement('div');
    Object.assign(this.karartma.style, {
      position: 'fixed', inset: '0', background: '#000', opacity: '0', pointerEvents: 'none', zIndex: '1',
      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#efe4cc', font: '700 22px system-ui,sans-serif',
    });
    this.karartma.textContent = 'Manas yere düştü…';
    document.body.appendChild(this.karartma);
    this.savunma.olunce = () => { if (this.olumSure <= 0) this.olumSure = 2; }; // denetim: düşerken süre uzamasın
  }

  /** Kayıt için: kapsülün yeri ve yönü. */
  konumAl(): { x: number; z: number; yon: number } {
    return { x: this.govde.position.x, z: this.govde.position.z, yon: this.yon };
  }

  konumKoy(k: { x: number; z: number; yon: number }): void {
    this.govde.position.set(k.x, 0, k.z);
    this.carpismaCoz();
    this.yon = k.yon;
    this.kamYaw = k.yon + Math.PI;
    this.hiz.set(0, 0, 0);
    this.ilkKare = true;
  }

  /** 7.7a: Kut göstergesine dokununca. Kut dolu değilse ya da düşmüşse false. */
  kirkCilten(): boolean {
    if (this.olumSure > 0) return false;
    return this.cilten.cagir(this.govde.position);
  }

  /** Almambet'in hava taşı için: kuklalar dışındaki hedefler (her karede yeni dizi kurmasın). */
  private dusmanListe: Hedef[] = [];
  private dusmanlar(): Hedef[] {
    const l = this.dusmanListe;
    l.length = 0;
    for (const h of this.savas.hedefler) if (!(this.savas.kuklalar as Hedef[]).includes(h)) l.push(h);
    return l;
  }

  /** Düşünce ya da panelden: başlangıca dön, can ve tulum dolu, düşmanlar başta. */
  yenidenBasla(): void {
    this.olumSure = 0;
    this.karartma.style.opacity = '0';
    this.savunma.yenile();
    this.cilten.bitir();
    this.almambet.sifirla();
    // 4.4: patron dövüşünde düşülürse o aşamanın başından devam (arena girişinde).
    // Denetim: yalnız düşülen yerdeki patron sürer; yenilen patron dirilmez; yarım kalan başka patron baştan kurulur.
    const p = this.govde.position;
    const patronlar = [
      { b: this.malgun, giris: { x: -30, z: 16, yon: 0 } },
      { b: this.kocacas, giris: { x: 25, z: 18, yon: 0 } },
      { b: this.albarsti, giris: { x: -5, z: 44, yon: 0 } },
    ];
    const burada = patronlar.find(({ b }) => b.asama >= 2 && b.canli && (b.savasta(p) || b.konum.distanceTo(p) < 30));
    for (const { b } of patronlar) if (b !== burada?.b && b.canli) b.sifirla();
    if (burada) {
      this.konumKoy(burada.giris);
      burada.b.asamadanDevam();
    } else this.konumKoy({ x: 0, z: 3, yon: 0 });
    // Malgun'un korumaları: Malgun yenildiyse ya da dövüşü sürüyorsa ölü kalır.
    const korumaDiril = this.malgun.canli && burada?.b !== this.malgun;
    for (const y of this.yagmacilar) if (korumaDiril || !this.malgunKorumalari.includes(y)) y.sifirla();
    this.suru.sifirla();
    for (const g of this.gozculer) g.sifirla();
    for (const k of this.kalkanlilar) k.sifirla();
    for (const u of this.uzakcilar) u.sifirla();
  }

  /** Panel satırı. */
  durumSatiri(): string {
    const h = this.hiz.length();
    const tur = h < 0.05 ? 'duruyor' : h > ayar.yurume + 0.15 ? 'koşuyor' : 'yürüyor';
    const kam = this.carpti ? `${this.gercekUzak.toFixed(1)} m (engel yüzünden yaklaştı)` : `${this.gercekUzak.toFixed(1)} m`;
    return `Hareket: ${h.toFixed(1)} m/sn, ${tur} · kamera ${kam} · ${this.dovus ? 'dövüş modu' : 'keşif'}`;
  }

  guncelle(dt: number, k: Kontrol): void {
    // Kamera sürükleme
    const s = k.kameraSurukleAl();
    this.kamYaw -= s.x * 0.006 * ayar.kamHassas;
    this.kamPitch = THREE.MathUtils.clamp(this.kamPitch + s.y * 0.004 * ayar.kamHassas, -0.1, 0.9);
    const elleBos = performance.now() - k.kameraSonDokunus > GERI_DONUS_BEKLE;

    // İstenen yön kameraya göre: joystick yukarı = kameranın baktığı yön.
    const ileri = new THREE.Vector3(-Math.sin(this.kamYaw), 0, -Math.cos(this.kamYaw));
    const sag = new THREE.Vector3(-ileri.z, 0, ileri.x);
    const istek = ileri.multiplyScalar(k.hareket.y).add(sag.multiplyScalar(k.hareket.x));
    const m = Math.min(1, istek.length());
    const istekYon = m > 0 ? istek.clone().normalize() : null;

    const basilan = k.basilanlar();
    const birakilan = k.birakilanlar();
    // Korunması kırıldı (Karar #52) ya da düştü (denetim): hiçbir şey yapamaz.
    const sersem = this.savunma.sersemSure > 0 || this.olumSure > 0 || this.savunma.can <= 0;
    for (const [tus, an] of basilan) {
      if (tus === 'vurus' || sersem) continue; // vuruş bırakınca çıkar (7.2)
      this.tusTepkisi(tus, istekYon, an);
      this.bekleyenDokunus.push(an);
    }
    const sv = this.savas.guncelle(
      dt, sersem ? null : basilan.get('vurus') ?? null, sersem ? null : birakilan.get('vurus') ?? null, sersem ? null : k.basiliMi('vurus'), k.dokunuslar(),
      this.govde.position, this.yon, istekYon, this.bekleyenDokunus,
    );
    if (sv.dondu) {
      // Vuruş donması: oyun bir an durur, kamera sarsılmaya devam eder.
      this.kameraGuncelle(0);
      return;
    }

    // 7.3–7.4a: saldıranlar; darbe alınırsa geri itilir.
    this.savunma.guncelle(dt, this.govde.position, k.basiliMi('savustur'));
    // 7.7b: Almambet; hava taşıyla donanlar bu karede güncellenmez (3 sn).
    const patronda = this.malgun.savasta(this.govde.position) || this.kocacas.savasta(this.govde.position) || this.albarsti.savasta(this.govde.position);
    this.almambet.guncelle(dt, this.govde.position, this.yon, this.yagmacilar, this.dusmanlar(), sersem || patronda ? null : k.basiliMi('guc'), patronda, this.gizli);
    const ab = this.almambet;
    for (const y of this.yagmacilar) if (!ab.donuk(y)) y.guncelle(dt, this.govde.position);
    for (const k of this.suru.kurtlar) if (!ab.donuk(k)) k.guncelle(dt, this.govde.position, this.yon);
    for (const k of this.kalkanlilar) if (!ab.donuk(k)) k.guncelle(dt, this.govde.position);
    for (const u of this.uzakcilar) if (!ab.donuk(u)) u.guncelle(dt, this.govde.position);
    this.malgun.guncelle(dt, this.govde.position);
    this.kocacas.guncelle(dt, this.govde.position, sersem ? null : k.basiliMi('guc'));
    this.albarsti.guncelle(dt, this.govde.position, this.yon, sersem ? null : k.basiliMi('guc'));
    this.cilten.guncelle(dt, this.govde.position);
    {
      const p = this.govde.position;
      const ot = this.otlar.find((o) => p.x > o.x1 && p.x < o.x2 && p.z > o.z1 && p.z < o.z2);
      // Saldırı, kaçınma ya da dövüşte ayağa kalkar.
      this.gizlenme = !ot || sv.saldiriyor || this.kacinSure > 0 || sersem ? 'yok' : ot.uzun ? 'comel' : 'yuzustu';
      this.gizli = this.gizlenme !== 'yok';
      const kosuyor = this.hiz.length() > ayar.yurume + 0.15;
      const iz = { konum: p, gorunurluk: this.gizli ? (kosuyor ? 0.5 : this.hiz.length() > 0.2 ? 0.1 : 0.05) : 1, kosuyor, can: this.savunma.can };
      for (const g of this.gozculer) g.guncelle(dt, iz);
      this.gizliYazi.style.display = this.gizli ? 'block' : 'none';
      // Eğilme: gövde alçalır (ot ~1 m).
      const hedefBoy = this.model.hazir ? 1 : this.gizli && this.kacinSure <= 0 ? 0.62 : 1; // modelde gerçek çömelme hareketi var
      this.govde.scale.y += (hedefBoy - this.govde.scale.y) * Math.min(1, 10 * dt);
    }
    const itme = this.savunma.itmeAl();
    if (itme) { this.itme.copy(itme); this.kacinSure = 0; }
    if (this.olumSure > 0) {
      // Düştü: karar, sonra başa dön (manasçının sözü ara sahnelerle gelecek, Karar #18).
      this.olumSure -= dt;
      this.karartma.style.opacity = String(Math.min(1, (2 - this.olumSure) * 1.5));
      if (this.olumSure <= 0) this.yenidenBasla();
      this.modelGuncelle(dt);
      this.kameraGuncelle(dt);
      return;
    }
    this.koruyor = !sersem && k.basiliMi('savustur') !== null && performance.now() - (k.basiliMi('savustur') ?? 0) > 150;

    const once = this.govde.position.clone();
    const kaciyor = this.kacinSure > 0;
    if (kaciyor) {
      this.kacinSure -= dt;
      this.govde.position.addScaledVector(this.kacinYon, this.kacinHiz * dt);
      const p = 1 - Math.max(0, this.kacinSure) / this.kacinToplam;
      this.govde.rotation.x = this.yuvarlaniyor ? (this.model.hazir ? 0 : p * Math.PI * 2) : Math.sin(p * Math.PI) * 0.25; // modelde takla hareketin içinde
      if (this.kacinSure <= 0) { this.govde.rotation.x = 0; this.hiz.set(0, 0, 0); }
    } else {
      // 8.3: çömelince en çok yürür, yüz üstü yavaş sürünür (~0,7 m/sn).
      const gizM = this.gizlenme === 'yuzustu' ? Math.min(m, ayar.kosmaEsik) * 0.23 : this.gizlenme === 'comel' ? Math.min(m, ayar.kosmaEsik * 0.99) : m;
      this.hizGuncelle(dt, sersem ? 0 : gizM * sv.hareketCarpan * (this.koruyor ? 0.4 : 1), istekYon); // korunurken yavaş, sersemken durur
      this.govde.position.addScaledVector(this.hiz, dt);
      if (sv.ileriHiz > 0) this.govde.position.add(new THREE.Vector3(Math.sin(this.yon), 0, Math.cos(this.yon)).multiplyScalar(sv.ileriHiz * dt));
    }
    this.carpismaCoz();
    if (dt > 0 && !kaciyor && !sv.saldiriyor) {
      // Duvara doğru olan hız kaybolur, duvar boyunca kayılır.
      this.hiz.copy(this.govde.position).sub(once).divideScalar(dt);
      this.hiz.y = 0;
    }
    // Darbe/korunma itmesi hızdan ayrı uygulanır (yoksa hıza karışıp ikiye katlanır).
    if (this.itme.lengthSq() > 0.0001) {
      this.govde.position.addScaledVector(this.itme, dt);
      this.itme.multiplyScalar(Math.max(0, 1 - 10 * dt));
      this.carpismaCoz();
    }

    // Yüz: gidilen yöne döner; koşarken daha yavaş.
    const h = this.hiz.length();
    const bakis = h > 0.2 ? Math.atan2(this.hiz.x, this.hiz.z) : istekYon ? Math.atan2(istekYon.x, istekYon.z) : null;
    if (sv.yonHedef !== null) {
      this.yon += aciFark(sv.yonHedef, this.yon) * Math.min(1, 25 * dt); // otomatik hedefe hızlı dönüş
    } else if (sv.saldiriyor) {
      // Saldırı sırasında yön sabit kalır.
    } else if (bakis !== null) {
      const oran = ayar.donus * (h > ayar.yurume + 0.15 ? ayar.kosmaDonus : 1);
      this.yon += aciFark(bakis, this.yon) * Math.min(1, oran * dt);
    }
    this.govde.rotation.y = this.yon;
    this.govde.rotation.z = this.savunma.sersemSure > 0 ? Math.sin(performance.now() / 70) * 0.12 : 0;
    this.savas.izYonu(this.yon);

    if (elleBos) {
      // 4.7: hedef varsa kamera hafifçe hedefe yönelir (oyuncu ile hedef birlikte görünsün).
      const pkY = this.patronKam();
      // Patron savaşında kamera patrona yönelir; yalnız 4 m içindeki düşman öne geçer (patron ekran dışında kalmasın).
      const hedefYon = this.savas.hedefYonu(this.govde.position, pkY ? 4 : Infinity) ??
        (pkY ? Math.atan2(pkY.konum.x - this.govde.position.x, pkY.konum.z - this.govde.position.z) : null);
      const fark = aciFark((hedefYon ?? this.yon) + Math.PI, this.kamYaw);
      const donusHizi = hedefYon !== null ? 1.0 : h > 0.2 ? 2.5 : 1.2;
      this.kamYaw += fark * Math.min(1, donusHizi * dt);
      this.kamPitch = yay(this.kamPitch, pkY ? pkY.ayar.egim + this.egimEk : (this.dovus ? EGIM.dovus : EGIM.kesif), this.egimHiz, ayar.kamGecis / 2.5, dt);
    }

    this.tepkiler(dt);
    this.modelGuncelle(dt);
    this.kameraGuncelle(dt);
  }

  /** 8.3: Meshy modelinin hareketi oyun durumundan seçilir. */
  private modelGuncelle(dt: number): void {
    const darbe = this.savunma.darbeSayisi !== this.sonDarbe;
    this.sonDarbe = this.savunma.darbeSayisi;
    const kaciyor = this.kacinSure > 0;
    this.model.guncelle(this.savas.donma > 0 ? 0 : dt, {
      hiz: this.hiz.length(),
      olu: this.olumSure > 0 || this.savunma.can <= 0,
      sersem: this.savunma.sersemSure > 0,
      darbe,
      yuvarlanma: kaciyor && this.yuvarlaniyor ? 1 - Math.max(0, this.kacinSure) / this.kacinToplam : null,
      sarj: this.savas.sarjda,
      saldiri: this.savas.saldiriDurumu,
      gizlenme: this.gizlenme,
      savustur: this.halkaSure > 0 ? 1 - this.halkaSure / 0.3 : null,
      koruyor: this.koruyor,
    });
  }

  private hizGuncelle(dt: number, m: number, yon: THREE.Vector3 | null): void {
    const hedefHiz = !yon ? 0 : m < ayar.kosmaEsik ? ayar.yurume * (m / ayar.kosmaEsik) : ayar.kosma;
    const hizlanma = ayar.kosma / Math.max(ayar.hizlanma, 0.001);
    const frenleme = ayar.kosma / Math.max(ayar.durma, 0.001);
    const simdi = this.hiz.length();

    // Koşarken yön değiştirince geniş döner (keskin geri dönüşte önce frenler).
    if (yon && simdi > ayar.yurume + 0.15 && hedefHiz > ayar.yurume) {
      const a = Math.atan2(this.hiz.x, this.hiz.z);
      const fark = aciFark(Math.atan2(yon.x, yon.z), a);
      if (Math.abs(fark) < (2 * Math.PI) / 3) {
        const enCok = ayar.donus * ayar.kosmaDonus * 0.5 * dt;
        const yeniA = a + THREE.MathUtils.clamp(fark, -enCok, enCok);
        const buyukluk = Math.min(hedefHiz, simdi + hizlanma * dt);
        this.hiz.set(Math.sin(yeniA) * buyukluk, 0, Math.cos(yeniA) * buyukluk);
        return;
      }
    }
    // Hedef hıza doğru sabit oranla yaklaş.
    const hedef = yon ? yon.clone().multiplyScalar(hedefHiz) : new THREE.Vector3();
    const oran = hedefHiz > 0.001 ? hizlanma : frenleme;
    const fark = hedef.sub(this.hiz);
    const uzun = fark.length();
    const adim = oran * dt;
    if (uzun <= adim) this.hiz.add(fark);
    else this.hiz.addScaledVector(fark, adim / uzun);
  }

  /** Kapsülü engellerin dışına iter (yukarıdan bakış, daire-daire ve daire-kutu). */
  private carpismaCoz(): void {
    const p = this.govde.position;
    for (let tur = 0; tur < 2; tur++) {
      for (const c of this.carpismalar) {
        if (c.tur === 'daire') {
          const dx = p.x - c.x;
          const dz = p.z - c.z;
          const d = Math.hypot(dx, dz);
          const en = c.r + GOVDE_YARICAP;
          if (d >= en) continue;
          if (d < 1e-6) { p.x = c.x + en; continue; }
          p.x = c.x + (dx / d) * en;
          p.z = c.z + (dz / d) * en;
        } else {
          const yx = THREE.MathUtils.clamp(p.x, c.x1, c.x2);
          const yz = THREE.MathUtils.clamp(p.z, c.z1, c.z2);
          const dx = p.x - yx;
          const dz = p.z - yz;
          const d = Math.hypot(dx, dz);
          if (d >= GOVDE_YARICAP) continue;
          if (d > 1e-6) {
            p.x = yx + (dx / d) * GOVDE_YARICAP;
            p.z = yz + (dz / d) * GOVDE_YARICAP;
          } else {
            // Kutunun içinde: en yakın kenardan çık.
            const secenek = [
              [c.x1 - GOVDE_YARICAP - p.x, 0], [c.x2 + GOVDE_YARICAP - p.x, 0],
              [0, c.z1 - GOVDE_YARICAP - p.z], [0, c.z2 + GOVDE_YARICAP - p.z],
            ].sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0];
            p.x += secenek[0];
            p.z += secenek[1];
          }
        }
      }
    }
  }

  private kameraGuncelle(dt: number): void {
    const pk = this.patronKam();
    // Kocacaş uzaktayken görüş açısı genişler (14 m+); yumuşak geçiş.
    const fovHedef = pk && pk.tur === 'kocacas' && pk.mesafe > 14 ? Math.max(ayar.fov, 62) : ayar.fov;
    if (this.fovHedef === 0) this.fovHedef = ayar.fov;
    this.fovHedef += (fovHedef - this.fovHedef) * Math.min(1, dt * 3);
    if (Math.abs(this.kamera.fov - this.fovHedef) > 0.01) {
      this.kamera.fov = this.fovHedef;
      this.kamera.updateProjectionMatrix();
    }
    const p = this.govde.position;
    const bas = new THREE.Vector3(p.x, p.y + BAS_YUKSEKLIK, p.z);
    // Patronda odak patrona doğru kayar (ikisi birlikte görünsün); baş sınırı için yukarı alınabilir.
    const kayHedef = new THREE.Vector3();
    if (pk) {
      kayHedef.set(pk.konum.x - p.x, 0, pk.konum.z - p.z).multiplyScalar((pk.mesafe < 4 ? 0.15 : pk.ayar.k) * this.kayCarp);
      if (kayHedef.length() > pk.ayar.ust) kayHedef.setLength(pk.ayar.ust);
    }
    this.odakKay.lerp(kayHedef, Math.min(1, dt / 0.25));
    bas.add(this.odakKay);
    bas.y += this.dikeyEk;
    if (this.ilkKare) {
      this.odak.copy(bas);
      this.uzak = this.gercekUzak = this.dovus ? ayar.kamDovus : ayar.kamUzak;
      this.ilkKare = false;
    }
    // Odak noktası karakteri yaylı izler.
    this.odak.x = yay(this.odak.x, bas.x, this.odakHiz[0], ayar.kamYumusak, dt);
    this.odak.y = yay(this.odak.y, bas.y, this.odakHiz[1], ayar.kamYumusak, dt);
    this.odak.z = yay(this.odak.z, bas.z, this.odakHiz[2], ayar.kamYumusak, dt);

    // Keşif ↔ dövüş geçişi (4.7: ani kesme yok).
    const gecis = ayar.kamGecis / 2.5;
    // 4.7 / #32: patronda kamera daha geri ve yüksek bakar (dev ekrana sığsın; kilit göğüste).
    const patron = !!pk;
    const hedefUzak = pk ? (pk.mesafe < 5 ? pk.ayar.yakinUzak : pk.ayar.uzak) + this.uzakEk : this.dovus ? ayar.kamDovus : this.gizlenme === 'comel' ? ayar.kamUzak * 0.75 : ayar.kamUzak; // yüz üstünde kamera yakınlaşmaz (yer görünsün)
    this.uzak = yay(this.uzak, hedefUzak, this.uzakHiz, gecis, dt); // 4.7: gizlenirken yakın
    this.omuz = yay(this.omuz, patron ? PATRON_OMUZ : this.dovus ? 0 : OMUZ, this.omuzHiz, gecis, dt);

    // Kameranın geriye doğru yönü ve ekranın sağı.
    const geri = new THREE.Vector3(
      Math.sin(this.kamYaw) * Math.cos(this.kamPitch),
      Math.sin(this.kamPitch),
      Math.cos(this.kamYaw) * Math.cos(this.kamPitch),
    );
    const sag = new THREE.Vector3(Math.cos(this.kamYaw), 0, -Math.sin(this.kamYaw));
    // Omuz kayması duvara girmesin.
    let omuz = this.omuz;
    if (omuz > 0.01) {
      const d = this.isinAt(this.odak, sag, omuz + KAM_PAY);
      if (d !== null) omuz = Math.max(0, d - KAM_PAY);
    }
    const kok = this.odak.clone().addScaledVector(sag, omuz);

    // Kalın ışın: merkez + 4 yan ışın; en yakın çarpma kazanır.
    const ust = new THREE.Vector3().crossVectors(geri, sag).normalize();
    let engel = this.uzak;
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cikis = kok.clone().addScaledVector(sag, a * ISIN_KAYMA).addScaledVector(ust, b * ISIN_KAYMA);
      const d = this.isinAt(cikis, geri, this.uzak + KAM_PAY);
      if (d !== null) engel = Math.min(engel, d - KAM_PAY);
    }
    engel = Math.max(KAM_EN_YAKIN, engel);
    this.carpti = engel < this.uzak - 0.05;
    // Yaklaşmak anında (duvarın içi görünmesin), uzaklaşmak yumuşak (titreme olmasın).
    if (engel < this.gercekUzak) { this.gercekUzak = engel; this.gercekHiz.v = 0; }
    else this.gercekUzak = yay(this.gercekUzak, engel, this.gercekHiz, 0.25, dt);

    // Kamera çok yaklaşınca karakter saydamlaşır, önü görünsün.
    const saydam = THREE.MathUtils.clamp((this.gercekUzak - KAM_EN_YAKIN) / 1, 0.3, 1);
    this.govde.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!mat) return;
      // Takılma düzeltmesi: transparent hep açık (kurulumda); yalnız opaklık değişir, gölgelendirici yeniden derlenmez.
      if (!mat.transparent) { mat.transparent = true; mat.needsUpdate = true; }
      mat.opacity = saydam;
    });

    const kp = kok.clone().addScaledVector(geri, this.gercekUzak);
    kp.y = Math.max(0.3, kp.y);
    this.kamera.position.copy(kp);
    this.kamera.lookAt(kok);
    this.basSiniri(pk, dt);
    this.savunma.yaziAltta(patron);
    this.savas.sarsintiUygula(this.kamera);
  }

  /** Dövüşteki patron (Malgun, Kocacaş, Albarstı): kamera ayarı, konumu ve oyuncuya uzaklığı. */
  private patronKam(): { tur: keyof typeof PATRON_KAM; ayar: (typeof PATRON_KAM)[keyof typeof PATRON_KAM]; konum: THREE.Vector3; mesafe: number } | null {
    const p = this.govde.position;
    const b = this.malgun.savasta(p) ? { tur: 'malgun' as const, k: this.malgun.konum }
      : this.kocacas.savasta(p) ? { tur: 'kocacas' as const, k: this.kocacas.konum }
      : this.albarsti.savasta(p) ? { tur: 'albarsti' as const, k: this.albarsti.konum } : null;
    if (!b) return null;
    return { tur: b.tur, ayar: PATRON_KAM[b.tur], konum: b.k, mesafe: Math.hypot(b.k.x - p.x, b.k.z - p.z) };
  }

  /** Patronun başı ekranın üst şeridine girerse önce odak yukarı (en çok 1,2 m), sonra kamera geri (en çok 1,5 m). */
  private basSiniri(pk: ReturnType<Oyuncu['patronKam']>, dt: number): void {
    let ust = 1; // başın ekran üstünden oranı (0 tepe, 1 alt)
    if (pk) {
      const v = new THREE.Vector3(pk.konum.x, pk.konum.y + pk.ayar.boy, pk.konum.z).project(this.kamera);
      if (v.z < 1) ust = (1 - v.y) / 2;
    }
    const tasti = pk !== null && ust < BAS_SINIR;
    const rahat = pk === null || ust > BAS_SINIR + 0.08;
    if (tasti) {
      if (this.dikeyEk < 1.2) this.dikeyEk = Math.min(1.2, this.dikeyEk + 0.3 * dt);
      else this.uzakEk = Math.min(1.5, this.uzakEk + 0.6 * dt);
    } else if (rahat) {
      if (this.uzakEk > 0) this.uzakEk = Math.max(0, this.uzakEk - 0.4 * dt);
      else this.dikeyEk = Math.max(0, this.dikeyEk - 0.3 * dt);
    }
    // Oyuncunun ayağı ekranın alt %20'sine (ipucu yazısı şeridi) inmesin.
    let alt = 0.5;
    if (pk) {
      const a = this.govde.position.clone().project(this.kamera);
      if (a.z < 1) alt = (1 - a.y) / 2;
    }
    // Patron kamera ile oyuncu arasına girip oyuncuyu kapatırsa kamera yukarı kalkar (en çok 0,4 rad).
    let kapali = false;
    if (pk) {
      const c = this.kamera.position, o = this.govde.position;
      const dx = c.x - o.x, dz = c.z - o.z, l2 = dx * dx + dz * dz;
      const bx = pk.konum.x - o.x, bz = pk.konum.z - o.z;
      const t = l2 > 0 ? (bx * dx + bz * dz) / l2 : 0;
      if (t > 0 && t < 1) {
        const yan = Math.hypot(bx - dx * t, bz - dz * t);
        const isinY = o.y + 1.2 + (c.y - o.y - 1.2) * t; // göğüsten kameraya ışının o noktadaki yüksekliği
        kapali = yan < pk.ayar.boy * 0.3 && pk.konum.y + pk.ayar.boy > isinY;
      }
    }
    this.egimEk = kapali ? Math.min(0.4, this.egimEk + 0.8 * dt) : Math.max(0, this.egimEk - 0.3 * dt);
    if (pk && alt > 0.8) this.kayCarp = Math.max(0.2, this.kayCarp - 1.2 * dt);
    else if (!pk || alt < 0.74) this.kayCarp = Math.min(1, this.kayCarp + 0.6 * dt);
  }

  private isinAt(cikis: THREE.Vector3, yon: THREE.Vector3, uzun: number): number | null {
    this.isin.set(cikis, yon);
    this.isin.far = uzun;
    const vur = this.isin.intersectObjects(this.engeller, false)[0];
    return vur ? vur.distance : null;
  }

  private tepkiler(dt: number): void {
    if (this.halkaSure > 0) {
      this.halkaSure -= dt;
      const t = 1 - this.halkaSure / 0.3;
      this.halka.position.set(this.govde.position.x, 0.05, this.govde.position.z);
      this.halka.scale.setScalar(1 + t * 1.5);
      (this.halka.material as THREE.MeshBasicMaterial).opacity = 1 - t;
      (this.halka.material as THREE.MeshBasicMaterial).color.set(0xffffff);
    } else if (this.savunma.sersemSure > 0) {
      // Korunma kırıldı: kızıl, titreyen halka; gövde sallanır (Karar #52).
      this.halka.visible = true;
      this.halka.position.set(this.govde.position.x, 0.05, this.govde.position.z);
      this.halka.scale.setScalar(1.1 + 0.08 * Math.sin(performance.now() / 40));
      (this.halka.material as THREE.MeshBasicMaterial).opacity = 0.8;
      (this.halka.material as THREE.MeshBasicMaterial).color.set(0xff5a2a);
    } else if (this.koruyor) {
      // Aybaltayla korunma (basılı tut): sabit beyaz halka.
      this.halka.visible = true;
      this.halka.position.set(this.govde.position.x, 0.05, this.govde.position.z);
      this.halka.scale.setScalar(1.1);
      (this.halka.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.35 * this.savunma.korunmaYuk;
      // Karar #52: halka doldukça kızarır (beyaz → turuncu-kızıl).
      (this.halka.material as THREE.MeshBasicMaterial).color.setRGB(1, 1 - 0.75 * this.savunma.korunmaYuk, 1 - 0.9 * this.savunma.korunmaYuk);
    } else this.halka.visible = false;
    if (this.pariltiSure > 0) {
      this.pariltiSure -= dt;
      this.parilti.position.set(this.govde.position.x, 1.5, this.govde.position.z);
      this.parilti.intensity = 40 * (this.pariltiSure / 0.5);
    } else this.parilti.intensity = 0;
  }

  private tusTepkisi(tus: Tus, gidis: THREE.Vector3 | null, an: number): void {
    if (tus === 'vurus') return;
    if (tus === 'kacin') {
      this.savas.iptal();
      const k = this.savunma.kacinBasti(an);
      // Yuvarlanma, sürmekte olan adımın yönünü korur; yeni adım gidilen yöne, dururken geriye.
      if (k.tur === 'adim' || this.kacinSure <= 0) {
        if (gidis) this.kacinYon.copy(gidis);
        else this.kacinYon.set(-Math.sin(this.yon), 0, -Math.cos(this.yon));
      }
      this.yuvarlaniyor = k.tur === 'yuvarlanma';
      this.kacinSure = this.kacinToplam = k.sure;
      this.kacinHiz = k.mesafe / k.sure;
    } else if (tus === 'savustur') {
      this.savunma.savusturBasti(an);
      this.halkaSure = 0.3;
      this.halka.visible = true;
    } else this.pariltiSure = 0.5;
  }
}
