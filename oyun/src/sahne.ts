import * as THREE from 'three';
import { efekt } from './efektler';
import { statikEngeller } from './carpisma';

// Deneme sahnesi: Talas paleti (Karar #35). Gerçek modeller Aşama 8'de gelecek.
export const RENK = {
  gok: 0x6fa3d8,
  bozkir: 0xc9a85a,
  cayir: 0x7e9a4e,
  keçe: 0xe8dcc2,
  sirdak: 0xa8322a,
  manasBeyaz: 0xf4f1ea,
  manasAltin: 0xc9a23a,
} as const;

/** Yürürken çarpılan şekiller (yukarıdan bakış, 2B). */
export type Carpisma =
  | { tur: 'daire'; x: number; z: number; r: number }
  | { tur: 'kutu'; x1: number; x2: number; z1: number; z2: number };

export interface OtAlani { x1: number; x2: number; z1: number; z2: number; uzun: boolean }

export interface Sahne {
  scene: THREE.Scene;
  manas: THREE.Group;
  /** Kameranın içinden geçmemesi gereken nesneler (Adım 7.1). */
  engeller: THREE.Object3D[];
  carpismalar: Carpisma[];
  /** 7.5b: ot alanları (uzun: çömelir; kısa: yüz üstü uzanır, 8.3); içinde oyuncu kendiliğinden eğilir (4.1). */
  otlar: OtAlani[];
  /** Güneş gölgesi oyuncuyu izler (geniş alanda gölge kalitesi düşmesin). */
  gunes: THREE.DirectionalLight;
}

export function sahneKur(): Sahne {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(RENK.gok);
  scene.fog = new THREE.Fog(0xcfe3f2, 30, 120);

  const gok = new THREE.HemisphereLight(0xdfe9ff, 0x4a3a28, 1.2);
  const gunes = new THREE.DirectionalLight(0xfff1d6, 2.6);
  gunes.position.set(10, 14, 6);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(1024, 1024);
  Object.assign(gunes.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 });
  scene.add(gok, gunes, gunes.target);

  const zemin = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: RENK.cayir, roughness: 0.95 }),
  );
  zemin.rotation.x = -Math.PI / 2;
  zemin.receiveShadow = true;
  scene.add(zemin);

  // Yurt (yer tutucu)
  const yurt = new THREE.Group();
  const keçe = new THREE.MeshStandardMaterial({ color: RENK.keçe, roughness: 0.9 });
  const duvar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.4, 28), keçe);
  duvar.position.y = 0.7;
  const kubbe = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.25, 28), keçe);
  kubbe.position.y = 2.02;
  const kusak = new THREE.Mesh(
    new THREE.CylinderGeometry(2.23, 2.23, 0.3, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: RENK.sirdak, roughness: 0.9 }),
  );
  kusak.position.y = 1.15;
  for (const p of [duvar, kubbe, kusak]) { p.castShadow = p.receiveShadow = true; yurt.add(p); }
  yurt.position.set(-5, 0, -4);
  scene.add(yurt);
  const engeller: THREE.Object3D[] = [duvar, kubbe];
  const carpismalar: Carpisma[] = [{ tur: 'daire', x: -5, z: -4, r: 2.25 }];

  // Adım 7.1 deneme alanı: duvarlar, dar geçit, büyük kayalar (kamera çarpışması için).
  const kerpic = new THREE.MeshStandardMaterial({ color: 0xb59a72, roughness: 0.95 });
  const duvarKur = (x: number, z: number, en: number, boy: number, yuk = 3): void => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(en, yuk, boy), kerpic);
    m.position.set(x, yuk / 2, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    engeller.push(m);
    carpismalar.push({ tur: 'kutu', x1: x - en / 2, x2: x + en / 2, z1: z - boy / 2, z2: z + boy / 2 });
  };
  duvarKur(6, -2, 0.6, 8); // uzun duvar: yanında yürü, kamerayı duvara sürt
  duvarKur(4.3, 2.3, 4, 0.6); // köşe oluşturur (denetim: başlangıçta ekranı kapatmasın diye kısaltıldı)
  duvarKur(-0.95, -14, 0.6, 8); // dar geçit (içi 1,3 m)
  duvarKur(0.95, -14, 0.6, 8);
  duvarKur(0, -18.3, 2.5, 0.6, 3.6); // geçidin sonu: çıkmaz
  const kaya = new THREE.MeshStandardMaterial({ color: 0xa39d92, roughness: 1 });
  for (const [x, z, r] of [[7, -10, 1.6], [-9, 5, 1.4], [9, 7, 2]] as const) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r), kaya);
    m.position.set(x, r * 0.7, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    engeller.push(m);
    carpismalar.push({ tur: 'daire', x, z, r: r * 0.9 });
  }

  // Manas (yer tutucu kapsül: beyaz + altın kuşak, ~7,5 baş oranında 1,8 m)
  const manas = new THREE.Group();
  const govde = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 1.1, 6, 16),
    new THREE.MeshStandardMaterial({ color: RENK.manasBeyaz, roughness: 0.8 }),
  );
  govde.position.y = 0.9;
  const kusakM = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: RENK.manasAltin, roughness: 0.4, metalness: 0.6 }),
  );
  kusakM.position.y = 0.95;
  for (const p of [govde, kusakM]) { p.castShadow = true; manas.add(p); }
  scene.add(manas);

  // Ölçek hissi için bozkırda taşlar
  const tas = new THREE.MeshStandardMaterial({ color: 0x8a8780, roughness: 1 });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r = 12 + ((i * 7) % 20);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + (i % 5) * 0.15), tas);
    m.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
    m.castShadow = true;
    scene.add(m);
  }

  // Adım 7.5b: uzun ot tarlası; 8.3: yanında kısa çim (yüz üstü sürünülür). Alan başına tek çizim çağrısı.
  const otlar: OtAlani[] = [{ x1: 9, x2: 15, z1: -6, z2: 2, uzun: true }, { x1: 11.2, x2: 15, z1: 2.5, z2: 8, uzun: false }];
  const otGeo = new THREE.ConeGeometry(0.05, 1, 3);
  otGeo.translate(0, 0.5, 0);
  for (const o of otlar) {
    const adet = Math.round((o.x2 - o.x1) * (o.z2 - o.z1) * (o.uzun ? 45 : 70));
    const ot = new THREE.InstancedMesh(otGeo, new THREE.MeshStandardMaterial({ color: 0x9aa052, roughness: 1 }), adet);
    const m = new THREE.Object3D();
    const renk = new THREE.Color();
    let tohum = 7;
    const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < adet; i++) {
      m.position.set(o.x1 + rnd() * (o.x2 - o.x1), 0, o.z1 + rnd() * (o.z2 - o.z1));
      m.rotation.set((rnd() - 0.5) * 0.4, rnd() * Math.PI, (rnd() - 0.5) * 0.4);
      m.scale.set(o.uzun ? 1 : 1.3, (0.85 + rnd() * 0.45) * (o.uzun ? 1 : 0.32), o.uzun ? 1 : 1.3);
      m.updateMatrix();
      ot.setMatrixAt(i, m.matrix);
      ot.setColorAt(i, renk.setHSL(0.17 + rnd() * 0.05, 0.35, 0.38 + rnd() * 0.12));
    }
    ot.receiveShadow = true;
    scene.add(ot);
  }

  // Kart 15: kamp ateşi (deneme alanında yoktu; yurdun yanına): taş halka + 3 odun, alev ve duman efekt düzeninden.
  const kampX = -7.6, kampZ = -0.6;
  efekt.kendiRastgele(() => { // efekt nesneleri tohumlu Math.random dizisini kaydırmasın
    const kampTas = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.13, 5, 9), kaya);
    kampTas.rotation.x = -Math.PI / 2;
    kampTas.position.set(kampX, 0.08, kampZ);
    scene.add(kampTas);
    const odunMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 1, emissive: 0x5a1a04, emissiveIntensity: 0.6 });
    const odunGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.8, 6);
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(odunGeo, odunMat);
      o.position.set(kampX, 0.14, kampZ);
      o.rotation.set(Math.PI / 2 - 0.25, (i / 3) * Math.PI, 0, 'YXZ');
      scene.add(o);
    }
  });
  carpismalar.push({ tur: 'daire', x: kampX, z: kampZ, r: 0.55 });

  // Kart 05: buraya dek eklenenler sabittir (yurt, duvarlar, kayalar); düşmanlar yalnız bunlara çarpar.
  statikEngeller.length = 0;
  statikEngeller.push(...carpismalar);
  // Kart 15: ortak efekt düzeni; Kart 14 rüzgâr tozu oraya taşındı (görünüş aynı).
  efekt.kur(scene);
  efekt.ruzgarTozuKur(scene, manas);
  efekt.atesEkle(kampX, 0.05, kampZ, 'kamp');
  return { scene, manas, engeller, carpismalar, otlar, gunes };
}
