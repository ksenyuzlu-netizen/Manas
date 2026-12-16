// 8.4: yağmacının Meshy modeli (karar #71) ve hareketleri (Kural E.6: Manas ve Almambet'ten ayrı klipler).
// Model bir kez yüklenir; her yağmacı iskeletiyle birlikte kopyalanır (geometri ve doku ortak).
// Saldırı klibinin bölümleri oyundaki zamanlara eşlenir: hazırlık = beyaz uyarı, çarpma = hasar anı, takip = toparlanma.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as iskeletliKopya } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { yumrukYap } from './manasModel';
import { kilicYap } from './almambetModel';

const BOY = 1.75; // m (yer tutucuyla aynı)
/** Yağmacının eli (RightHand kemik uzayı, ~1 cm): avuç Manas'ınkinden +Z'ye kaymış, başparmak kısa. */
const EL = { eklem: 10.8, basUst: 12.5, basY: 6, parmakZ: -0.8 };
const YUMRUK_R = 2.6, PARMAK_X = 1.4, SAP_Z = 0.2;

const KLIP = {
  bos: 'Short_Breathe_and_Look_Around', alarm: 'Alert', kos: 'Standard_Forward_Charge',
  solDolas: 'ForwardLeft_Run_Fight', sagDolas: 'ForwardRight_Run_Fight', vurus: 'Weapon_Combo_2',
  sarsil: 'Face_Punch_Reaction', sendele: 'Look_Around_Dumbfounded', olum: 'Fall_Dead_from_Abdominal_Injury', bitir: 'Knock_Down',
  yuru: 'Quick_Walk', // Kart 13: yavaş yaklaşma/fren için yürüyüş (koşu klibi 2,48 m/sn altına inemiyordu)
} as const;
type Ad = keyof typeof KLIP;
const DONGU: Ad[] = ['bos', 'alarm', 'kos', 'solDolas', 'sagDolas', 'sendele', 'yuru'];
/** Koşu kliplerinin doğal hızı (m/sn); oyundaki hıza göre oynatma hızı ayarlanır. Kart 12: ayak izinden ölçüldü
 * (eski 3,4 / 3,0 sabitleri ayakları gövdeden hızlı oynatıyordu). */
const DOGAL = { kos: 4.96, dolas: 5.3, yuru: 1.52 }; // yuru: Kart 13, ayak izinden
/** Kart 11/12 (rig-animasyon): klip hızı 0,5–1,3×; 0,25 m/sn altı duruş, 0,35 üstü hareket; döngüler arası doğrusal geçiş (Kart 13: 0,14 sn). */
const KLIP_HIZ = [0.5, 1.3] as const;
const DUR_ESIK = 0.25, YURU_ESIK = 0.35, GECIS = 0.14; // GECIS: Kart 13 (rig-animasyon) 0,2 → 0,14 sn
/** Kart 13 (rig-animasyon): yürüyüş 0,7–1,6×; yürüyüşün üst ucu ile koşunun alt ucu arasında iki klip hıza göre doğrusal
 * karışır (kurttaki gibi, Kart 12). */
const YURU_SINIR = [0.5, 1.6] as const; // Kart 13 (rig-animasyon): alt sınır 0,5× (0,76 m/sn); altı süzülme görünür
const KARISIM = [DOGAL.yuru * YURU_SINIR[1], DOGAL.kos * KLIP_HIZ[0]] as const;
const KARISIM_DOLAS = [DOGAL.yuru * YURU_SINIR[1], DOGAL.dolas * KLIP_HIZ[0]] as const;
/** Kart 13: hıza göre yürüyüş ile hızlı klip arasında doğrusal karışım ağırlığı (0: yürü, 1: hızlı klip). */
const karisimW = (hiz: number, a: readonly [number, number]) => THREE.MathUtils.clamp((hiz - a[0]) / (a[1] - a[0]), 0, 1);
/** Kafa gövdeden önce döner: kalan açının %40'ı gövde üstü (koşuda ±15°, duruşta ±30°; kılıç eli az kaysın),
 * gerisi kafa (±60°). Rig-animasyon E.7 denetimi. */
const BAS = { govde: 0.4, govdeKos: (15 * Math.PI) / 180, govdeDur: (30 * Math.PI) / 180, kafaEn: Math.PI / 3 };

interface Kaynak { sahne: THREE.Group; klipler: Map<Ad, THREE.AnimationClip>; vurus: { bas: number; an: number; son: number } }
let kaynak: Promise<Kaynak> | null = null;

function yukle(): Promise<Kaynak> {
  if (kaynak) return kaynak;
  kaynak = new Promise((coz, red) => {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    y.load(`${import.meta.env.BASE_URL}modeller/yagmaci.glb`, (g) => {
      const m = g.scene;
      const kutu = new THREE.Box3().setFromObject(m);
      const o = BOY / Math.max(0.01, kutu.max.y - kutu.min.y);
      m.scale.setScalar(o);
      m.position.y = -kutu.min.y * o;
      m.updateMatrixWorld(true);
      const el = m.getObjectByName('RightHand');
      if (el) yumrukYap(m, el, EL); // ortak geometri: bir kez
      const klipler = new Map<Ad, THREE.AnimationClip>();
      for (const [ad, adi] of Object.entries(KLIP) as [Ad, string][]) {
        const k = g.animations.find((a) => a.name === adi);
        if (!k) continue;
        kokSabitle(k, m.getObjectByName('Hips')?.position);
        klipler.set(ad, k);
      }
      coz({ sahne: m, klipler, vurus: vurusBolumu(m, klipler.get('vurus')) });
    }, undefined, red);
  });
  return kaynak;
}

/** Saldırı klibinin ilk vuruşu: sağ elin ilk yarıdaki en hızlı anı. */
function vurusBolumu(m: THREE.Object3D, k: THREE.AnimationClip | undefined): { bas: number; an: number; son: number } {
  if (!k) return { bas: 0, an: 0.5, son: 1 };
  const kopya = iskeletliKopya(m);
  const mx = new THREE.AnimationMixer(kopya);
  const e = mx.clipAction(k);
  e.play();
  const el = kopya.getObjectByName('RightHand')!;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let an = k.duration * 0.25, enV = -1;
  const N = 60, sinir = k.duration * 0.5;
  for (let i = 0; i <= N; i++) {
    const t = (sinir * i) / N;
    mx.setTime(t);
    kopya.updateMatrixWorld(true);
    el.getWorldPosition(b);
    if (i > 0 && a.distanceTo(b) > enV) { enV = a.distanceTo(b); an = t; }
    a.copy(b);
  }
  return { bas: Math.max(0, an - 0.7), an, son: Math.min(k.duration, an + 0.5) };
}

function kokSabitle(k: THREE.AnimationClip, dinlenme?: THREE.Vector3): void {
  const t = k.tracks.find((t) => t.name === 'Hips.position');
  if (!t) return;
  const v = t.values;
  // Yatay konum dinlenme duruşuna sabitlenir: Knock_Down ilk karesinde kalçayı 1.4 m geride başlatıyor.
  const x = dinlenme ? dinlenme.x : v[0], z = dinlenme ? dinlenme.z : v[2];
  for (let i = 0; i < v.length; i += 3) { v[i] = x; v[i + 2] = z; }
}

/** dusman.ts'teki durum adlarıyla aynı. */
export type YagmaciDurum = 'bos' | 'farkEtti' | 'yaklas' | 'dolas' | 'bekle' | 'uyari' | 'savur' | 'toparlan' | 'sarsildi' | 'sendele' | 'olu';

const KILIC_DEMIR = new THREE.MeshStandardMaterial({ color: 0x6f7176, metalness: 0.75, roughness: 0.45 });

export class YagmaciModel {
  hazir = false;
  private mixer: THREE.AnimationMixer | null = null;
  private eylem = new Map<Ad, THREE.AnimationAction>();
  private agirlik = new Map<Ad, number>();
  private vurus = { bas: 0, an: 0.5, son: 1 };
  private malzemeler: THREE.MeshStandardMaterial[] = [];
  private kafa: THREE.Object3D | null = null;
  private govdeUst: THREE.Object3D | null = null;
  private yuruyor = false;
  private bas = 0;
  private ts = new Map<Ad, number>();
  private karisimOnce = new Map<Ad, number>();
  private kilic: THREE.Object3D | null = null;
  private el: THREE.Object3D | null = null;

  /** faz (0–1, Kart 07): döngü kliplerinin başlangıç kayması; yağmacılar aynı anda aynı adımı atmasın. */
  constructor(private kap: THREE.Group, private yerTutucu: THREE.Object3D[], private faz = 0) {
    yukle().then((k) => this.kur(k)).catch(() => { /* yer tutucu kalır */ });
  }

  private kur(k: Kaynak): void {
    const m = iskeletliKopya(k.sahne) as THREE.Group;
    m.traverse((o) => {
      const s = o as THREE.Mesh;
      if (!s.isMesh) return;
      s.castShadow = true;
      s.frustumCulled = false;
      // Vurulunca parlama her yağmacıda ayrı: malzeme kopyalanır (doku ortak).
      const mat = (s.material as THREE.MeshStandardMaterial).clone();
      mat.emissive = new THREE.Color(0xffffff);
      mat.emissiveIntensity = 0;
      s.material = mat;
      this.malzemeler.push(mat);
    });
    const el = m.getObjectByName('RightHand');
    if (el) {
      const kilic = new THREE.Group();
      kilic.add(kilicYap(KILIC_DEMIR));
      kilic.position.set(PARMAK_X - YUMRUK_R, EL.eklem, SAP_Z);
      kilic.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
      m.updateMatrixWorld(true);
      kilic.scale.setScalar(1 / el.getWorldScale(new THREE.Vector3()).x);
      el.add(kilic);
      this.kilic = kilic;
      this.el = el;
    }
    for (const o of this.yerTutucu) o.visible = false;
    this.kap.add(m);
    this.kafa = m.getObjectByName('Head') ?? m.getObjectByName('head') ?? null;
    this.govdeUst = m.getObjectByName('Spine02') ?? m.getObjectByName('Spine2') ?? null;
    if (import.meta.env.DEV && (!this.kafa || !this.govdeUst)) console.warn('Kart 11: yağmacı kafa/gövde üstü kemiği bulunamadı');
    this.mixer = new THREE.AnimationMixer(m);
    for (const [ad, klip] of k.klipler) {
      const e = this.mixer.clipAction(klip);
      e.play();
      e.weight = 0;
      if (!DONGU.includes(ad)) e.timeScale = 0; // zamanı durum verir
      else e.time = this.faz * klip.duration; // Kart 07: faz kayması
      if (ad === 'olum' || ad === 'bitir' || ad === 'alarm') e.clampWhenFinished = true;
      this.eylem.set(ad, e);
    }
    this.vurus = k.vurus;
    this.hazir = true;
  }

  /** Durumu ve durumdaki süreyi (sn) hareketlere çevirir. */
  guncelle(dt: number, durum: YagmaciDurum, t: number, o: { uyariSure: number; savurSure: number; toparlanSure: number; sarsilSure: number; hiz: number; yan: number; bas?: number; bitirildi: boolean; parlama: number; oyalaVur: number }): void {
    if (!this.mixer) return;
    this.yuruyor = this.yuruyor ? o.hiz >= DUR_ESIK : o.hiz > YURU_ESIK; // Kart 11: histerezis
    let hedef: Ad = 'bos';
    let karisim: Partial<Record<Ad, number>> | null = null; // Kart 13: yürü↔koş
    let tek: { ad: Ad; zaman: number } | null = null;
    const v = this.vurus;
    switch (durum) {
      case 'bos': hedef = 'bos'; break;
      // Kart 12: hareket ederken (fren, itme) duruş klibinde kalmaz.
      case 'farkEtti': case 'bekle': case 'yaklas':
        if (this.yuruyor) { const w = karisimW(o.hiz, KARISIM); karisim = { yuru: 1 - w, kos: w }; hedef = w > 0.5 ? 'kos' : 'yuru'; }
        else hedef = 'alarm';
        break;
      case 'dolas':
        if (this.yuruyor) { const w = karisimW(o.hiz, KARISIM_DOLAS); const d: Ad = o.yan < 0 ? 'solDolas' : 'sagDolas'; karisim = { yuru: 1 - w, [d]: w }; hedef = w > 0.5 ? d : 'yuru'; }
        else hedef = 'alarm';
        break;
      case 'sendele': hedef = 'sendele'; break;
      case 'uyari': tek = { ad: 'vurus', zaman: v.bas + (v.an - 0.05 - v.bas) * Math.min(1, t / o.uyariSure) }; break;
      case 'savur': tek = { ad: 'vurus', zaman: v.an - 0.05 + 0.1 * Math.min(1, t / o.savurSure) }; break;
      case 'toparlan': tek = { ad: 'vurus', zaman: v.an + 0.05 + (v.son - v.an - 0.05) * Math.min(1, t / o.toparlanSure) }; break;
      case 'sarsildi': { const k = this.eylem.get('sarsil'); tek = { ad: 'sarsil', zaman: Math.min(1, t / o.sarsilSure) * Math.min(0.9, k ? k.getClip().duration : 0.9) }; break; }
      case 'olu': { const ad: Ad = o.bitirildi ? 'bitir' : 'olum'; const k = this.eylem.get(ad); tek = { ad, zaman: Math.min(t, k ? k.getClip().duration - 0.01 : t) }; break; }
    }
    // Kart 09 (rig-animasyon): duraksama/sendeleme başında şaşkın bakınma klibi baştan başlar (döngünün ortasından girmesin).
    if (durum === 'sendele' && t < dt * 1.5) { const e = this.eylem.get('sendele'); if (e) e.time = 0; }
    // Almambet'le oyalanırken ara sıra savurur (yer tutucudaki kol vuruşunun karşılığı).
    // Kart 12: koşarken savurmaz (ayaklar savuruş klibinde dururken gövde kayıyordu).
    if (!tek && !this.yuruyor && o.oyalaVur >= 0 && o.oyalaVur < 0.6) tek = { ad: 'vurus', zaman: v.an - 0.3 + o.oyalaVur };

    const hiz = Math.min(1, dt * 10);
    const dogrusal = dt / GECIS; // Kart 11/13: döngüler arası 0,14 sn doğrusal çapraz geçiş
    for (const [ad, e] of this.eylem) {
      const h = tek ? (ad === tek.ad ? 1 : 0) : karisim ? (karisim[ad] ?? 0) : ad === hedef ? 1 : 0;
      let w0 = this.agirlik.get(ad) ?? 0;
      // Kart 13: karışımda ağırlık hedefin değişimini hemen izler (hız ivmeyle zaten sürekli); kalan fark doğrusal söner.
      const once = this.karisimOnce.get(ad);
      if (!tek && karisim && ad in karisim && once !== undefined) w0 = THREE.MathUtils.clamp(w0 + h - once, 0, 1);
      if (!tek && karisim && ad in karisim) this.karisimOnce.set(ad, h); else this.karisimOnce.delete(ad);
      // Ölüm ve vuruş hemen girer (gecikme darbeyi bulandırır); tek seferlik klipler bugünkü hızlı girişte (E.2).
      const w = tek && ad === tek.ad && (ad === 'olum' || ad === 'bitir') ? 1
        : tek ? w0 + (h - w0) * hiz
        : w0 + Math.max(-dogrusal, Math.min(dogrusal, h - w0));
      this.agirlik.set(ad, w);
      e.weight = w;
    }
    if (tek) { const e = this.eylem.get(tek.ad); if (e) e.time = tek.zaman; }
    // Kart 11: klip hızı gerçek hıza bağlı (0,7–1,3×), sıçramasın diye yumuşatılır.
    for (const ad of ['kos', 'solDolas', 'sagDolas', 'yuru'] as Ad[]) {
      const e = this.eylem.get(ad);
      if (!e) continue;
      const h = ad === 'yuru' ? THREE.MathUtils.clamp(o.hiz / DOGAL.yuru, YURU_SINIR[0], YURU_SINIR[1])
        : THREE.MathUtils.clamp(o.hiz / (ad === 'kos' ? DOGAL.kos : DOGAL.dolas), KLIP_HIZ[0], KLIP_HIZ[1]);
      const t0 = this.ts.get(ad) ?? h;
      // Kart 13: yürüyüşte yumuşatma yok (hız ivmeyle zaten sürekli; gecikme hızlanıp yavaşlarken ayak kaydırıyordu, Kart 12 kurt).
      const ts = ad === 'yuru' ? h : t0 + (h - t0) * Math.min(1, dt * 8);
      this.ts.set(ad, ts);
      e.timeScale = ts;
    }
    for (const m of this.malzemeler) m.emissiveIntensity = o.parlama * 0.5;
    this.mixer.update(dt);
    // Kart 11: kafa (ve gövde üstü) gövdeden önce bakılan yöne döner; tek seferlik kliplerde sıfıra söner.
    const basHedef = tek ? 0 : (o.bas ?? 0);
    this.bas += (basHedef - this.bas) * Math.min(1, dt * 12);
    const gEn = this.yuruyor ? BAS.govdeKos : BAS.govdeDur;
    const g = THREE.MathUtils.clamp(this.bas * BAS.govde, -gEn, gEn);
    basDondur(this.govdeUst, g);
    basDondur(this.kafa, THREE.MathUtils.clamp(this.bas - g, -BAS.kafaEn, BAS.kafaEn));
    this.kilicIndir(tek ? 0 : (this.agirlik.get('yuru') ?? 0));
  }

  /** Kart 13 (görsel denetçi, E.7): yürüyüş klibi silahsız; kılıç kol salınımıyla sarkaç gibi oynuyordu. Yürürken bilek,
   * kılıcın ucu öne ve 40° aşağı bakacak biçimde dünyada sabitlenir (w: yürüyüş ağırlığı). */
  private kilicIndir(w: number): void {
    const kl = this.kilic, el = this.el;
    if (!kl || !el || !el.parent || w < 0.01) return;
    el.updateMatrixWorld(true);
    const mq = this.kap.getWorldQuaternion(_p);
    const hedef = new THREE.Vector3(0, -Math.sin(KILIC_EGIM), Math.cos(KILIC_EGIM)).applyQuaternion(mq);
    const o0 = kl.localToWorld(new THREE.Vector3(0, 0, 0)), o1 = kl.localToWorld(new THREE.Vector3(0, 1, 0));
    const simdi = o1.sub(o0).normalize();
    const dq = new THREE.Quaternion().setFromUnitVectors(simdi, simdi.clone().lerp(hedef, w).normalize());
    const ebeveyn = el.parent.getWorldQuaternion(new THREE.Quaternion());
    el.quaternion.copy(ebeveyn.invert().multiply(dq).multiply(el.getWorldQuaternion(new THREE.Quaternion())));
  }
}

const _q = new THREE.Quaternion(), _p = new THREE.Quaternion();
const KILIC_EGIM = THREE.MathUtils.degToRad(40); // Kart 13: yürürken kılıç ucu yataydan aşağı
const YUKARI = new THREE.Vector3(0, 1, 0);
/** Kemiği dünya dikey ekseni etrafında açı kadar döndürür (klipten sonra, ebeveyn uzayına çevrilerek). Kart 11. */
export function basDondur(k: THREE.Object3D | null, aci: number): void {
  if (!k || !k.parent || Math.abs(aci) < 1e-4) return;
  k.parent.updateWorldMatrix(true, false);
  k.parent.getWorldQuaternion(_p);
  _q.setFromAxisAngle(YUKARI, aci);
  // yerel' = P⁻¹ · R · P · yerel
  _q.premultiply(_p.clone().invert()).multiply(_p);
  k.quaternion.premultiply(_q);
}
