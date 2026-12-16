import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { efekt } from '../../efektler';
import { statikEngeller } from '../../carpisma';
import type { Carpisma, OtAlani, Sahne } from '../../sahne';
import { RENK } from '../../sahne';
import { ALANLAR, GIZLI_YERLER, KAYIT_NOKTALARI, SINIR, YOL, YOL_YARI_EN, icinde, zeminY } from './harita';

/**
 * Kart 17: Sarı-Bel Parça 1 sahnesi (bloklarla: basit şekiller + var olan dokular ve 4 kaya modeli; yeni model yok).
 * Işık ve sis sayıları sinematografın (4a geç yaz, bulutlu): plan §6.
 */
export const ISIK = {
  arka: 0xb8c4cc,
  sis: { renk: 0xb8c4cc, yakin: 28, uzak: 95 },
  gok: { ust: 0xcfd8e0, alt: 0x5a4a34, guc: 1.2 },
  gunes: { renk: 0xfff0d8, guc: 1.5, ofset: new THREE.Vector3(-12, 20, -13) }, // ~50° yükseklik, kuzeybatıdan
  ortam: 0.35, // envMap (goegap) gücü
  kar: 0xd8e0e6,
} as const;

/** Parça 1 ot öbekleri (uzun ot: gizlenme; savaş tasarımcısı yerleşimi). */
export const OTLAR: OtAlani[] = [
  { x1: -26, x2: -14, z1: 18, z2: 28, uzun: true },
  { x1: -8, x2: 14, z1: 10, z2: 28, uzun: true },
  { x1: 18, x2: 30, z1: 20, z2: 32, uzun: true },
];
/** Kayalar: [x, z, yükseklik, model, çarpışma r]. Çayırda 3 kaya; kıvrımlarda ≤1,2 m siper (yol çizgisinden ≥3 m). */
const KAYALAR: [number, number, number, number, number][] = [
  [-31, 12, 2.2, 1, 1.6], // Gİ1 siperi
  [22, 12, 1.6, 2, 1.3],
  [-16, 4, 1.3, 3, 1.1],
  [48.3, -15.5, 1.1, 0, 0.9], // kıvrım 1 siperi
  [-8.3, -28, 1.1, 0, 0.9], // kıvrım 2 siperi
];
/** Yürünemez yamaçta süs kayaları (çarpışmasız; yol dışında). */
const SUS_KAYALAR: [number, number, number, number][] = [
  [20, -16, 2.6, 1], [22, -28, 2.2, 2], [30, -28, 1.8, 3], [-14, -12, 3, 1], [58, -20, 3.4, 2], [-16, -40, 3.2, 3],
  [62, -42, 4, 1], [36, 0.5, 2, 3],
];
const KAYA_DOSYA = ['kaya-orta-1.glb', 'kaya-buyuk-1.glb', 'kaya-buyuk-2.glb', 'cakil-kumesi.glb'];

const taban = import.meta.env.BASE_URL;

function doku(ad: string, tekrar: number): THREE.Texture {
  const t = new THREE.TextureLoader().load(`${taban}dokular/saribel/${ad}_renk.webp`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(tekrar, tekrar);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Zemin: 1,5 m ızgaralı tek ağ (teknik sanatçı), köşe y = zeminY; tek doku (kuru çayır) + köşe rengi (çayır/kaya/toprak/kar). */
function zeminAgi(): THREE.Mesh {
  const ADIM = 1.5;
  const nx = Math.floor((SINIR.x2 - SINIR.x1) / ADIM), nz = Math.floor((SINIR.z2 - SINIR.z1) / ADIM);
  const geo = new THREE.PlaneGeometry(nx * ADIM, nz * ADIM, nx, nz);
  geo.rotateX(-Math.PI / 2);
  geo.translate(SINIR.x1 + (nx * ADIM) / 2, 0, SINIR.z1 + (nz * ADIM) / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, zeminY(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const renk = new Float32Array(pos.count * 3);
  const c = new THREE.Color(), cayir = new THREE.Color(0xa7a777), kaya = new THREE.Color(0x8a8378), toprak = new THREE.Color(0xa08a68), kar = new THREE.Color(ISIK.kar);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    uv.setXY(i, x / 6, z / 6);
    const dik = 1 - nor.getY(i); // 0 düz, ~0,35 dik yamaç
    c.copy(cayir).lerp(kaya, THREE.MathUtils.smoothstep(dik, 0.08, 0.3));
    // Kıvrım cepleri ve yol kenarı toprak (şerit tırtığını yumuşatır).
    if (icinde(x, z, -0.8) && y > 0.3) c.lerp(toprak, 0.75);
    // Kar lekeleri: kuzeye bakan (normal −z) yüksek yamaçlarda, kenarı yumuşak (sinematograf).
    const kuzey = -nor.getZ(i);
    const k = THREE.MathUtils.smoothstep(kuzey, 0.25, 0.5) * THREE.MathUtils.smoothstep(y, 16, 22) * (0.5 + 0.5 * Math.sin(x * 0.37 + z * 0.29));
    c.lerp(kar, THREE.MathUtils.clamp(k, 0, 0.9));
    renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
  const mat = new THREE.MeshStandardMaterial({ map: doku('kuru-cayir', 1), vertexColors: true, roughness: 1, envMapIntensity: 0.2 });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.name = 'zemin';
  return m;
}

/** Yol şeritleri (toprak patika dokusu): düz parçalar; kıvrım cepleri zeminin köşe renginde. */
function yolAgi(): THREE.Mesh {
  const parcalar: [number, number][] = [[0, 3], [3, 4], [6, 7], [9, 11]]; // YOL düğüm aralıkları
  const kon: number[] = [], uvs: number[] = [], idx: number[] = [];
  let taban = 0;
  for (const [a, b] of parcalar) {
    const nok: { x: number; z: number }[] = [];
    for (let i = a; i < b; i++) {
      const p = YOL[i], q = YOL[i + 1];
      const L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(L);
      for (let k = 0; k < n; k++) nok.push({ x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n });
    }
    nok.push(YOL[b]);
    let s = 0;
    for (let k = 0; k < nok.length; k++) {
      const o = nok[Math.max(0, k - 1)], s2 = nok[Math.min(nok.length - 1, k + 1)];
      let tx = s2.x - o.x, tz = s2.z - o.z;
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl; tz /= tl;
      if (k > 0) s += Math.hypot(nok[k].x - nok[k - 1].x, nok[k].z - nok[k - 1].z);
      for (const yan of [-1, 1]) {
        const x = nok[k].x - tz * YOL_YARI_EN * yan, z = nok[k].z + tx * YOL_YARI_EN * yan;
        kon.push(x, zeminY(x, z) + 0.05, z);
        uvs.push(yan < 0 ? 0 : 1, s / 5);
      }
      if (k > 0) { const i0 = taban + (k - 1) * 2; idx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); } // yüz yukarı
    }
    taban += nok.length * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(kon, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const t = doku('toprak-patika', 1);
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.name = 'yol';
  return m;
}

/** Uzak dağlar: düşük çokgen, sis dışı (fog:false), önde koyu arkada açık; kuzey yüzlerin üstünde kar. */
function uzakDaglar(): THREE.Mesh {
  const geos: THREE.BufferGeometry[] = [];
  const c = new THREE.Color(), sisRengi = new THREE.Color(ISIK.sis.renk);
  let tohum = 11;
  const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  const dizi: [number, number, number, number, number][] = [ // açı (rad, 0 = kuzey), uzaklık, yükseklik, yarıçap, katman
    [-0.9, 170, 55, 60, 0], [-0.4, 200, 75, 70, 1], [0.05, 160, 60, 55, 0], [0.45, 210, 85, 80, 1], [0.9, 175, 50, 60, 0],
    [1.3, 220, 70, 75, 1], [-1.35, 215, 65, 70, 1], [0.25, 240, 95, 90, 1], [-0.15, 230, 80, 75, 1], [1.8, 200, 45, 60, 0], [-1.8, 190, 45, 60, 0],
  ];
  for (const [aci, uzak, yuk, r, katman] of dizi) {
    const g = new THREE.ConeGeometry(r, yuk, 9, 3).toNonIndexed();
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const yv = p.getY(i);
      if (yv < yuk / 2 - 1) { p.setX(i, p.getX(i) * (0.8 + rnd() * 0.4)); p.setZ(i, p.getZ(i) * (0.8 + rnd() * 0.4)); p.setY(i, yv + (rnd() - 0.5) * yuk * 0.15); }
    }
    g.translate(Math.sin(aci) * uzak, yuk / 2 - 18, -Math.cos(aci) * uzak);
    g.computeVertexNormals();
    const n = g.attributes.normal as THREE.BufferAttribute;
    const renk = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      c.setHex(katman ? 0x8e99a1 : 0x76818a).lerp(sisRengi, 0.2);
      const ust = (p.getY(i) + 18) / yuk;
      if (ust > 0.72 && -n.getZ(i) + n.getY(i) * 0.3 > 0.15) c.lerp(new THREE.Color(0xc9d1d6), Math.min(0.85, (ust - 0.72) * 3));
      renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    g.deleteAttribute('uv');
    geos.push(g);
  }
  // Birleştirilmiş tek ağ: tek çizim çağrısı.
  const say = geos.reduce((t, g) => t + g.attributes.position.count, 0);
  const kon = new Float32Array(say * 3), nor = new Float32Array(say * 3), rk = new Float32Array(say * 3);
  let o = 0;
  for (const g of geos) {
    kon.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    rk.set(g.attributes.color.array as Float32Array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(kon, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(rk, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, flatShading: true }));
  m.name = 'uzak dağlar';
  return m;
}

/** Ot öbekleri (deneme alanındaki otla aynı yöntem): alan başına tek çizim çağrısı, yükseltiye oturur. */
function otlar(sahne: THREE.Scene): void {
  const otGeo = new THREE.ConeGeometry(0.05, 1, 3, 1, true); // tabansız: üçgen yarıya iner (teknik sanatçı)
  otGeo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x9aa052, roughness: 1, envMapIntensity: 0.2 });
  let tohum = 7;
  const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  for (const o of OTLAR) {
    const adet = Math.round((o.x2 - o.x1) * (o.z2 - o.z1) * 40);
    const ot = new THREE.InstancedMesh(otGeo, mat, adet);
    const m = new THREE.Object3D();
    const renk = new THREE.Color();
    for (let i = 0; i < adet; i++) {
      const x = o.x1 + rnd() * (o.x2 - o.x1), z = o.z1 + rnd() * (o.z2 - o.z1);
      m.position.set(x, zeminY(x, z), z);
      m.rotation.set((rnd() - 0.5) * 0.4, rnd() * Math.PI, (rnd() - 0.5) * 0.4);
      m.scale.set(1, 0.85 + rnd() * 0.45, 1);
      m.updateMatrix();
      ot.setMatrixAt(i, m.matrix);
      ot.setColorAt(i, renk.setHSL(0.15 + rnd() * 0.05, 0.3, 0.4 + rnd() * 0.12));
    }
    ot.receiveShadow = true;
    ot.name = 'ot';
    sahne.add(ot);
  }
}

/** Kayalar: modeller yüklenince yerine oturur; yüklenmezse yer tutucu taş kalır (çarpışma baştan vardır). */
function kayalar(sahne: THREE.Scene, engeller: THREE.Object3D[]): void {
  const yer = new THREE.MeshStandardMaterial({ color: 0x8f877c, roughness: 1, envMapIntensity: 0.2 });
  const kurulan: { grup: THREE.Group; boy: number; model: number; r: number }[] = [];
  const kur = (x: number, z: number, boy: number, model: number, engel: boolean, sus: boolean, r = Infinity): void => {
    const g = new THREE.Group();
    g.position.set(x, zeminY(x, z) - 0.15 - (sus ? boy * 0.3 : 0), z); // süs kayası yamaçta gömülü dursun
    g.rotation.y = (x * 13.7 + z * 7.1) % (Math.PI * 2);
    const yt = new THREE.Mesh(new THREE.DodecahedronGeometry(boy * 0.6), yer);
    yt.position.y = boy * 0.4;
    yt.castShadow = yt.receiveShadow = true;
    g.add(yt);
    sahne.add(g);
    if (engel) engeller.push(yt); // kamera ışını yalnız ağa çarpar (özyinelemesiz): görünmez yer tutucu vekil olur
    kurulan.push({ grup: g, boy, model, r });
  };
  for (const [x, z, boy, model, r] of KAYALAR) kur(x, z, boy, model, true, false, r);
  for (const [x, z, boy, model] of SUS_KAYALAR) kur(x, z, boy, model, true, true, boy * 0.6); // kamera içinden geçmesin (sinematograf)
  const y = new GLTFLoader();
  y.setMeshoptDecoder(MeshoptDecoder);
  KAYA_DOSYA.forEach((dosya, mi) => {
    y.load(`${taban}modeller/kayalar/${dosya}`, (gltf) => {
      const kaynak = gltf.scene;
      const kutu = new THREE.Box3().setFromObject(kaynak);
      const boyut = kutu.getSize(new THREE.Vector3());
      kaynak.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) { m.castShadow = m.receiveShadow = true; (m.material as THREE.MeshStandardMaterial).envMapIntensity = 0.3; }
      });
      for (const k of kurulan) {
        if (k.model !== mi) continue;
        const kopya = kaynak.clone();
        // Çarpışmalı kayada taban, çarpışma dairesini aşmaz (oyuncu görünen kayanın içinde durmasın).
        const olcek = Math.min(k.boy / Math.max(0.01, boyut.y), (2.1 * k.r) / Math.max(0.01, boyut.x, boyut.z));
        kopya.scale.setScalar(olcek);
        kopya.position.set(-(kutu.min.x + boyut.x / 2) * olcek, -kutu.min.y * olcek, -(kutu.min.z + boyut.z / 2) * olcek);
        const yt = k.grup.children[0] as THREE.Mesh;
        yt.visible = false;
        k.grup.add(kopya);
      }
    }, undefined, () => { /* yer tutucu taş kalır */ });
  });
}

/** Kayıt noktası işareti (taş yığını + keçe bayrak; yer tutucu) ve gizli yer pırıltısı. */
function isaretler(sahne: THREE.Scene): THREE.Object3D[] {
  const tas = new THREE.MeshStandardMaterial({ color: 0x9a9184, roughness: 1 });
  const bayrak = new THREE.MeshStandardMaterial({ color: RENK.sirdak, roughness: 0.9, side: THREE.DoubleSide });
  for (const k of Object.values(KAYIT_NOKTALARI)) {
    const g = new THREE.Group();
    const x = k.x + 3, z = k.z - 3;
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 - i * 0.12), tas);
      t.position.y = 0.3 + i * 0.5;
      t.castShadow = true;
      g.add(t);
    }
    const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 5), tas);
    direk.position.y = 1.4;
    const bez = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.35), bayrak);
    bez.position.set(0.3, 2.3, 0);
    g.add(direk, bez);
    g.position.set(x, zeminY(x, z), z);
    sahne.add(g);
  }
  const pirilti: THREE.Object3D[] = [];
  const mat = new THREE.MeshBasicMaterial({ color: 0xf2d37a, transparent: true, opacity: 0.85 });
  for (const g of GIZLI_YERLER) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), mat);
    m.position.set(g.x, zeminY(g.x, g.z) + 0.6, g.z);
    m.name = g.ad;
    sahne.add(m);
    pirilti.push(m);
  }
  return pirilti;
}

export interface SaribelSahne extends Sahne {
  /** Gizli yer pırıltıları (bulununca gizlenir). */
  pirilti: THREE.Object3D[];
  /** Ortam haritası (envMap): çizici gerekir, açılışta main.ts çağırır. */
  ortamKur(cizer: THREE.WebGLRenderer): void;
}

export function saribelSahneKur(): SaribelSahne {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(ISIK.arka);
  scene.fog = new THREE.Fog(ISIK.sis.renk, ISIK.sis.yakin, ISIK.sis.uzak);
  const gok = new THREE.HemisphereLight(ISIK.gok.ust, ISIK.gok.alt, ISIK.gok.guc);
  const gunes = new THREE.DirectionalLight(ISIK.gunes.renk, ISIK.gunes.guc);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(1024, 1024);
  gunes.shadow.radius = 4;
  gunes.shadow.bias = -0.0005;
  gunes.shadow.normalBias = 0.03;
  Object.assign(gunes.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 });
  scene.add(gok, gunes, gunes.target);

  scene.add(zeminAgi(), yolAgi(), uzakDaglar());
  const engeller: THREE.Object3D[] = [];
  const carpismalar: Carpisma[] = [];
  for (const [x, z, , , r] of KAYALAR) carpismalar.push({ tur: 'daire', x, z, r });
  kayalar(scene, engeller);
  otlar(scene);
  const pirilti = isaretler(scene);

  // Manas (yer tutucu kapsül; model yüklenince ManasModel değiştirir), deneme alanındakiyle aynı.
  const manas = new THREE.Group();
  const govde = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.1, 6, 16), new THREE.MeshStandardMaterial({ color: RENK.manasBeyaz, roughness: 0.8 }));
  govde.position.y = 0.9;
  const kusak = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 16), new THREE.MeshStandardMaterial({ color: RENK.manasAltin, roughness: 0.4, metalness: 0.6 }));
  kusak.position.y = 0.95;
  for (const p of [govde, kusak]) { p.castShadow = true; manas.add(p); }
  scene.add(manas);

  statikEngeller.length = 0;
  statikEngeller.push(...carpismalar);
  efekt.kur(scene);
  efekt.ruzgarTozuKur(scene, manas);

  return {
    scene, manas, engeller, carpismalar, otlar: OTLAR, gunes, pirilti,
    ortamKur(cizer) {
      new HDRLoader().load(`${taban}gokyuzu/goegap_1k.hdr`, (t) => {
        t.mapping = THREE.EquirectangularReflectionMapping;
        const pm = new THREE.PMREMGenerator(cizer);
        scene.environment = pm.fromEquirectangular(t).texture;
        scene.environmentIntensity = ISIK.ortam;
        t.dispose();
        pm.dispose();
      }, undefined, () => { /* ortam haritası yoksa ışık yeter */ });
    },
  };
}

export { ALANLAR };
