// 8.4: tüfekçi (karar #72 gövdesi): yağmacı gövdesi, kızıl toprak kahvesi giysi, kodla yapılmış fitilli uzun tüfek (#70).
// Hareketleri kendine ait (Kural E.6). Döngü: nişan (kızıl fitil) → ateş (geri tepme) → dikine doldurma (harbi) → yeniden.
// Tüfek eldeki kemiğe değil gövde kabına bağlıdır; her kare iki elin konumundan yönlendirilir (kavrama iki elde de tutar).
import * as THREE from 'three';
import { ortakYukle, Karistirici, eleTak, ikiKemikIK, type Kaynak } from './bozkirModel';

const KLIP = {
  bos: 'Lower_Weapon_Look_Raise', ileri: 'Walk_Forward_While_Shooting', doldur: 'Standing_Reload',
  sendele: 'Gunshot_Reaction', olum: 'Armature|Shot_and_Slow_Fall_Backward|baselayer',
  yuru: 'Confident_Strut', // Kart 13: tüfekçiye özel yürüyüş (yer değiştirirken; tüfek iki elde taşınır, IK)
  dipcik: 'Armature|Push_Forward_and_Stop|baselayer', // Kart 14 (#101): iki elle ileri itiş; dipçik vuruşu (E.6: başka karakterde yok)
};
/** Kart 14: Push_Forward_and_Stop içinde uyarı (yaklaşma, eller göğüste), vuruş anı ve toparlanma (sn; meshy-uzmani kemik ölçümü). */
const DIPCIK_KLIP = { bas: 0.9, hazir: 1.8, vurus: 1.85, bit: 1.9, son: 2.6 }; // rig-animasyon: vuruş anı hasar anına (savur başı) ~2 kare
/** Dipçik duruşu (görsel denetçi, FM 23-25 "smash"): kabza sağ yumrukta; kurarken namlu ~27° yukarı-geri, kabza omuz
 *  hizasında gövdeye yakın; vuruşta namlu geride yataya yakın (~7°), dipçik çene hizasında öne itilir. Namlu sol omuz
 *  tarafına (sag −0,1). kabza: yerden yükseklik (m), kalçadan öne ve sağa (m). Gövde öne eğimi klipte ~40°: Spine düzeltilir. */
const DIPCIK_DURUS = {
  hazir: { yuk: 0.45, geri: 0.9, kabza: { yuk: 1.25, on: 0.05, sag: 0.12 } },
  vurus: { yuk: 0.12, geri: 1.0, kabza: { yuk: 1.5, on: 0.42, sag: 0.05 } },
  sag: -0.1, solAvuc: 0.42, egim: 0.62, // rad: Spine geri düzeltmesi (öne eğim ≤15°)
};
const DONGU = ['bos', 'ileri', 'geri', 'sendele', 'yuru', 'yuruGeri'];
/** Lower_Weapon_Look_Raise içinde tüfeği kaldırış (sn). */
const KALDIR = [4.42, 5.15];
/** Ayakta nişan: yürüyerek ateş klibinin ayakları yakın bir karesi (sn). */
const NISAN_KARE = 1.86;
/** Klipte tüfek kollarının baktığı yön (derece; sağ elden sol ele). Gövde ters yöne döndürülür ki namlu öne baksın. */
const NISAN_ACI: Record<string, number> = { bos: 34, ileri: 24, geri: 24, nisan: 24, doldur: 27, yuru: 0, yuruGeri: 0 };
/** Kart 13: yeni yürüyüşün ayak izinden ölçülen doğal hızı (m/sn, DENEME_KALIBRE=1) ve oynatma sınırı (rig-animasyon).
 * Geri çekilirken aynı klip ters oynar. (Eski yürüyerek ateş klibi 0,33 m/sn idi, 1,4 m/sn'ye yetişmiyordu: Kart 12.) */
const DOGAL_YURU = 1.04;
const YURU_SINIR = [0.6, 1.6] as const;
/** Kart 13: yürürken tüfek göğüs önünde çapraz taşınır (namlu sol omuz önünde yukarı); kabza sağ kalçanın önünde (m). */
const TASI = { sag: 0.1, on: 0.22, yuk: 0.05, yon: { yuk: 1, sol: 0.55, on: 0.45 }, solAvuc: 0.45 };
const GERI_TEPME = 0.18; // sn
/** Spine'ın yerel X ekseninde geriye doğru dönüş işareti (ölçümle). */
const EGIM_YON = -1;

const AGAC = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 });
const DEMIR = new THREE.MeshStandardMaterial({ color: 0x3c3f44, metalness: 0.75, roughness: 0.45 });
const PIRINC = new THREE.MeshStandardMaterial({ color: 0x8a6a32, metalness: 0.6, roughness: 0.5 });
const FITIL_IP = new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 1 });
const HARBI_MAT = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.7 });

/** Arpacık: dipçik geride (−Z), namlu +Z; kabza (tetik eli) başlangıçta. */
export const NAMLU_BOY = 1.08, DIPCIK_BOY = 0.42;
export interface Tufek { g: THREE.Group; namluAgzi: THREE.Object3D; fitil: THREE.Object3D }
export function tufekYap(): Tufek {
  const g = new THREE.Group();
  const ekle = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    m.castShadow = true;
    g.add(m);
    return m;
  };
  // Namlu: uzun, ince, ağızda hafif genişleme.
  const namlu = new THREE.CylinderGeometry(0.018, 0.022, NAMLU_BOY, 8);
  namlu.rotateX(Math.PI / 2);
  ekle(namlu, DEMIR, 0, 0.035, NAMLU_BOY / 2 - 0.02);
  const agiz = new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8);
  agiz.rotateX(Math.PI / 2);
  ekle(agiz, DEMIR, 0, 0.035, NAMLU_BOY - 0.04);
  // Namlu bilezikleri (pirinç).
  for (const z of [0.25, 0.55, 0.85]) {
    const b = new THREE.CylinderGeometry(0.027, 0.027, 0.02, 8);
    b.rotateX(Math.PI / 2);
    ekle(b, PIRINC, 0, 0.03, z);
  }
  // Ön kundak: namlunun altında, ucuna kadar değil.
  ekle(new THREE.BoxGeometry(0.04, 0.04, 0.8), AGAC, 0, 0.008, 0.36);
  // Dipçik: kabzada ince (6 cm), uca doğru aşağı genişler (10 cm); tek parça, hafif aşağı eğik (toradar/jezail melezi, uyarlama).
  const dg = new THREE.BoxGeometry(0.04, 1, DIPCIK_BOY, 1, 1, 4);
  const pz = dg.attributes.position;
  for (let i = 0; i < pz.count; i++) {
    const u = 0.5 - pz.getZ(i) / DIPCIK_BOY; // 0: kabza, 1: dipçik ucu
    const h = 0.06 + 0.04 * u;
    pz.setY(i, pz.getY(i) > 0 ? 0.02 : 0.02 - h);
  }
  dg.computeVertexNormals();
  const dip = ekle(dg, AGAC, 0, 0, -DIPCIK_BOY / 2 + 0.03, -0.12);
  dip.name = 'dipcik';
  // Fitil kolu (serpantin, MET toradar örneği): kabzanın önünde, namlu dibinde, sağ yanda; S biçimli iki parça, ucunda yanan fitil.
  const kolAlt = ekle(new THREE.BoxGeometry(0.012, 0.012, 0.09), DEMIR, 0.03, 0.02, 0.1, 0.35);
  kolAlt.name = 'fitilKolu';
  ekle(new THREE.BoxGeometry(0.012, 0.05, 0.012), DEMIR, 0.03, 0.05, 0.14, -0.4);
  const fitil = new THREE.Object3D();
  fitil.position.set(0.03, 0.07, 0.15);
  g.add(fitil);
  // Fitil ipi: kundağa sarılı.
  const ip = new THREE.TorusGeometry(0.03, 0.006, 4, 10);
  ip.rotateY(Math.PI / 2);
  ekle(ip, FITIL_IP, 0, 0.01, -0.12);
  const namluAgzi = new THREE.Object3D();
  namluAgzi.position.set(0, 0.035, NAMLU_BOY);
  g.add(namluAgzi);
  return { g, namluAgzi, fitil };
}

/** Harbi: ince çubuk, +Y boyunca, kökü 0'da. */
function harbiYap(): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.005, 0.005, 1, 5);
  geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, HARBI_MAT);
  m.castShadow = true;
  return m;
}

let kaynak: Promise<Kaynak> | null = null;
function yukle(): Promise<Kaynak> {
  kaynak ??= ortakYukle('tufekci.glb', 1.75, KLIP, { sag: true, sol: true }).then((k) => {
    // Geri yürüyüş ve ayakta nişan aynı klibin kopyaları (ayrı eylem olsunlar).
    const ileri = k.klipler.get('ileri');
    if (ileri && !k.klipler.has('geri')) { k.klipler.set('geri', ileri.clone()); k.klipler.set('nisan', ileri.clone()); }
    const yuru = k.klipler.get('yuru');
    if (yuru && !k.klipler.has('yuruGeri')) k.klipler.set('yuruGeri', yuru.clone());
    return k;
  });
  return kaynak;
}

export type TufekciDurum = 'bos' | 'farkEtti' | 'konum' | 'ger' | 'nisan' | 'doldur' | 'uyari' | 'savur' | 'toparlan' | 'sarsildi' | 'sendele' | 'olu';

export class TufekciModel {
  hazir = false;
  /** Fitilin yandığı nokta ve namlu ağzı (parıltı, ışık, duman için). */
  readonly fitilYeri = new THREE.Object3D();
  readonly namluYeri = new THREE.Object3D();
  private k: Karistirici | null = null;
  private yuruyor = false;
  private kap: THREE.Group;
  private tufek: Tufek | null = null;
  private harbi: THREE.Mesh | null = null;
  private yon = new THREE.Vector3(0, 0, 1); // tüfeğin yumuşatılmış yönü (kap uzayı)
  private dusmeY = 9; // ölümde tüfeğin düşen yüksekliği
  private solKavrama = new THREE.Object3D(); // sol yumruğun içi (harbiyi tutan nokta)
  private solKol: THREE.Object3D[] = []; // LeftArm, LeftForeArm, LeftHand
  private sagKavrama = new THREE.Object3D(); // sağ yumruğun içi (kabza)
  private sagKol: THREE.Object3D[] = [];
  private wSol = 0; // sol el IK ağırlığı (nişanda ön kundağı alttan tutar, doldururken harbi)
  private wSag = 0; // sağ el IK ağırlığı (doldururken namluyu tutar)

  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    this.kap = kap;
    yukle().then((k) => {
      this.k = new Karistirici(k, kap, yerTutucu, DONGU);
      this.tufek = tufekYap();
      this.tufek.fitil.add(this.fitilYeri);
      this.tufek.namluAgzi.add(this.namluYeri);
      kap.add(this.tufek.g);
      this.harbi = harbiYap();
      this.harbi.visible = false;
      kap.add(this.harbi);
      eleTak(this.k.m, 'LeftHand', this.solKavrama, true);
      eleTak(this.k.m, 'RightHand', this.sagKavrama);
      this.sagKol = ['RightArm', 'RightForeArm', 'RightHand'].map((n) => this.k!.m.getObjectByName(n)).filter((b): b is THREE.Object3D => !!b);
      this.solKol = ['LeftArm', 'LeftForeArm', 'LeftHand'].map((n) => this.k!.m.getObjectByName(n)).filter((b): b is THREE.Object3D => !!b);
      this.hazir = true;
    }).catch(() => { /* yer tutucu kalır */ });
  }

  /** hiz: yerdeki hız (m/sn), geri: bakışın tersine yürüyor. nisanSure: nişan süresi, doldurSure: doldurma süresi. */
  guncelle(dt: number, durum: TufekciDurum, t: number, o: { nisanSure: number; doldurSure: number; sarsilSure: number; hiz: number; geri: boolean; parlama: number; uyariSure: number; savurSure: number; toparlanSure: number }): void {
    const k = this.k;
    if (!k) return;
    let hedef = 'bos';
    let tek: { ad: string; zaman: number; ani?: boolean } | null = null;
    this.yuruyor = this.yuruyor ? o.hiz >= 0.25 : o.hiz > 0.35; // Kart 12: histerezis (rig-animasyon)
    const yuruyor = this.yuruyor;
    switch (durum) {
      case 'bos': hedef = 'bos'; break;
      case 'farkEtti': tek = { ad: 'bos', zaman: KALDIR[0] + (KALDIR[1] - KALDIR[0]) * Math.min(1, t / 0.6) }; break;
      case 'konum': case 'ger':
        if (yuruyor) hedef = o.geri ? 'yuruGeri' : 'yuru'; // Kart 13: kendi yürüyüşü (ayak hızı yere uyar)
        else tek = { ad: 'nisan', zaman: NISAN_KARE };
        break;
      // Kart 13: nişana girerken fren bitene dek yürüyüş sürer (ayak kaymasın); duruşta nişan karesi.
      case 'nisan': if (yuruyor) hedef = o.geri ? 'yuruGeri' : 'yuru'; else tek = { ad: 'nisan', zaman: NISAN_KARE }; break;
      case 'doldur': {
        // Önce kısa geri tepme (nişan duruşunda), sonra doldurma klibi süreye yayılır.
        if (t < GERI_TEPME) tek = { ad: 'nisan', zaman: NISAN_KARE };
        else tek = { ad: 'doldur', zaman: (t - GERI_TEPME) / Math.max(0.1, o.doldurSure - GERI_TEPME) * k.sure('doldur') };
        break;
      }
      // Kart 14: dipçik. Uyarıda klip yaklaşma kısmında (eller göğüste), vuruşta asıl itiş, sonra toparlanma.
      case 'uyari': tek = { ad: 'dipcik', zaman: DIPCIK_KLIP.bas + (DIPCIK_KLIP.hazir - DIPCIK_KLIP.bas) * Math.min(1, t / o.uyariSure) }; break;
      case 'savur': tek = { ad: 'dipcik', zaman: DIPCIK_KLIP.hazir + (DIPCIK_KLIP.bit - DIPCIK_KLIP.hazir) * Math.min(1, t / o.savurSure) }; break;
      case 'toparlan': tek = { ad: 'dipcik', zaman: DIPCIK_KLIP.bit + (DIPCIK_KLIP.son - DIPCIK_KLIP.bit) * Math.min(1, t / o.toparlanSure) }; break;
      case 'sarsildi': tek = { ad: 'sendele', zaman: Math.min(1, t / o.sarsilSure) * 0.43 }; break;
      case 'sendele': hedef = 'sendele'; break;
      // Vurulup geri sendeler, sırtüstü düşer (Kural E.6: Manas'ın ölümünden ayrı klip); 1,6 kat hızlı, ilk sarsılış atlanır.
      case 'olu': tek = { ad: 'olum', zaman: 0.6 + t * 1.6, ani: true }; break;
    }
    const yh = THREE.MathUtils.clamp(o.hiz / DOGAL_YURU, YURU_SINIR[0], YURU_SINIR[1]);
    k.hizAyarla('yuru', yh);
    k.hizAyarla('yuruGeri', -yh);
    k.guncelle(dt, hedef, tek, o.parlama);
    k.m.rotation.y = -THREE.MathUtils.degToRad(k.ortalama(NISAN_ACI));
    const tepme = durum === 'doldur' && t < GERI_TEPME ? Math.sin((t / GERI_TEPME) * Math.PI) : 0;
    const dolduruyor = durum === 'doldur' && t >= GERI_TEPME;
    // Dipçik duruşu ağırlığı: uyarıda 0 → 1 (geri çekme), vuruşta öne, toparlanmada sönümlenir.
    const dip = durum === 'uyari' ? Math.min(1, t / o.uyariSure) : durum === 'savur' ? 1 : durum === 'toparlan' ? 1 - Math.min(1, t / o.toparlanSure) : 0;
    const dipVurus = durum === 'savur' ? Math.min(1, t / o.savurSure) : durum === 'toparlan' ? 1 : 0;
    // Gövde eğimi düzeltmesi (klipteki ~40° öne eğilme; görsel denetçi ≤15°): toparlanırken söner.
    if (dip > 0) {
      const w = EGIM_YON * Math.min(1, dip * 2.5);
      k.m.getObjectByName('Spine')?.rotateX(w * DIPCIK_DURUS.egim);
      k.m.getObjectByName('Spine01')?.rotateX(w * DIPCIK_DURUS.egim * 0.6);
    }
    this.tufegiYerlestir(dt, durum, dolduruyor, tepme, dolduruyor ? (t - GERI_TEPME) / Math.max(0.1, o.doldurSure - GERI_TEPME) : 0, k.ortalama({ yuru: 1, yuruGeri: 1 }), dip, dipVurus);
  }

  /** Tüfek sağ yumrukta (kabza); nişanda namlu yatay, sol avuç ön kundağı alttan tutar (IK).
   *  Doldururken tüfek gövdenin sağında dikine, dipçik yerde; sol el namluyu tutar, sağ el harbiyi iter (IK). */
  private tufegiYerlestir(dt: number, durum: TufekciDurum, dolduruyor: boolean, tepme: number, doldurOran: number, tasi: number, dip = 0, dipVurus = 0): void {
    const tf = this.tufek, k = this.k;
    if (!tf || !k || this.sagKol.length < 3 || this.solKol.length < 3) return;
    k.m.updateMatrixWorld(true);
    const yerel = (o: THREE.Object3D) => this.kap.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
    const R = yerel(this.sagKavrama), L = yerel(this.solKavrama);
    const govdeY = k.m.rotation.y;
    const on = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), govdeY);
    const sag = new THREE.Vector3(-1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), govdeY);
    const hedefYon = new THREE.Vector3();
    let kabza = R.clone();
    const nisanda = durum === 'konum' || durum === 'ger' || durum === 'nisan' || (durum === 'doldur' && !dolduruyor);
    const ikiEl = nisanda || durum === 'bos' || durum === 'farkEtti';
    let solAvuc = 0; // nişanda sol elin kabzadan uzaklığı (namlu boyunca)
    if (dolduruyor) {
      // Gövdenin sağında, hafif önde; dipçik ucu yerde.
      const kalca = yerel(k.m.getObjectByName('Hips') ?? k.m);
      hedefYon.set(0, 1, 0).addScaledVector(on, 0.15).normalize();
      kabza = kalca.setY(0).addScaledVector(sag, 0.24).addScaledVector(on, 0.14).addScaledVector(hedefYon, DIPCIK_BOY - 0.02);
    } else if (ikiEl && R.distanceTo(L) > 0.25) {
      hedefYon.subVectors(L, R);
      if (nisanda) {
        // Namlu yatay (+1°): nişan çizgisi yerde, mermi yolu göğe değil hedefe.
        solAvuc = Math.hypot(hedefYon.x, hedefYon.z);
        hedefYon.y = 0;
        hedefYon.normalize();
        hedefYon.y = Math.tan(THREE.MathUtils.degToRad(1));
      }
      hedefYon.normalize();
    } else if (!nisanda || tasi <= 0) {
      // Tek elde: kabzadan tutulur, namlu öne ve aşağı (ağır tüfek sarkar).
      const dirsek = yerel(this.sagKol[1]);
      hedefYon.subVectors(R, dirsek).normalize();
      if (durum !== 'olu') hedefYon.multiplyScalar(0.8).add(new THREE.Vector3(0, -0.6, 0)).normalize();
    }
    // Kart 13: yürürken (yeni klipte kollar serbest salınır) tüfek taşıma duruşuna geçer; iki el IK ile tüfeğe gider.
    const tasiW = nisanda && !dolduruyor ? tasi : 0;
    if (tasiW > 0) {
      const kalca = yerel(k.m.getObjectByName('Hips') ?? k.m);
      const tKabza = kalca.addScaledVector(sag, TASI.sag).addScaledVector(on, TASI.on).add(new THREE.Vector3(0, TASI.yuk, 0));
      const tYon = new THREE.Vector3(0, TASI.yon.yuk, 0).addScaledVector(sag, -TASI.yon.sol).addScaledVector(on, TASI.yon.on).normalize();
      if (hedefYon.lengthSq() < 0.5) hedefYon.copy(tYon);
      kabza.lerp(tKabza, tasiW);
      hedefYon.lerp(tYon, tasiW).normalize();
      solAvuc += (TASI.solAvuc - solAvuc) * tasiW;
    }
    // Kart 14: dipçik vuruşu. Kabza sağ yumrukta; namlu yukarı-geri, dipçik öne-aşağı (uyarıda geri çekilir, vuruşta öne).
    const dipcikte = durum === 'uyari' || durum === 'savur' || durum === 'toparlan';
    if (dipcikte) {
      // Uyarıda dik duruştan kurulmuş duruşa (dip 0 → 1), vuruşta öne.
      const kur = durum === 'uyari' ? dip : 1;
      const yuk = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1, DIPCIK_DURUS.hazir.yuk, kur), DIPCIK_DURUS.vurus.yuk, dipVurus);
      const geri = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.15, DIPCIK_DURUS.hazir.geri, kur), DIPCIK_DURUS.vurus.geri, dipVurus);
      const dYon = new THREE.Vector3(0, yuk, 0).addScaledVector(on, -geri).addScaledVector(sag, DIPCIK_DURUS.sag).normalize();
      // Kabza: kurarken omuz hizasında, vuruşta çene hizasında öne; uyarının başında yumruktan oraya geçer.
      const H = DIPCIK_DURUS.hazir.kabza, V = DIPCIK_DURUS.vurus.kabza;
      const kalca = yerel(k.m.getObjectByName('Hips') ?? k.m);
      const kb = new THREE.Vector3(kalca.x, 0, kalca.z)
        .addScaledVector(on, THREE.MathUtils.lerp(H.on, V.on, dipVurus)).addScaledVector(sag, THREE.MathUtils.lerp(H.sag, V.sag, dipVurus));
      kb.y = THREE.MathUtils.lerp(H.yuk, V.yuk, dipVurus);
      kabza = R.clone().lerp(kb, kur);
      hedefYon.copy(dYon);
      solAvuc = DIPCIK_DURUS.solAvuc;
    }
    if (durum === 'olu') {
      // Ölüm: tüfek elden yere düşer, yatay yatar (dipçik toprağa girmez).
      hedefYon.y = 0;
      if (hedefYon.lengthSq() < 0.01) hedefYon.set(1, 0, 0);
      hedefYon.normalize();
      kabza.y = Math.max(0.035, Math.min(kabza.y, this.dusmeY));
      this.dusmeY = Math.max(0.035, this.dusmeY - dt * 2.5);
    } else this.dusmeY = 9;
    if (hedefYon.lengthSq() < 0.5) hedefYon.set(0, 0, 1);
    this.yon.lerp(hedefYon, 1 - Math.exp(-(durum === 'olu' ? 6 : durum === 'savur' ? 45 : 18) * dt)).normalize(); // Kart 14: dipçik vuruşu keskin
    // Geri tepme: tüfek geri kayar, namlu kalkar.
    const yukari = new THREE.Vector3(0, 1, 0);
    const d = this.yon.clone();
    if (tepme > 0) d.addScaledVector(yukari, 0.25 * tepme).normalize();
    tf.g.position.copy(kabza).addScaledVector(d, -0.06 * tepme);
    const z = d, x = new THREE.Vector3().crossVectors(yukari, z);
    if (x.lengthSq() < 1e-4) x.copy(sag).negate();
    x.normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    if (durum === 'olu') {
      // Ceset: tüfek yan yatar (dipçik ve kundak yere düz oturur).
      const yx = yukari.clone(), yy = new THREE.Vector3().crossVectors(z, yx);
      tf.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(yx, yy, z));
    } else tf.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    tf.g.updateMatrixWorld(true);
    // Eller: IK ağırlıkları yumuşak geçer.
    const yumusak = 1 - Math.exp(-10 * dt);
    const harbiVar = dolduruyor && doldurOran > 0.06 && doldurOran < 0.94;
    // Doldururken (de Gheyn 1608): sol el namluyu göğüs hizasından tutar, sağ el harbiyi iter.
    this.wSag += ((harbiVar ? 1 : 0) - this.wSag) * yumusak;
    if (tasiW > 0.01) this.elKoy(this.sagKol, this.sagKavrama, tf.g.localToWorld(new THREE.Vector3(0, 0, 0)), tasiW); // kabza sağ yumrukta
    if (dipcikte) this.elKoy(this.sagKol, this.sagKavrama, tf.g.localToWorld(new THREE.Vector3(0, 0, 0)), 1); // Kart 14: kabza yumrukta
    this.wSol += ((dolduruyor || dipcikte || (nisanda && solAvuc > 0.2) ? 1 : 0) - this.wSol) * yumusak;
    if (this.wSol > 0.01) {
      const hedef = dolduruyor
        ? tf.g.localToWorld(new THREE.Vector3(0, 0.035, NAMLU_BOY - 0.3)) // namlu, ağzın 30 cm altı
        : tf.g.localToWorld(new THREE.Vector3(0, -0.035, Math.min(0.6, solAvuc))); // sol avuç ön kundağın altında
      this.elKoy(this.solKol, this.solKavrama, hedef, this.wSol);
    }
    if (this.wSag > 0.01) {
      // Harbi: üç gidiş geliş; el ağzın 8–40 cm üstünde.
      const u = THREE.MathUtils.clamp((doldurOran - 0.12) / 0.74, 0, 1);
      const vurus = 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 3);
      const yuk = doldurOran < 0.12 || doldurOran > 0.86 ? 0.4 : 0.08 + 0.32 * vurus;
      this.elKoy(this.sagKol, this.sagKavrama, tf.g.localToWorld(new THREE.Vector3(0, 0.035, NAMLU_BOY + yuk)), this.wSag);
    }
    this.harbiGuncelle(dolduruyor, doldurOran, yerel(this.sagKavrama), tf);
  }

  /** Kolun kavrama noktasını (yumruk içi) dünya uzayındaki hedefe götürür; w: karışım. */
  private elKoy(kol: THREE.Object3D[], kavrama: THREE.Object3D, hedef: THREE.Vector3, w: number): void {
    for (let i = 0; i < 2; i++) {
      const g = kavrama.getWorldPosition(new THREE.Vector3());
      const bilek = kol[2].getWorldPosition(new THREE.Vector3());
      const ist = g.clone().lerp(hedef, w);
      ikiKemikIK(kol[0], kol[1], kol[2], ist.sub(g.sub(bilek)));
    }
  }

  /** Harbi: doldururken sağ elde; el namlu ağzının üstündeyken ucu namluya girer. */
  private harbiGuncelle(dolduruyor: boolean, oran: number, L: THREE.Vector3, tf: Tufek): void {
    const h = this.harbi;
    if (!h) return;
    h.visible = dolduruyor && oran > 0.08 && oran < 0.92;
    if (!h.visible) return;
    tf.g.updateMatrixWorld(true);
    const agiz = this.kap.worldToLocal(tf.namluAgzi.getWorldPosition(new THREE.Vector3()));
    // Harbinin alt ucu namlunun içinde (görünmez), üst ucu sol elin biraz ötesinde: el kalkınca çekilir, inince itilir.
    const ic = new THREE.Vector3(0, 0, -1).applyQuaternion(tf.g.quaternion);
    const alt = agiz.clone().addScaledVector(ic, 0.2);
    const yon0 = new THREE.Vector3().subVectors(L, alt);
    const ust = L.clone().addScaledVector(yon0.normalize(), 0.08);
    const yon = new THREE.Vector3().subVectors(ust, alt);
    h.position.copy(alt);
    h.scale.set(1, yon.length(), 1);
    h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), yon.normalize());
  }
}
