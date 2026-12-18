// 8.3: Manas'ın Meshy modeli ve hareketleri (docs/teknik/8.2-manas-model-plani.md).
// Model yüklenene kadar yer tutucu kapsül görünür. Hareket zamanını kod belirler:
// her saldırıda klibin "hazırlık → çarpma → toparlanma" bölümleri oyundaki süreye eşlenir,
// böylece eldeki darbe görseli ile hasar anı aynı karede olur.
import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const BOY = 1.85; // m (5.3: ~7,5 baş)
const BALTA_BOY = 0.95; // m, aybalta (8.3)
const TUTUS = 0.2; // sapın alttan bu oranında tutulur (uzman: %20-25)
/**
 * Yumruk (8.3, Kural E.7). Modelde parmak kemiği yok, el açık duruyor. Açılışta parmaklar
 * (RightHand kemik uzayında, eklem çizgisi Y>EKLEM) avuç yönüne (-X) YUMRUK_R yarıçaplı yayla bükülür;
 * sap bu yayın merkezinden, kemiğin Z ekseni boyunca geçer. Ölçüler bu modelin elinden (birim ~1 cm):
 * el boyu 0..20, parmaklar 13..20, başparmak -X'te ve +Z yanında. Yakın çekimle denetlendi.
 */
const EKLEM = 11.5, YUMRUK_R = 2.6, AVUC_YON = -1, PARMAK_X = 1.4, SAP_Z = -2.5, YUMRUK_MAX = 4.7;
/** Parmaklar birbirine yaklaşır (aralık %25 daralır, orta Z). */
const PARMAK_Z = -3.5, SIKIS = 0.25;
/** Avuç yanındaki köşeler yay merkezinin öbür yanına geçip ters dönmesin: en az bu yarıçapta kalır (sapın ~1,5 içinde, görünmez). */
const RR_EN_AZ = 0.5;
/** Başparmak (X < BAS_X) kökü (BAS_X, BAS_Y) çevresinde sapa doğru BAS_ACI rad döner. */
const BAS_X = -4, BAS_Y = 6, BAS_ACI = 1.0, BAS_UST = 13.2; // başparmak ucu Y ≤ 13
/** Bilek eğimi (rad): el kemiği X ekseninde ~20° döner (el, yumruk ve balta birlikte); vuruş anında baş sarkmasın. */
export const BILEK = -0.35;
/** Hafif 1 (Left_Slash) vuruşunda ek bilek eğimi (toplam ~31°, bilek sınırı içinde); sap göğse yaklaşmasın. */
export const BILEK_KESME = -0.2;
/** Hafif 2 (Double_Combo kalkışı) için ek bilek eğimi. */
export const BILEK_KESME2 = -0.2;
/** Hafif 2'de baltanın elde kayması (kemik birimi ~cm); eski klipte 11'di, yeni klipte gerek kalmadı (denetimde bakılır). */
export const KAYMA_KESME2 = 0;
/** Hafif 2-3'te sol kolun Idle duruşuna yumuşatılma oranı (0-1). */
const SOL_KOL = 0.6;
const X_EKSENI = new THREE.Vector3(1, 0, 0);

/** Klipte elin en hızlı olduğu an (çarpma) ve hareketin başladığı/bittiği anlar. */
interface Bolum { bas: number; vurus: number; son: number }

export interface ManasDurum {
  hiz: number; // m/sn (yatay)
  olu: boolean;
  sersem: boolean;
  darbe: boolean; // bu kare darbe aldı
  yuvarlanma: number | null; // 0–1 ilerleme
  sarj: boolean;
  saldiri: { tur: 'hafif' | 'agir'; adim: number; bitir: boolean; t: number; vurus: number; sure: number } | null;
  gizlenme: 'yok' | 'comel' | 'yuzustu';
  savustur: number | null; // 0–1, Savuştur'a basıldıktan sonra
  koruyor: boolean;
}

// Kural E.6: zincirin her adımı ayrı ve birbirine akan bir hareket (sağdan sola kesme → sol-aşağıdan sağ-yukarı
// kalkış → baş üstünden sol-aşağı çapraz iniş, en serti; kullanıcı önerisi); ağır vuruş ve sendeleyeni bitirme de kendine özgü.
type Ad = 'bekle' | 'yuru' | 'kos' | 'kesme' | 'kesme2' | 'donus' | 'balta' | 'bitir' | 'yuvarlan' | 'darbe' | 'olum'
  | 'comel' | 'comelYuru' | 'surun' | 'savustur';
const KLIP: Record<Ad, string> = {
  bekle: 'Idle', yuru: 'Walking', kos: 'Running', kesme: 'Left_Slash', kesme2: 'Double_Combo_Attack',
  donus: 'Triple_Combo_Attack', balta: 'Charged_Axe_Chop', bitir: 'Charged_Upward_Slash',
  yuvarlan: 'Roll_Dodge', darbe: 'Hit_Reaction', olum: 'dying_backwards',
  comel: 'CrouchLookAroundBow', comelYuru: 'Cautious_Crouch_Walk_Forward', surun: 'Crawl_Backward', savustur: 'Sword_Parry',
};
const DONGU: Ad[] = ['bekle', 'yuru', 'kos', 'comel', 'comelYuru'];
const VURUSLAR = ['kesme', 'kesme2', 'donus', 'balta', 'bitir', 'savustur'] as const;

export class ManasModel {
  hazir = false;
  private mixer: THREE.AnimationMixer | null = null;
  private eylem = new Map<Ad, THREE.AnimationAction>();
  private bolum = new Map<Ad, Bolum>();
  private dogalHiz = { yuru: 1.4, kos: 4, comelYuru: 1, surun: 0.5 }; // m/sn; yüklenince klipten ölçülür
  private darbeT = -1; // sn, darbe tepkisi sürüyor
  private olumT = 0;

  constructor(private grup: THREE.Group) {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/manas.glb`, (g) => this.kur(g), undefined, () => { /* yer tutucu kalır */ });
  }

  private kur(g: { scene: THREE.Group; animations: THREE.AnimationClip[] }): void {
    const m = g.scene;
    const kutu = new THREE.Box3().setFromObject(m);
    const olcek = BOY / Math.max(0.01, kutu.max.y - kutu.min.y);
    m.scale.setScalar(olcek);
    m.position.y = -kutu.min.y * olcek;
    m.traverse((o) => {
      const s = o as THREE.SkinnedMesh;
      if (s.isMesh) { s.castShadow = true; s.frustumCulled = false; }
    });
    // Yer tutucu parçalar gizlenir (grup, konum ve yön için kalır).
    for (const c of this.grup.children) c.visible = false;
    this.grup.add(m);
    this.mixer = new THREE.AnimationMixer(m);
    // Kök başlangıcı: bazı klipler (Double_Combo) kalçayı 1,7 m geride başlatır; hepsi Idle'ın kök x/z'sine oturtulur.
    const kokRef = g.animations.find((a) => a.name === KLIP.bekle)?.tracks.find((t) => t.name === 'Hips.position')?.values;
    for (const [ad, adi] of Object.entries(KLIP) as [Ad, string][]) {
      const k = g.animations.find((a) => a.name === adi);
      if (!k) continue;
      if (ad === 'yuru' || ad === 'kos' || ad === 'comelYuru' || ad === 'surun') this.dogalHiz[ad] = this.kokHizi(k) * olcek || this.dogalHiz[ad];
      this.kokSabitle(k, kokRef);
      const e = this.mixer.clipAction(k);
      e.play();
      e.weight = 0;
      if (!DONGU.includes(ad)) e.timeScale = 0; // zamanı biz veririz
      this.eylem.set(ad, e);
    }
    for (const ad of VURUSLAR) { const e = this.eylem.get(ad); if (e) this.bolum.set(ad, this.bolumBul(m, e)); }
    // Left_Slash'ın takip hareketi (~0,9 sn sonrası) kolu başın üstüne sarar, sap başa çok yaklaşır: dönüş 0,13 sn'de kesilir (denetim, 8.3).
    // Zincir (kullanıcı önerisi, dövüş koreografı ONAY): hafif 2 = Double_Combo'nun sol-aşağıdan sağ-yukarı kalkışı,
    // hafif 3 = Triple_Combo'nun baş üstünden sol-aşağı çapraz inişi. Klip kendi içinde birkaç vuruş: aralıklar elle (ölçüm, 8.2).
    // Hafif 2'nin çarpması elin önden geçtiği an (1,13 sn; en hızlı an 1,2 sn'de balta zaten baş üstünde: dövüş koreografı RET).
    // Başlangıç 1,04: gövde eğimi azalmış kare; derin çömelik 1→2 geçişte tökezleme gibi okunuyordu (görsel denetçi).
    if (this.eylem.has('kesme2')) this.bolum.set('kesme2', { bas: 1.04, vurus: 1.13, son: 1.34 });
    // Hafif 3'ün çarpması baltanın önde gövde hizasına indiği an (1,53; en hızlı an ~1,47'de balta baş hizasındaydı).
    if (this.eylem.has('donus')) this.bolum.set('donus', { bas: 1.28, vurus: 1.53, son: 1.72 });
    const ks = this.bolum.get('kesme');
    if (ks) ks.son = Math.min(ks.son, ks.vurus + 0.13);
    // Hafif 1'in çarpması elin en hızlı anı (0,75) değil, baltanın gövdenin önünden geçtiği an (0,80; görsel denetçi).
    if (ks) ks.vurus = Math.min(ks.son - 0.04, ks.vurus + 0.05);
    // Boş sol kol: Double/Triple_Combo kılıç-kalkan klipleri; sol kol Idle duruşuna doğru yumuşatılır (kalkan pozu vermesin).
    const be = this.eylem.get('bekle');
    if (be) {
      for (const x of this.eylem.values()) x.weight = 0;
      be.weight = 1;
      be.time = 0;
      this.mixer.update(0);
      for (const ad of ['LeftArm', 'LeftForeArm', 'LeftHand']) {
        const k = m.getObjectByName(ad);
        if (k) this.solKol.push([k, k.quaternion.clone()]);
      }
      be.weight = 0;
    }
    // Yuvarlanma ve darbe: klipten ölçüldü (8.2 notu): takla 0,2–1,8 sn; irkilme ilk 1 sn.
    const yv = this.eylem.get('yuvarlan'), db = this.eylem.get('darbe');
    if (yv) this.bolum.set('yuvarlan', { bas: 0.2, vurus: 1, son: Math.min(1.8, yv.getClip().duration) });
    if (db) this.bolum.set('darbe', { bas: 0, vurus: 0.3, son: Math.min(1, db.getClip().duration) });
    this.hazir = this.eylem.has('bekle');
    this.aybaltaYukle(m);
  }

  /** Aybalta (Meshy) sağ ele bağlanır; sap kemiğin ekseninde, tutuş sapın altında. */
  aybalta: THREE.Object3D | null = null;
  private bilekEk = 0;
  private kayma = 0;
  private solKol: [THREE.Object3D, THREE.Quaternion][] = [];
  private solYumusak = 0;
  private sagEl: THREE.Object3D | null = null;
  private aybaltaYukle(m: THREE.Object3D): void {
    const el = m.getObjectByName('RightHand');
    if (!el) return;
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/aybalta.glb`, (g) => {
      const b = g.scene;
      b.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      yumrukYap(m, el);
      const kap = aybaltaHazirla(b, el);
      el.add(kap);
      this.aybalta = kap;
      this.sagEl = el;
    });
  }

  /** Klipteki kalça ilerlemesi (kök hareketi) / süre. */
  private kokHizi(k: THREE.AnimationClip): number {
    const t = k.tracks.find((t) => t.name === 'Hips.position');
    if (!t) return 0;
    const v = t.values, n = v.length / 3;
    return Math.hypot(v[(n - 1) * 3] - v[0], v[(n - 1) * 3 + 2] - v[2]) / Math.max(0.01, k.duration);
  }

  /** Kök hareketi kaldırılır (yeri oyun kodu belirler); yalnız yükseklik kalır. */
  private kokSabitle(k: THREE.AnimationClip, ref?: ArrayLike<number>): void {
    const t = k.tracks.find((t) => t.name === 'Hips.position');
    if (!t) return;
    const v = t.values;
    const x = ref ? ref[0] : v[0], z = ref ? ref[2] : v[2];
    for (let i = 0; i < v.length; i += 3) { v[i] = x; v[i + 2] = z; }
  }

  /** Saldırı klibini örnekler: elin ilk kalkışı (hazırlık), en hızlı anı (çarpma) ve ilk savuruşun bitişi. */
  private bolumBul(m: THREE.Object3D, e: THREE.AnimationAction): Bolum {
    const k = e.getClip();
    const el = m.getObjectByName('RightHand');
    if (!el || !this.mixer) return { bas: 0, vurus: k.duration * 0.4, son: k.duration * 0.6 };
    for (const x of this.eylem.values()) x.weight = 0;
    e.weight = 1;
    const N = 80, poz: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      e.time = (k.duration * i) / N;
      this.mixer.update(0);
      m.updateMatrixWorld(true);
      poz.push(el.getWorldPosition(new THREE.Vector3()));
    }
    e.weight = 0;
    const hiz = poz.slice(1).map((p, i) => p.distanceTo(poz[i]));
    let en = 0;
    hiz.forEach((h, i) => { if (h > hiz[en]) en = i; });
    let bas = hiz.findIndex((h) => h > hiz[en] * 0.15);
    if (bas < 0 || bas > en) bas = en;
    let son = en;
    while (son < hiz.length - 1 && !(hiz[son] < hiz[en] * 0.25 && hiz[son + 1] >= hiz[son])) son++;
    const sn = (i: number) => (k.duration * i) / N;
    return { bas: sn(bas), vurus: sn(en + 1), son: sn(son + 1) };
  }

  private agirlik(etkin: Partial<Record<Ad, number>>, dt: number): void {
    for (const [ad, e] of this.eylem) {
      const hedef = etkin[ad] ?? 0;
      // Saldırı ve tepkiler hızlı girer (tampon 0,2 sn; geçiş daha uzun olmamalı).
      // Hafif 2 derin çömelikten başlar: girişi biraz yavaş (1→2 geçişi sıçramasın).
      const giris = ad === 'kesme2' ? 10 : 18;
      e.weight += (hedef - e.weight) * Math.min(1, dt * (hedef > e.weight ? giris : 12));
    }
  }

  /** Oyun zamanını (0..vurus..sure) klip zamanına eşler. */
  private esle(ad: Ad, t: number, vurus: number, sure: number): void {
    const b = this.bolum.get(ad), e = this.eylem.get(ad);
    if (!b || !e) return;
    const klipT = t < vurus
      ? b.bas + (b.vurus - b.bas) * (t / Math.max(1e-3, vurus))
      : b.vurus + (b.son - b.vurus) * Math.min(1, (t - vurus) / Math.max(1e-3, sure - vurus));
    e.time = klipT;
  }

  guncelle(dt: number, d: ManasDurum): void {
    if (!this.hazir || !this.mixer) return;
    if (d.darbe && !d.olu) this.darbeT = 0;
    const etkin: Partial<Record<Ad, number>> = {};

    if (d.olu) {
      this.olumT += dt;
      const b = this.eylem.get('olum')!;
      b.time = Math.min(b.getClip().duration - 0.01, this.olumT * 1.4);
      etkin.olum = 1;
      this.agirlik(etkin, dt * 2);
      this.mixer.update(0);
      if (this.sagEl) bilekBuk(this.sagEl, BILEK);
      return;
    }
    this.olumT = 0;

    // Hafif 1 ve 2 sırasında bilek biraz daha bükülür; yumuşak geçiş.
    const s0 = d.yuvarlanma === null ? d.saldiri : null;
    const hafif = !!s0 && !s0.bitir && s0.tur === 'hafif';
    const hedefEk = !hafif ? 0 : s0!.adim === 2 ? BILEK_KESME2 : s0!.adim === 3 ? 0 : BILEK_KESME;
    this.bilekEk += (hedefEk - this.bilekEk) * Math.min(1, dt * 12);
    this.kayma += ((hafif && s0!.adim === 2 ? KAYMA_KESME2 : 0) - this.kayma) * Math.min(1, dt * 12);
    if (this.aybalta) this.aybalta.position.z = SAP_Z + this.kayma;
    const solHedef = hafif && (s0!.adim === 2 || s0!.adim === 3) ? SOL_KOL : 0;
    this.solYumusak += (solHedef - this.solYumusak) * Math.min(1, dt * 12);

    if (d.yuvarlanma !== null) {
      const b = this.bolum.get('yuvarlan');
      const e = this.eylem.get('yuvarlan');
      if (b && e) e.time = b.bas + (b.son - b.bas) * d.yuvarlanma;
      etkin.yuvarlan = 1;
    } else if (d.saldiri) {
      const s = d.saldiri;
      const ad: Ad = s.bitir ? 'bitir' : s.tur === 'agir' ? 'balta' : s.adim === 2 ? 'kesme2' : s.adim === 3 ? 'donus' : 'kesme';
      this.esle(ad, d.saldiri.t, d.saldiri.vurus, d.saldiri.sure);
      etkin[ad] = 1;
    } else if (d.sarj) {
      // Ağır vuruş hazırlığı: balta kalkık bekler.
      const b = this.bolum.get('balta'), e = this.eylem.get('balta');
      if (b && e) e.time = b.bas + (b.vurus - b.bas) * 0.8;
      etkin.balta = 1;
    } else if (d.savustur !== null || d.koruyor) {
      // Savuştur: aybalta hızla kalkar (pencere 0,25 sn); basılı tutunca korunma duruşunda kalır.
      const b = this.bolum.get('savustur'), e = this.eylem.get('savustur');
      const p = d.savustur !== null ? Math.min(1, d.savustur * 1.6) : 1;
      if (b && e) e.time = b.bas + (b.vurus - b.bas) * p;
      etkin.savustur = 1;
    } else if (this.darbeT >= 0 || d.sersem) {
      const b = this.bolum.get('darbe'), e = this.eylem.get('darbe');
      if (this.darbeT >= 0) this.darbeT += dt;
      const p = d.sersem ? 0.5 + 0.15 * Math.sin(oyunSaati() / 120) : Math.min(1, this.darbeT / 0.45);
      if (b && e) e.time = b.bas + (b.son - b.bas) * p;
      if (this.darbeT > 0.45) this.darbeT = -1;
      etkin.darbe = 1;
    } else {
      // Yürüme–koşu karışımı: klip hızı gerçek hıza uyar (ayak kaymasın).
      const yur = this.eylem.get('yuru'), kos = this.eylem.get('kos');
      const sur = this.eylem.get('surun');
      if (d.gizlenme === 'yuzustu' && sur) {
        // Yüz üstü: geri sürünme klibi tersine oynatılınca ileri sürünür; dururken yerde bekler.
        etkin.surun = 1;
        sur.timeScale = 0;
        const adim = d.hiz < 0.1 ? 0 : -THREE.MathUtils.clamp(d.hiz / this.dogalHiz.surun, 0.4, 2) * dt;
        const sure = sur.getClip().duration;
        sur.time = (((sur.time + adim) % sure) + sure) % sure;
      } else if (d.gizlenme === 'comel') {
        if (d.hiz < 0.2) etkin.comel = 1;
        else {
          etkin.comelYuru = 1;
          const cy = this.eylem.get('comelYuru');
          if (cy) cy.timeScale = THREE.MathUtils.clamp(d.hiz / this.dogalHiz.comelYuru, 0.5, 2);
        }
      } else if (d.hiz < 0.2) etkin.bekle = 1;
      else {
        const k = THREE.MathUtils.clamp((d.hiz - this.dogalHiz.yuru) / Math.max(0.1, this.dogalHiz.kos - this.dogalHiz.yuru), 0, 1);
        etkin.yuru = 1 - k;
        etkin.kos = k;
        if (yur) yur.timeScale = THREE.MathUtils.clamp(d.hiz / this.dogalHiz.yuru, 0.5, 2);
        if (kos) kos.timeScale = THREE.MathUtils.clamp(d.hiz / this.dogalHiz.kos, 0.6, 1.6);
        if (yur && kos && k > 0 && k < 1) kos.time = (yur.time / yur.getClip().duration) * kos.getClip().duration; // adımlar eş
      }
    }
    this.agirlik(etkin, dt);
    this.mixer.update(dt);
    if (this.solYumusak > 0.01) for (const [k, q] of this.solKol) k.quaternion.slerp(q, this.solYumusak);
    if (this.sagEl) bilekBuk(this.sagEl, BILEK + this.bilekEk);
  }
}

/** Aybaltayı kemiğe göre yerleştirir: sap yumruğun içinden, ağız eklemlerin yönünde. Kemiğe eklemez. */
export function aybaltaHazirla(b: THREE.Object3D, el: THREE.Object3D): THREE.Group {
  // Dosyada sap +Y boyunca, ağız tepede ve -X yönünde. Sap ekseni kutu ortası değil, sapın (alt %45) köşe ortası.
  const kutu = new THREE.Box3().setFromObject(b);
  const boy = kutu.max.y - kutu.min.y;
  const sv = new THREE.Vector3();
  let sx = 0, sz = 0, sn = 0;
  b.updateMatrixWorld(true);
  b.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    const pa = (o as THREE.Mesh).geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      sv.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld);
      if (sv.y < kutu.min.y + boy * 0.45) { sx += sv.x; sz += sv.z; sn++; }
    }
  });
  if (sn === 0) { sn = 1; sx = (kutu.min.x + kutu.max.x) / 2; sz = (kutu.min.z + kutu.max.z) / 2; }
  const kap = new THREE.Group();
  kap.add(b);
  b.position.set(-sx / sn, -kutu.min.y - boy * TUTUS, -sz / sn);
  const dunyaOlcek = new THREE.Vector3();
  el.getWorldScale(dunyaOlcek);
  kap.scale.setScalar(BALTA_BOY / boy / Math.max(1e-6, dunyaOlcek.x));
  kap.position.set(PARMAK_X + AVUC_YON * YUMRUK_R, EKLEM, SAP_Z);
  // Balta +Y (sap, başa doğru) → kemik +Z (başparmak yanı); balta -X (ağız) → kemik +Y (eklemlerin baktığı yön).
  kap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
  return kap;
}

/** Bileği kemiğin X ekseni çevresinde büker (mixer.update sonrası her karede); el, yumruk ve balta birlikte döner. */
const bilekQ = new THREE.Quaternion();
export function bilekBuk(el: THREE.Object3D, aci: number): void {
  el.quaternion.multiply(bilekQ.setFromAxisAngle(X_EKSENI, aci));
}

/** Sağ elin parmaklarını sapı saracak biçimde büker (kemik uzayında, bir kez, açılışta). */
/** ay: başka bir modelin eli için eklem çizgisi ve başparmak sınırları (8.4 Almambet: başparmak 2 birim uzun). */
export function yumrukYap(m: THREE.Object3D, el: THREE.Object3D, ay: { eklem?: number; basUst?: number; basY?: number; parmakZ?: number; ayna?: boolean; olcek?: number } = {}): void {
  // ayna: sol el (kemik uzayı x'te aynalı; başparmak +x tarafında).
  const A = ay.ayna ? -1 : 1;
  const EKLEM_ = ay.eklem ?? EKLEM, BAS_UST_ = ay.basUst ?? BAS_UST, BAS_Y_ = ay.basY ?? BAS_Y, PARMAK_Z_ = ay.parmakZ ?? PARMAK_Z;
  m.traverse((o) => {
    const sm = o as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    const bi = sm.skeleton.bones.indexOf(el as THREE.Bone);
    if (bi < 0) return;
    // olcek: kemik uzayı başka birimdeyse (Malgun: ~1/30) sabitler bu ölçekle okunur.
    const M = new THREE.Matrix4().makeScale(1 / (ay.olcek ?? 1), 1 / (ay.olcek ?? 1), 1 / (ay.olcek ?? 1)).multiply(sm.skeleton.boneInverses[bi].clone().multiply(sm.bindMatrix));
    const Mi = M.clone().invert();
    const N = new THREE.Matrix3().getNormalMatrix(M), Ni = new THREE.Matrix3().getNormalMatrix(Mi);
    const g = sm.geometry, pos = g.attributes.position, nor = g.attributes.normal;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    const R = YUMRUK_R, S = AVUC_YON;
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi) w = sw.getComponent(i, k);
      if (w < 0.5) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(M);
      v.x *= A;
      if (v.x < BAS_X && v.y < BAS_UST_) {
        // Başparmak: kökten uzaklaştıkça (ve bilekten yukarıda) artan dönüş; sınırda yırtılma olmasın diye yumuşak.
        const a = -BAS_ACI * Math.min(1, (BAS_X - v.x) / 1.5) * Math.min(1, Math.max(0, (v.y - 3) / 2));
        const c = Math.cos(a), s = Math.sin(a), dx = v.x - BAS_X, dy = v.y - BAS_Y_;
        v.x = BAS_X + dx * c - dy * s;
        v.y = BAS_Y_ + dx * s + dy * c;
        v.x *= A;
        v.applyMatrix4(Mi);
        pos.setXYZ(i, v.x, v.y, v.z);
        if (nor) {
          n.fromBufferAttribute(nor, i).applyMatrix3(N);
          n.x *= A;
          const ax = n.x * c - n.y * s, ay = n.x * s + n.y * c;
          n.x = ax; n.y = ay;
          n.x *= A;
          n.applyMatrix3(Ni).normalize();
          nor.setXYZ(i, n.x, n.y, n.z);
        }
        continue;
      }
      if (v.y <= EKLEM_) continue;
      v.z = PARMAK_Z_ + (v.z - PARMAK_Z_) * (1 - SIKIS * Math.min(1, (v.y - EKLEM_) / 4));
      const u = v.y - EKLEM_, f = Math.min(u / R, YUMRUK_MAX), rr = Math.max(RR_EN_AZ, R - S * (v.x - PARMAK_X)), ek = Math.max(0, u - YUMRUK_MAX * R);
      v.y = EKLEM_ + rr * Math.sin(f) + ek * Math.cos(f);
      v.x = PARMAK_X + S * (R - rr * Math.cos(f) + ek * Math.sin(f));
      v.x *= A;
        v.applyMatrix4(Mi);
      pos.setXYZ(i, v.x, v.y, v.z);
      if (nor) {
        n.fromBufferAttribute(nor, i).applyMatrix3(N);
          n.x *= A;
        const ny = n.y, nx = S * n.x;
        n.y = ny * Math.cos(f) + nx * Math.sin(f);
        n.x = S * (-ny * Math.sin(f) + nx * Math.cos(f));
        n.x *= A;
          n.applyMatrix3(Ni).normalize();
        nor.setXYZ(i, n.x, n.y, n.z);
      }
    }
    pos.needsUpdate = true;
    if (nor) nor.needsUpdate = true;
  });
}
