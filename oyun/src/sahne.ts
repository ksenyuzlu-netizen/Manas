import * as THREE from 'three';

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

export interface Sahne {
  scene: THREE.Scene;
  manas: THREE.Group;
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
  scene.add(gok, gunes);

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

  return { scene, manas };
}
