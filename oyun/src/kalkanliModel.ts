// 8.4: kalkanlı mızrakçı (karar #72 gövdesi): yağmacı gövdesi, zeytin yeşili giysi; kalkan ve mızrak kodla (#70).
// Hareketleri kendine ait (Kural E.6): mızraklı yürüyüş, kalkanlı geri adım, tetikte duruş, sarsılma, sendeleme,
// kalkanla itiş, yüzüstü ölüm. Mızrak dürtmesi kodla (sağ kol IK). Görünüş uyarlamadır (kültür danışmanı: bozkırda
// ağır kalkanlı piyade belgeli değil; yuvarlak, dışbükey, deri kaplı kalkan ve demir göbek ikincil kaynakta geçer).
import * as THREE from 'three';
import { ortakYukle, Karistirici, eleTak, ikiKemikIK, type Kaynak } from './bozkirModel';

const KLIP = {
  yuru: 'Armature|Spear_Walk_inplace|baselayer',
  geri: 'Armature|Walk_Backward_with_Sword_Shield|baselayer',
  dur: 'Armature|Sword_and_Shield_Alert_Turn_Left|baselayer',
  sars: 'Armature|Sword_Parry_Backward_5|baselayer',
  sendele: 'Armature|Slap_Reaction|baselayer',
  it: 'Armature|Step_Forward_and_Push|baselayer',
  olum: 'Armature|Dead|baselayer',
};
const DONGU = ['yuru', 'geri'];
const DUR_KARE = 0.05; // tetikte duruş: dönüş klibinin önden bakan ilk karesi
const IT_HAZIR = [0.15, 0.9]; // itiş klibinde hazırlık (sn)
const IT_VUR = 1.45; // omuz verip ittiği an
const SARS = [0, 0.43]; // geri savuşturma: geri sarsılış
const SENDELE = [0.6, 2.4]; // tokat tepkisi: gövde yana burulup geri döner (Kural E.6: yağmacının yüz yumruğu tepkisinden ayrı)
/** Kart 12: ayak izinden ölçülen doğal hızlar (m/sn) ve oynatma sınırı (rig-animasyon). */
const DOGAL_YURU = 1.47, DOGAL_GERI = 1.03;
const YURU_SINIR = [0.5, 1.3] as const;
const BOY = 1.85; // iri gövde

const DERI = new THREE.MeshStandardMaterial({ color: 0x2f2b27, roughness: 0.85 });
const IC_YUZ = new THREE.MeshStandardMaterial({ color: 0x6b5a3e, roughness: 0.9, side: THREE.BackSide }); // iç yüz: hasır/ağaç
const KENAR = new THREE.MeshStandardMaterial({ color: 0x3a2e22, roughness: 0.9 });
const PAS = new THREE.MeshStandardMaterial({ color: 0x7a4a2a, metalness: 0.55, roughness: 0.6 });
const AGAC = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.85 });
const DEMIR = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.3, roughness: 0.45 });

/** Kalkan: yuvarlak (Ø66 cm), dışbükey, deri kaplı; yüzü +Z, merkezi 0'da. */
const KALKAN_R = 0.33;
function kalkanYap(mat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const kure = 0.75, aci = Math.asin(KALKAN_R / kure);
  const yuz = new THREE.SphereGeometry(kure, 28, 6, 0, Math.PI * 2, 0, aci);
  yuz.rotateX(Math.PI / 2);
  yuz.translate(0, 0, -kure * Math.cos(aci));
  const derinlik = kure * (1 - Math.cos(aci));
  const m = new THREE.Mesh(yuz, mat);
  m.castShadow = true;
  g.add(m);
  g.add(new THREE.Mesh(yuz, IC_YUZ));
  const kenar = new THREE.Mesh(new THREE.TorusGeometry(KALKAN_R, 0.016, 5, 32), KENAR);
  kenar.castShadow = true;
  g.add(kenar);
  const gobek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), PAS);
  gobek.rotation.x = Math.PI / 2;
  gobek.position.z = derinlik - 0.01;
  g.add(gobek);
  // Göbeğin arkasında tek tutamak (yumruk onu kavrar) ve üstte askı kayışı.
  const tutamak = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.025), KENAR);
  tutamak.position.set(0, 0, 0.02);
  g.add(tutamak);
  const aski = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.012), KENAR);
  aski.position.set(0, 0.16, 0.03);
  g.add(aski);
  return g;
}

/** Mızrak (2,3 m): kavrama 0'da, uç +Z'de; dipçik −Z. */
const UC_Z = 1.5, DIP_Z = -0.8;
interface Mizrak { g: THREE.Group; uc: THREE.Object3D }
function mizrakYap(): Mizrak {
  const g = new THREE.Group();
  const sap = new THREE.CylinderGeometry(0.02, 0.023, UC_Z - DIP_Z - 0.3, 6);
  sap.rotateX(Math.PI / 2);
  const s = new THREE.Mesh(sap, AGAC);
  s.position.z = (UC_Z - 0.3 + DIP_Z) / 2;
  s.castShadow = true;
  g.add(s);
  // Yaprak biçimli demir temren ve yuvası.
  const yuva = new THREE.CylinderGeometry(0.016, 0.02, 0.1, 6);
  yuva.rotateX(Math.PI / 2);
  const y = new THREE.Mesh(yuva, DEMIR);
  y.position.z = UC_Z - 0.3;
  g.add(y);
  const temren = new THREE.SphereGeometry(1, 8, 6);
  temren.scale(0.04, 0.01, 0.15);
  const t = new THREE.Mesh(temren, DEMIR);
  t.position.z = UC_Z - 0.15;
  t.castShadow = true;
  g.add(t);
  const dip = new THREE.CylinderGeometry(0.02, 0.012, 0.05, 6);
  dip.rotateX(Math.PI / 2);
  const d = new THREE.Mesh(dip, DEMIR);
  d.position.z = DIP_Z;
  g.add(d);
  const uc = new THREE.Object3D();
  uc.position.z = UC_Z;
  g.add(uc);
  return { g, uc };
}

let kaynak: Promise<Kaynak> | null = null;
function yukle(): Promise<Kaynak> {
  kaynak ??= ortakYukle('kalkanli.glb', BOY, KLIP, { sag: true, sol: true });
  return kaynak;
}

export type KalkanliDurum = 'bos' | 'farkEtti' | 'yaklas' | 'bekle' | 'uyari' | 'saldir' | 'toparlan' | 'sarsildi' | 'sendele' | 'olu';

export class KalkanliModel {
  hazir = false;
  /** Mızrak ucu (kızıl parıltı buraya taşınır). */
  readonly ucYeri = new THREE.Object3D();
  /** Kalkan (kırılınca sahneye alınıp düşürülür) ve vuruşta parlayan malzemesi. */
  readonly kalkanMat = DERI.clone();
  readonly kalkan: THREE.Group;
  private k: Karistirici | null = null;
  private yuruyor = false;
  private mizrak: Mizrak | null = null;
  private solKavrama = new THREE.Object3D();
  private sagKavrama = new THREE.Object3D();
  private solKol: THREE.Object3D[] = [];
  private sagKol: THREE.Object3D[] = [];
  private wSol = 0;
  private wSag = 0;
  private yon = new THREE.Vector3(0, 1, 0); // mızrağın yumuşatılmış yönü (kap uzayı)
  private kalkanYon = new THREE.Vector3(0, 0, 1);
  private kayma = 0; // dürtmede mızrağın elde ileri kayışı
  private dusmeY = 9;

  constructor(private kap: THREE.Group, yerTutucu: THREE.Object3D[]) {
    this.kalkanMat.emissive = new THREE.Color(0xffffff);
    this.kalkanMat.emissiveIntensity = 0;
    this.kalkan = kalkanYap(this.kalkanMat);
    this.kalkan.visible = false;
    yukle().then((k) => {
      this.k = new Karistirici(k, kap, yerTutucu, DONGU);
      this.mizrak = mizrakYap();
      this.mizrak.uc.add(this.ucYeri);
      kap.add(this.mizrak.g);
      this.kalkanTak();
      eleTak(this.k.m, 'LeftHand', this.solKavrama, true);
      eleTak(this.k.m, 'RightHand', this.sagKavrama);
      const kol = (on: string) => [`${on}Arm`, `${on}ForeArm`, `${on}Hand`].map((n) => this.k!.m.getObjectByName(n)).filter((b): b is THREE.Object3D => !!b);
      this.solKol = kol('Left');
      this.sagKol = kol('Right');
      this.hazir = true;
    }).catch(() => { /* yer tutucu kalır */ });
  }

  /** Kalkanı (yeniden) sol ele takar. */
  kalkanTak(): void {
    this.kalkan.removeFromParent();
    this.kap.add(this.kalkan);
    this.kalkan.visible = true;
  }

  /**
   * kirmizi: dürtme (kızıl) mı itiş (beyaz) mı; p: uyarı/saldırı/toparlanma oranı (0–1);
   * kalkanYuksek: kalkan önde mi; hiz/geri: yerdeki hareket; donus: dönüş hızı (rad/sn).
   */
  guncelle(dt: number, durum: KalkanliDurum, t: number, o: { kirmizi: boolean; p: number; kalkanYuksek: boolean; hiz: number; geri: boolean; donus: number; sendeleSure: number; parlama: number }): void {
    const k = this.k;
    if (!k) return;
    let hedef = 'yuru';
    let tek: { ad: string; zaman: number; ani?: boolean } | null = null;
    this.yuruyor = this.yuruyor ? o.hiz >= 0.25 : o.hiz > 0.35; // Kart 12: histerezis (rig-animasyon)
    const yuruyor = this.yuruyor;
    const durRu = { ad: 'dur', zaman: DUR_KARE };
    let lunge = 0;
    switch (durum) {
      case 'bos': case 'farkEtti': case 'bekle':
        if (Math.abs(o.donus) > 0.4) hedef = 'yuru'; else tek = durRu;
        break;
      case 'yaklas':
        if (yuruyor) hedef = o.geri ? 'geri' : 'yuru';
        else if (Math.abs(o.donus) > 0.4) hedef = 'yuru';
        else tek = durRu;
        break;
      case 'uyari':
        tek = o.kirmizi ? durRu : { ad: 'it', zaman: IT_HAZIR[0] + (IT_HAZIR[1] - IT_HAZIR[0]) * o.p };
        break;
      case 'saldir':
        if (o.kirmizi) { tek = durRu; lunge = Math.sin(o.p * Math.PI * 0.5) * 0.3; }
        else tek = { ad: 'it', zaman: IT_HAZIR[1] + (IT_VUR - IT_HAZIR[1]) * o.p };
        break;
      case 'toparlan':
        if (o.kirmizi) { tek = durRu; lunge = 0.3 * Math.max(0, 1 - o.p * 3); }
        else tek = o.p < 0.4 ? { ad: 'it', zaman: IT_VUR } : durRu;
        break;
      case 'sarsildi': tek = { ad: 'sars', zaman: SARS[0] + (SARS[1] - SARS[0]) * Math.sin(Math.min(1, o.p) * Math.PI) }; break;
      case 'sendele': tek = { ad: 'sendele', zaman: SENDELE[0] + (SENDELE[1] - SENDELE[0]) * Math.min(1, t / o.sendeleSure) }; break;
      case 'olu': tek = { ad: 'olum', zaman: t, ani: true }; break;
    }
    // Kart 12: klip hızı gerçek hıza bağlı (0,5–1,3×); yerinde dönerken yürüme klibi en alt hızda.
    k.hizAyarla('yuru', THREE.MathUtils.clamp(yuruyor ? o.hiz / DOGAL_YURU : 0, YURU_SINIR[0], YURU_SINIR[1]));
    k.hizAyarla('geri', THREE.MathUtils.clamp(yuruyor ? o.hiz / DOGAL_GERI : 0, YURU_SINIR[0], YURU_SINIR[1]));
    k.guncelle(dt, hedef, tek, o.parlama);
    k.m.position.z += (lunge - k.m.position.z) * Math.min(1, dt * 20);
    this.silahlar(dt, durum, o);
  }

  private silahlar(dt: number, durum: KalkanliDurum, o: { kirmizi: boolean; p: number; kalkanYuksek: boolean }): void {
    const mz = this.mizrak, k = this.k;
    if (!mz || !k || this.solKol.length < 3 || this.sagKol.length < 3) return;
    k.m.updateMatrixWorld(true);
    const yerel = (n: THREE.Object3D) => this.kap.worldToLocal(n.getWorldPosition(new THREE.Vector3()));
    const kalca = yerel(k.m.getObjectByName('Hips') ?? k.m);
    const yumusak = 1 - Math.exp(-12 * dt);
    const olu = durum === 'olu';
    const sendele = durum === 'sendele';
    const it = !o.kirmizi && (durum === 'uyari' || durum === 'saldir' || (durum === 'toparlan' && o.p < 0.4));
    const savas = !olu && !sendele && durum !== 'bos' && durum !== 'farkEtti';

    // Sol el: kalkan göğsün önünde (itişte klip sürer; açıkta yana ve aşağı iner).
    const lz = k.m.position.z;
    const solHedef = o.kalkanYuksek
      ? kalca.clone().add(new THREE.Vector3(0.15, 0.32, 0.4 + lz))
      : kalca.clone().add(new THREE.Vector3(0.36, 0.05, 0.22 + lz));
    this.wSol += ((olu || it ? 0 : 1) - this.wSol) * yumusak;
    if (this.wSol > 0.01) this.elKoy(this.solKol, this.solKavrama, this.kap.localToWorld(solHedef.clone()), this.wSol);

    // Sağ el: savaşta mızrak bel hizasında yatay; kızıl uyarıda geri çekilir, saldırıda ileri dürtülür.
    let ileri = 0.22;
    let sagX = -0.3, sagY = 0.14; // kalkan kenarından en az 5 cm dışarıda
    if (o.kirmizi && durum === 'uyari') { sagX = -0.3; sagY = 0.14 + 0.31 * Math.min(1, o.p * 3); } // omuz üstü
    if (o.kirmizi && durum === 'saldir') sagX = -0.36;
    if (it) { sagX = -0.3; sagY = 0.1; ileri = 0.1; } // itişte mızrak kalçada dik
    if (o.kirmizi && durum === 'uyari') ileri = 0.22 - 0.32 * o.p;
    else if (o.kirmizi && durum === 'saldir') ileri = -0.1 + 0.72 * Math.sin(o.p * Math.PI * 0.5);
    else if (o.kirmizi && durum === 'toparlan') ileri = 0.62 - 0.4 * Math.min(1, o.p * 2);
    const sagHedef = kalca.clone().add(new THREE.Vector3(sagX, sagY, ileri + lz));
    this.wSag += ((savas ? 1 : 0) - this.wSag) * yumusak;
    if (this.wSag > 0.01) this.elKoy(this.sagKol, this.sagKavrama, this.kap.localToWorld(sagHedef), this.wSag);
    const kaymaHedef = o.kirmizi && durum === 'saldir' ? 0.35 * o.p : o.kirmizi && durum === 'toparlan' ? 0.35 * (1 - Math.min(1, o.p * 2)) : 0;
    this.kayma += (kaymaHedef - this.kayma) * Math.min(1, dt * 25);

    // Mızrak yönü: savaşta ileri (hafif yukarı), boşta dik (ucu yukarı), sendelerken ucu yere sarkar.
    k.m.updateMatrixWorld(true);
    const kabza = yerel(this.sagKavrama);
    const durt = o.kirmizi && (durum === 'saldir' || durum === 'uyari');
    // Ucu kalkanın üstünden görünsün diye savaşta hafif yukarı kalkık; dürterken yataya iner.
    const kizilUyari = o.kirmizi && durum === 'uyari';
    const hedefYon = it ? new THREE.Vector3(0, 1, 0.25) : kizilUyari ? new THREE.Vector3(-0.08, 0.15, 1) : savas ? new THREE.Vector3(-0.04, durt ? 0.06 : 0.3, 1) : sendele ? new THREE.Vector3(-0.15, 0.9, -0.35) : new THREE.Vector3(0, 1, 0.12);
    if (olu) {
      // Elden bırakılır: gövdenin sağına, yere açılı yatar (başa değmez).
      hedefYon.set(-0.95, 0, 0.3);
      kabza.x -= 0.4;
      kabza.y = Math.max(0.03, Math.min(kabza.y, this.dusmeY));
      this.dusmeY = Math.max(0.03, this.dusmeY - dt * 2.5);
    } else this.dusmeY = 9;
    this.yon.lerp(hedefYon.normalize(), 1 - Math.exp(-(olu ? 5 : 10) * dt)).normalize();
    mz.g.position.copy(kabza).addScaledVector(this.yon, this.kayma);
    // Dipçik toprağa girmesin: gerekirse mızrak elde yukarı kayar.
    const dipY = mz.g.position.y + this.yon.y * DIP_Z;
    if (!olu && dipY < 0.02 && this.yon.y > 0.1) mz.g.position.addScaledVector(this.yon, (0.02 - dipY) / this.yon.y);
    mz.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.yon);

    // Kalkan: yüzü ileri ve biraz sola dönük, merkezi sol yumruğun önünde; ölünce yere yatar.
    if (this.kalkan.parent !== this.kap) return;
    const sol = yerel(this.solKavrama);
    const kYon = olu ? new THREE.Vector3(0, 1, 0.05) : o.kalkanYuksek && !sendele ? new THREE.Vector3(0.22, 0, 1) : new THREE.Vector3(0.9, -0.35, 0.5);
    this.kalkanYon.lerp(kYon.normalize(), 1 - Math.exp(-8 * dt)).normalize();
    const merkez = sol.addScaledVector(this.kalkanYon, -0.01); // yumruk göbeğin arkasındaki tutamakta
    if (olu) merkez.y = Math.max(0.1, Math.min(merkez.y, this.dusmeY + 0.07));
    this.kalkan.position.copy(merkez);
    const yukari = Math.abs(this.kalkanYon.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const x = new THREE.Vector3().crossVectors(yukari, this.kalkanYon).normalize();
    const y = new THREE.Vector3().crossVectors(this.kalkanYon, x);
    this.kalkan.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, this.kalkanYon));
  }

  private elKoy(kol: THREE.Object3D[], kavrama: THREE.Object3D, hedef: THREE.Vector3, w: number): void {
    for (let i = 0; i < 2; i++) {
      const g = kavrama.getWorldPosition(new THREE.Vector3());
      const bilek = kol[2].getWorldPosition(new THREE.Vector3());
      const ist = g.clone().lerp(hedef, w);
      ikiKemikIK(kol[0], kol[1], kol[2], ist.sub(g.sub(bilek)));
    }
  }
}
