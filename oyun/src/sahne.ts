import * as THREE from 'three';
import { ruzgar } from './supheOrtak';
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

  // Kart 05: buraya dek eklenenler sabittir (yurt, duvarlar, kayalar); düşmanlar yalnız bunlara çarpar.
  statikEngeller.length = 0;
  statikEngeller.push(...carpismalar);
  ruzgarBelirtisi(scene, manas);
  return { scene, manas, engeller, carpismalar, otlar, gunes };
}

/**
 * Kart 14 (#91, sinematograf): rüzgâr belirtisi. Oyuncunun çevresinde (3–9 m) rüzgâr yönünde süzülen 40 toz/yaprak
 * noktası; tek çizim çağrısı, gölgesiz. Yön supheOrtak.ts `ruzgar` (kurt kokusuyla aynı kaynak). Kendini çizimden önce
 * günceller (onBeforeRender), bu yüzden ayrı güncelleme çağrısı gerekmez.
 */
function ruzgarBelirtisi(scene: THREE.Scene, oyuncu: THREE.Object3D): void {
  const N = 40;
  // Kendi rastgeleliği: oyunun (ve denemenin) tohumlu Math.random dizisini kaydırmasın.
  let tohum = 0x5eed;
  const rs = () => { tohum = (tohum + 0x6d2b79f5) >>> 0; let t = tohum; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const kon = new Float32Array(N * 3);
  const renk = new Float32Array(N * 4);
  const omur = new Float32Array(N);
  const yas = new Float32Array(N);
  const hiz = new Float32Array(N);
  const taban = new Float32Array(N * 3); // her parçacığın rengi
  const toz = new THREE.Color(0xd8c9a0), yaprak = new THREE.Color(0x9aa052);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(kon, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(renk, 4));
  // Yumuşak yuvarlak nokta.
  const tv = document.createElement('canvas');
  tv.width = tv.height = 32;
  const c = tv.getContext('2d')!;
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ size: 0.25, map: new THREE.CanvasTexture(tv), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
  const noktalar = new THREE.Points(geo, mat);
  noktalar.frustumCulled = false;
  noktalar.name = 'ruzgar';
  noktalar.renderOrder = 5;
  const dogur = (i: number, ilk: boolean) => {
    // Rüzgâr üstü yarıda, oyuncudan 3–9 m uzakta doğar (ilk kurulumda her yerde).
    const p = oyuncu.position;
    let ox = 0, oz = 0;
    for (let d = 0; d < 8; d++) {
      const a = rs() * Math.PI * 2, r = 3 + rs() * 6;
      ox = Math.sin(a) * r; oz = Math.cos(a) * r;
      if (ilk || ox * ruzgar.x + oz * ruzgar.z < 0) break;
    }
    kon[i * 3] = p.x + ox;
    kon[i * 3 + 1] = 0.3 + rs() * 1.5;
    kon[i * 3 + 2] = p.z + oz;
    omur[i] = 3 + rs();
    yas[i] = ilk ? rs() * omur[i] : 0;
    hiz[i] = 2.2 + (rs() - 0.5);
    const r = rs() < 0.25 ? yaprak : toz;
    taban[i * 3] = r.r; taban[i * 3 + 1] = r.g; taban[i * 3 + 2] = r.b;
  };
  for (let i = 0; i < N; i++) dogur(i, true);
  let onceki = -1;
  noktalar.onBeforeRender = () => {
    const simdi = performance.now() / 1000;
    const dt = onceki < 0 ? 0 : Math.min(0.1, simdi - onceki);
    onceki = simdi;
    const p = oyuncu.position;
    for (let i = 0; i < N; i++) {
      yas[i] += dt;
      kon[i * 3] += ruzgar.x * hiz[i] * dt;
      kon[i * 3 + 2] += ruzgar.z * hiz[i] * dt;
      kon[i * 3 + 1] += Math.sin(simdi * 2 + i) * 0.1 * dt;
      const ox = kon[i * 3] - p.x, oz = kon[i * 3 + 2] - p.z;
      if (yas[i] >= omur[i] || ox * ox + oz * oz > 81) dogur(i, false);
      // İlk ve son 0,5 sn solar; saydamlık 0,6–0,8, 0,25 m (sinematograf denetimi: 874×402'de okunsun).
      const s = Math.min(1, yas[i] / 0.5, (omur[i] - yas[i]) / 0.5);
      renk[i * 4] = taban[i * 3]; renk[i * 4 + 1] = taban[i * 3 + 1]; renk[i * 4 + 2] = taban[i * 3 + 2];
      renk[i * 4 + 3] = Math.max(0, s) * (0.6 + 0.2 * ((i * 7) % 3) / 2);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  scene.add(noktalar);
}
