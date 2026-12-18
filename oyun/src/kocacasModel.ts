// 8.5: Kocacaş (nişancı patron) Meshy modeli; kendi klipleri (Kural E.6), tüfek kodla (#70, tüfekçinin tüfek yapımı).
// Animasyon yönetmeni kararı (#80 sonrası): diz çökmüş nişan Kneeling_Reload 0 sn; doldurma 0,6–5,6 sn; koşu Rifle_Charge.
// Siper 0,85 m: gizlide kök 0,20 m aşağı (baş siperin altında), nişanda 0,10 m yukarı (tüfek siperin üstünde).
import { oyunSaati } from './oyunSaati';
import * as THREE from 'three';
import { ortakYukle, Karistirici, ikiKemikIK, type Kaynak } from './bozkirModel';
import { yumrukYap } from './manasModel';
import { tufekYap, NAMLU_BOY, DIPCIK_BOY, type Tufek } from './tufekciModel';

const KLIP = { diz: 'Kneeling_Reload', kos: 'Rifle_Charge_inplace' };
const DONGU = ['kos'];
const BOY = 1.8;
/** Kemik uzayı metre (yağmacı santimetre): yumruk sabitleri bu ölçekle okunur. */
const EL = { eklem: 10.8, basUst: 12.5, basY: 6, parmakZ: -0.8, olcek: 0.01 };
/** Yumruğun içi (kemik uzayı, metre): bilekten parmak köküne. */
const KAVRAMA = { x: -0.012, y: 0.108, z: 0.002 };
const DOLDUR = [0.6, 5.6]; // Kneeling_Reload içinde doldurma (sn)
const DURUS = 0.27; // Rifle_Charge sabit kare (sol ayak yerde önde); sağ ayak kodla geriye basar (yakın dövüş duruşu)
const KOK = { gizli: 0, nisan: 0 }; // diz yerde kalır (görsel denetçi); gizlide omurga öne kapanır
const GERI_TEPME = 0.15;

let kaynak: Promise<Kaynak> | null = null;
function yukle(): Promise<Kaynak> {
  kaynak ??= ortakYukle('kocacas.glb', BOY, KLIP, {}).then((k) => {
    const sag = k.sahne.getObjectByName('RightHand'), sol = k.sahne.getObjectByName('LeftHand');
    if (sag) yumrukYap(k.sahne, sag, EL);
    if (sol) yumrukYap(k.sahne, sol, { ...EL, ayna: true });
    sapkaKivir(k.sahne);
    // Aynı klibin ikinci kopyaları: sabit kare ile oynatma arasında yumuşak geçiş olsun (yalnız Kocacaş'ta).
    const diz = k.klipler.get('diz'), kos = k.klipler.get('kos');
    if (diz) k.klipler.set('doldur', diz.clone());
    if (kos) k.klipler.set('durus', kos.clone());
    return k;
  });
  return kaynak;
}

/** Meshy şapkasının geniş kenarını tepeye doğru kıvırır: kovboy siluetinden keçe börke (kostüm ve görsel denetim).
 *  Ağ birimi: boy 1; kenar 0,845 üstünde ve başın ekseninden 0,165'ten uzakta. */
function sapkaKivir(sahne: THREE.Object3D): void {
  sahne.traverse((o) => {
    const sm = o as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    const hi = sm.skeleton.bones.findIndex((b) => b.name === 'Head');
    if (hi < 0) return;
    const hb = sm.skeleton.boneInverses[hi].clone().invert();
    const cx = hb.elements[12], cz = hb.elements[14];
    const g = sm.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === hi) w += sw.getComponent(i, j);
      const y = pos.getY(i);
      if (w < 0.3 || y < 0.845) continue;
      const x = pos.getX(i) - cx, z = pos.getZ(i) - cz, r = Math.hypot(x, z);
      if (r <= 0.165) continue;
      const fazla = r - 0.165, yeniR = 0.165 + fazla * 0.04;
      pos.setXYZ(i, cx + (x / r) * yeniR, y + fazla * 0.35, cz + (z / r) * yeniR);
    }
    pos.needsUpdate = true;
  });
}

export type KocacasDurum = 'bekliyor' | 'gizli' | 'nisan' | 'doldur' | 'kac' | 'yakin' | 'dipcik' | 'sendele' | 'gecis' | 'diz' | 'olu';

export class KocacasModel {
  hazir = false;
  /** Fitilin yandığı nokta ve namlu ağzı. */
  readonly fitilYeri = new THREE.Object3D();
  readonly namluYeri = new THREE.Object3D();
  private k: Karistirici | null = null;
  private kap: THREE.Group;
  private tufek: Tufek | null = null;
  private yon = new THREE.Vector3(0, 0, 1);
  private kokY = KOK.gizli;
  private dusus = 0;
  private dusmeY = 9;
  private solKavrama = new THREE.Object3D();
  private sagKavrama = new THREE.Object3D();
  private solKol: THREE.Object3D[] = [];
  private sagKol: THREE.Object3D[] = [];
  private omurga: THREE.Object3D[] = [];
  private sagBacak: THREE.Object3D[] = [];
  private solAyak: THREE.Object3D | null = null;
  private bas: THREE.Object3D | null = null;
  private wSol = 1;
  private oncekiDurum: KocacasDurum = 'bekliyor';
  private vurusT = -1;
  /** Dipçik: a: dipçik ucunun yönü (rad, öne 0, sola +), adim: öne adım (m), yuk: kalkış (m). */
  private dip: { a: number; adim: number; yuk: number; egim: number } | null = null;
  /** Kodla değiştirilen kemiklerin klip değerleri (sabit karede karıştırıcı yeniden yazmaz; eklemeler birikmesin). */
  private kayit = new Map<THREE.Object3D, THREE.Quaternion>();

  constructor(kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    this.kap = kap;
    yukle().then((k) => {
      this.k = new Karistirici(k, kap, yerTutucu, DONGU);
      const m = this.k.m;
      this.tufek = tufekYap();
      this.tufek.g.scale.setScalar(1.12); // patronun tüfeği biraz daha uzun
      this.tufek.fitil.add(this.fitilYeri);
      this.tufek.namluAgzi.add(this.namluYeri);
      kap.add(this.tufek.g);
      const bul = (n: string) => m.getObjectByName(n);
      const kavramaKoy = (el: string, o: THREE.Object3D, A: number) => {
        const b = bul(el);
        if (!b) return;
        o.position.set(A * KAVRAMA.x, KAVRAMA.y, KAVRAMA.z);
        b.add(o);
      };
      kavramaKoy('RightHand', this.sagKavrama, 1);
      kavramaKoy('LeftHand', this.solKavrama, -1);
      const liste = (adlar: string[]) => adlar.map(bul).filter((b): b is THREE.Object3D => !!b);
      this.sagKol = liste(['RightArm', 'RightForeArm', 'RightHand']);
      this.solKol = liste(['LeftArm', 'LeftForeArm', 'LeftHand']);
      this.omurga = liste(['Spine', 'Spine1', 'Spine2']);
      this.sagBacak = liste(['RightUpLeg', 'RightLeg', 'RightFoot']);
      this.solAyak = bul('LeftFoot') ?? null;
      this.bas = bul('Head') ?? null;
      for (const b of [...this.omurga, ...this.sagKol, ...this.solKol, ...this.sagBacak, ...(this.bas ? [this.bas] : [])]) this.kayit.set(b, b.quaternion.clone());
      this.hazir = true;
    }).catch(() => { /* yer tutucu kalır */ });
  }

  /** t: durumdaki süre; nisanSure/doldurSure: oyundaki süreler; uyari: dipçik uyarı süresi; hiz: yerdeki hız. */
  guncelle(dt: number, durum: KocacasDurum, t: number, o: { nisanSure: number; doldurSure: number; uyari: number; asama: number; hiz: number; parlama: number }): void {
    const k = this.k;
    if (!k) return;
    for (const [b, q] of this.kayit) b.quaternion.copy(q);
    let hedef = 'kos';
    let tek: { ad: string; zaman: number; ani?: boolean } | null = null;
    let kokHedef = 0, kokHiz = 6;
    let egik = 0, yanaSal = 0, govdeYaw = 0, basEgim = 0;
    let tufekDurum: 'nisan' | 'tasi' | 'dipcik' | 'dolduruyor' | 'yatik' | 'tek' | 'yerde' = 'tasi';
    let tepme = 0, itis = 0;
    switch (durum) {
      case 'bekliyor': case 'gizli':
        // Siper arkasında dizde, tüfek dikine yanında (doldurmanın son karesi): namlu siperden taşmaz.
        tek = { ad: 'doldur', zaman: DOLDUR[1] };
        kokHedef = KOK.gizli;
        egik = 0.5 + 0.015 * Math.sin(oyunSaati() / 700); // siperin altına kapanır; nefes
        basEgim = -0.3; // gözü siperin üstüne değil öne
        tufekDurum = 'yatik';
        break;
      case 'nisan': {
        tek = { ad: 'diz', zaman: 0 };
        const cik = o.asama >= 3 ? 0.25 : 0.35;
        kokHedef = KOK.gizli + (KOK.nisan - KOK.gizli) * Math.min(1, t / cik);
        kokHiz = 40;
        if (o.nisanSure - t > 0.3) egik = 0.01 * Math.sin(oyunSaati() / 500);
        tufekDurum = 'nisan';
        break;
      }
      case 'doldur': {
        if (t < GERI_TEPME) {
          tek = { ad: 'diz', zaman: 0 };
          tepme = Math.sin((t / GERI_TEPME) * Math.PI);
          egik = -0.05 * tepme;
          kokHedef = KOK.nisan;
          tufekDurum = 'nisan';
        } else {
          const u = Math.min(1, (t - GERI_TEPME) / Math.max(0.1, o.doldurSure - GERI_TEPME));
          tek = { ad: 'doldur', zaman: DOLDUR[0] + (DOLDUR[1] - DOLDUR[0]) * u };
          kokHedef = KOK.gizli;
          kokHiz = 4;
          tufekDurum = 'dolduruyor';
        }
        break;
      }
      case 'kac': case 'gecis':
        hedef = 'kos';
        break;
      case 'yakin':
        tek = { ad: 'durus', zaman: DURUS };
        egik = 0.16; // 9° öne (kostüm: hafif öne eğik)
        yanaSal = 0.02 * Math.sin(oyunSaati() / 1200 * Math.PI * 2);
        break;
      case 'dipcik': {
        // Geri çekiş (uyarı boyunca), vuruş 0,12 sn, toparlanma.
        tek = { ad: 'durus', zaman: DURUS };
        egik = 0.16;
        tufekDurum = 'dipcik';
        break;
      }
      case 'sendele':
        tek = { ad: 'durus', zaman: DURUS };
        egik = -0.26 + 0.03 * Math.sin(t * 6);
        yanaSal = 0.1 * Math.sin(t * 5);
        tufekDurum = 'tek';
        break;
      case 'diz':
        // Yaralı: dizde, eller belde (doldurma klibinin elleri aşağı karesi), baş öne düşük, tüfek yerde.
        tek = { ad: 'doldur', zaman: 1.25 };
        kokHedef = KOK.gizli;
        egik = 0.2;
        basEgim = 0.44;
        tufekDurum = 'yerde';
        break;
      case 'olu':
        tek = { ad: 'doldur', zaman: 1.25 };
        kokHedef = KOK.gizli;
        tufekDurum = 'yerde';
        break;
    }
    // Dipçik: uyarı boyunca kurulma, uyarı bitince 0,12 sn yatay yay (kalça önde, sol ayak eksen), 0,3 sn toparlanma.
    // Oyun vuruşu uyarının sonunda çözer ve durumu değiştirir; vuruşun kendisi sonraki durumun üstünde oynar.
    if (this.oncekiDurum === 'dipcik' && durum !== 'dipcik' && durum !== 'olu') this.vurusT = 0;
    this.oncekiDurum = durum;
    if (this.vurusT >= 0) { this.vurusT += dt; if (this.vurusT > 0.42 || durum === 'olu') this.vurusT = -1; }
    this.dip = null;
    if (durum === 'dipcik' || this.vurusT >= 0) {
      const ez = (x: number) => x * x * (3 - 2 * x);
      let a: number, yaw: number, adim: number, yuk: number, egim: number;
      if (durum === 'dipcik') {
        const c = ez(Math.min(1, t / Math.max(0.1, o.uyari)));
        a = -0.9 - 1.5 * c; yaw = -0.6 * c; adim = 0; yuk = 0.05 * c; egim = 0.45 * c;
      } else {
        const s2 = this.vurusT;
        const v = s2 < 0.12 ? ez(s2 / 0.12) : 1, g = s2 < 0.12 ? 0 : ez(Math.min(1, (s2 - 0.12) / 0.3));
        a = (-2.4 + 2.8 * v) * (1 - g) + -0.9 * g; yaw = (-0.6 + 0.95 * v) * (1 - g); adim = 0.2 * v * (1 - g); yuk = (0.05 + 0.15 * v) * (1 - g); egim = (0.45 - 0.8 * v) * (1 - g);
      }
      this.dip = { a, adim, yuk, egim };
      tek = { ad: 'durus', zaman: DURUS };
      egik = 0.16; govdeYaw = yaw; tufekDurum = 'dipcik';
    }
    k.hizAyarla('kos', 1);
    k.guncelle(dt, hedef, tek, o.parlama);
    for (const b of this.kayit.keys()) this.kayit.get(b)!.copy(b.quaternion);

    // Kök yüksekliği ve ölüm devrilmesi (dizden sırtüstü).
    this.kokY += (kokHedef - this.kokY) * Math.min(1, kokHiz * dt);
    this.dusus = durum === 'olu' ? Math.min(1, this.dusus + dt / 0.8) : 0;
    const d = this.dusus * this.dusus;
    k.m.position.y = this.kokY * (1 - d) + 0.15 * d;
    k.m.rotation.x = -1.4 * d;
    k.m.position.z = this.dip ? this.dip.adim : 0;
    k.m.rotation.y = this.tabanYaw(durum, tufekDurum) ;
    // Omurga: öne eğim, yana salınım, dipçik dönüşü (üç kemiğe paylaştırılır).
    const q = new THREE.Quaternion();
    for (const b of this.omurga) {
      q.setFromEuler(new THREE.Euler(egik / 3, govdeYaw / 3, yanaSal / 3));
      b.quaternion.multiply(q);
    }
    if (this.bas && basEgim) this.bas.quaternion.multiply(q.setFromEuler(new THREE.Euler(basEgim, 0, 0)));
    if (tek && tek.ad === 'durus') this.arkaAyak();
    this.tufegiYerlestir(dt, tufekDurum, tepme, itis, durum === 'dipcik' ? t : -1, o.uyari);
  }

  /** Klipte tüfek kollarının baktığı yön (diz nişanında ~29° sağa): gövde ters döner ki namlu bakışa baksın. */
  private tabanYaw(durum: KocacasDurum, td: string): number {
    if (td === 'nisan' || durum === 'doldur' || durum === 'diz' || durum === 'olu') return -0.5;
    return 0;
  }

  /** Nişanda tüfek iki elde (sağ kabza, sol ön kundak), namlu yatay; taşırken göğüs önünde çapraz;
   *  doldururken dikine (dipçik yerde, sol el namluda); sendelerken tek elde sarkık; yaralı/ölüde yerde. */
  private tufegiYerlestir(dt: number, td: 'nisan' | 'tasi' | 'dipcik' | 'dolduruyor' | 'yatik' | 'tek' | 'yerde', tepme: number, itis: number, dipcikT: number, uyari: number): void {
    const tf = this.tufek, k = this.k;
    if (!tf || !k || this.sagKol.length < 3 || this.solKol.length < 3) return;
    k.m.updateMatrixWorld(true);
    const yerel = (o: THREE.Object3D) => this.kap.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
    const R = yerel(this.sagKavrama), L = yerel(this.solKavrama);
    const yukari = new THREE.Vector3(0, 1, 0);
    const hedefYon = new THREE.Vector3();
    let kabza = R.clone();
    let solHedef: THREE.Vector3 | null = null;
    if (td === 'nisan') {
      hedefYon.subVectors(L, R);
      hedefYon.y = 0;
      if (hedefYon.lengthSq() < 1e-4) hedefYon.set(0, 0, 1);
      hedefYon.normalize();
      hedefYon.y = Math.tan(THREE.MathUtils.degToRad(1));
      hedefYon.normalize();
    } else if (td === 'dipcik') {
      // Yatay dipçik darbesi: tüfek göğüs önünde bir eksen çevresinde döner; namlu dipçiğin tersi, hafif aşağı.
      const dp = this.dip ?? { a: -0.9, adim: 0, yuk: 0, egim: 0 };
      hedefYon.set(Math.sin(dp.a + Math.PI), dp.egim, Math.cos(dp.a + Math.PI)).applyAxisAngle(yukari, k.m.rotation.y).normalize();
      const gogus = yerel(this.omurga[2] ?? k.m);
      const on = new THREE.Vector3(0, 0, 1).applyAxisAngle(yukari, k.m.rotation.y);
      // Eksen: iki elin ortası (kabzadan 0,3 m); göğsün 0,35 m önünde, 0,1 m altında (+kalkış).
      kabza = gogus.addScaledVector(on, 0.35).add(new THREE.Vector3(0, -0.1 + dp.yuk, 0)).addScaledVector(hedefYon, -0.3);
    } else if (td === 'tasi') {
      // Göğüs önünde çapraz taşıma: sağ elden sol ele, namlu sol omuz üstüne kalkık.
      hedefYon.subVectors(L, R).normalize().add(new THREE.Vector3(0, 0.9, 0)).normalize();
    } else if (td === 'dolduruyor') {
      const kalca = yerel(k.m.getObjectByName('Hips') ?? k.m);
      const on = new THREE.Vector3(0, 0, 1).applyAxisAngle(yukari, k.m.rotation.y);
      const sag = new THREE.Vector3(-1, 0, 0).applyAxisAngle(yukari, k.m.rotation.y);
      hedefYon.set(0, 1, 0).addScaledVector(on, 0.2).normalize();
      kabza = kalca.setY(k.m.position.y + 0.03).addScaledVector(sag, 0.3).addScaledVector(on, 0.25).addScaledVector(hedefYon, DIPCIK_BOY * 1.12);
      solHedef = null; // eller klibin doldurma hareketinde kalır
    } else if (td === 'yatik') {
      // Gizlide tüfek sağ elde, siperle koşut yatık (namlu siperin üstüne çıkmaz, yeri ele vermesin).
      hedefYon.set(-1, -0.08, 0.15).applyAxisAngle(yukari, k.m.rotation.y).normalize();
      kabza = R.clone().addScaledVector(hedefYon, -0.35);
    } else if (td === 'tek') {
      const dirsek = yerel(this.sagKol[1]);
      hedefYon.subVectors(R, dirsek).normalize().multiplyScalar(0.8).add(new THREE.Vector3(0, -0.6, 0)).normalize();
    } else {
      // Yerde: gövdenin sağında yatay yatar.
      // Gövdenin sağında, ona koşut (sırtüstü yatınca da gövdeye girmez).
      // Gövde ekseni (kalçadan başa, yatay) ölçülür; tüfek ona koşut, ortasından 0,5 m yanda.
      const kalca = yerel(k.m.getObjectByName('Hips') ?? k.m), basY = yerel(this.bas ?? k.m);
      const eksen = new THREE.Vector3(basY.x - kalca.x, 0, basY.z - kalca.z);
      if (eksen.lengthSq() < 0.04) eksen.set(0, 0, 1).applyAxisAngle(yukari, k.m.rotation.y);
      eksen.normalize();
      const yan = new THREE.Vector3(-eksen.z, 0, eksen.x);
      hedefYon.copy(eksen);
      kabza = kalca.clone().lerp(basY, 0.5).setY(0).addScaledVector(yan, 0.5).addScaledVector(eksen, -0.6);
      kabza.y = Math.max(0.035, this.dusmeY);
      this.dusmeY = Math.max(0.035, Math.min(this.dusmeY, R.y) - dt * 2.5);
    }
    if (td !== 'yerde') this.dusmeY = 9;
    if (td === 'dipcik') this.yon.copy(hedefYon); // vuruş hızlı: yumuşatma gecikmesi yok
    else this.yon.lerp(hedefYon, 1 - Math.exp(-(td === 'yerde' ? 6 : 16) * dt)).normalize();
    const z = this.yon.clone();
    if (tepme > 0) z.addScaledVector(yukari, 0.25 * tepme).normalize();
    // Dipçik vuruşu: uyarı bitince 0,12 sn ileri itiş, 0,3 sn toparlanma.
    const ileri = itis;
    void dipcikT; void uyari;
    const onYon = new THREE.Vector3(0, 0, 1).applyAxisAngle(yukari, k.m.rotation.y);
    tf.g.position.copy(kabza).addScaledVector(z, -0.06 * tepme).addScaledVector(onYon, ileri);
    const x = new THREE.Vector3().crossVectors(yukari, z);
    if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
    x.normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    if (td === 'yerde') tf.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(yukari.clone(), new THREE.Vector3().crossVectors(z, yukari), z));
    else tf.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    tf.g.updateMatrixWorld(true);
    // Eller tüfekte: sağ kabzada (dipçik itişinde), sol avuç ön kundakta.
    const yumusak = 1 - Math.exp(-10 * dt);
    const solVar = td === 'nisan' || td === 'tasi' || td === 'dipcik';
    this.wSol += ((solVar ? 1 : 0) - this.wSol) * yumusak;
    if (td === 'dipcik') this.elKoy(this.sagKol, this.sagKavrama, tf.g.localToWorld(new THREE.Vector3(0, 0, 0)), 1);
    if (this.wSol > 0.01) {
      // Dipçikte eller açık: sol avuç namluda, kabzadan 0,6 m (kaldıraç).
      const solAvuc = td === 'dipcik' ? 0.6 * 1.12 : Math.min(0.6 * 1.12, Math.max(0.25, R.distanceTo(L)));
      solHedef = tf.g.localToWorld(new THREE.Vector3(0, 0.025, solAvuc / 1.12)); // avuç kundağın alt yüzünde (görsel denetim: 6 cm yukarı)
      this.elKoy(this.solKol, this.solKavrama, solHedef, this.wSol);
    }
    void NAMLU_BOY;
  }

  /** Koşu karesinde havadaki sağ ayağı geriye, yere bastırır (sol ayak önde): yakın dövüş duruşu. */
  private arkaAyak(): void {
    const k = this.k;
    if (!k || this.sagBacak.length < 3) return;
    k.m.updateMatrixWorld(true);
    const sol = this.solAyak?.getWorldPosition(new THREE.Vector3());
    if (!sol) return;
    const kalca = this.sagBacak[0].getWorldPosition(new THREE.Vector3());
    const geri = new THREE.Vector3(0, 0, -1).applyQuaternion(k.m.getWorldQuaternion(new THREE.Quaternion()));
    const hedef = kalca.clone().addScaledVector(geri, 0.3);
    hedef.y = sol.y;
    for (let i = 0; i < 3; i++) ikiKemikIK(this.sagBacak[0], this.sagBacak[1], this.sagBacak[2], hedef);
  }

  private elKoy(kol: THREE.Object3D[], kavrama: THREE.Object3D, hedef: THREE.Vector3, w: number): void {
    for (let i = 0; i < 4; i++) {
      const g = kavrama.getWorldPosition(new THREE.Vector3());
      const bilek = kol[2].getWorldPosition(new THREE.Vector3());
      const ist = g.clone().lerp(hedef, w);
      ikiKemikIK(kol[0], kol[1], kol[2], ist.sub(g.sub(bilek)));
    }
  }
}
