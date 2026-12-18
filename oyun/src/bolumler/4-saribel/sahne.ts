import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { efekt } from '../../efektler';
import { statikEngeller } from '../../carpisma';
import type { Carpisma, OtAlani, Sahne } from '../../sahne';
import { RENK } from '../../sahne';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Nokta3 } from './harita';
import {
  ARENA, ARENA_YOLU, KATIR_CIZGISI, KEMIK_BOGAZI,
  ALANLAR, BAKIS, BAKIS_MERKEZ, BALBALLAR, BALBAL_DUZLUGU, DERE, DERE_DUZLUGU, DKD, GIZLI_YERLER, KAYIT_NOKTALARI, SINIR, SIRT, YOL, YOL_YARI_EN, icinde, zeminY,
} from './harita';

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
/** Kart 18 (sinematograf): 4b bakış noktası ve sırt: aynı bulutlu hava, uzağa doğru hafif açılma. Geçiş 1,8 sn. */
export const ISIK_4B = {
  arka: 0xc4ced6,
  sis: { renk: 0xc4ced6, yakin: 40, uzak: 150 },
  gok: { ust: 0xd6dee6, alt: 0x5a4a34, guc: 1.3 },
  gunes: { guc: 1.6 },
} as const;
/**
 * Kart 19 (sinematograf): 4c Malgun arenası: öğle, sert ışık (güneş ~60°, güneyden 30° batıya: duvar yüzü aydınlık,
 * Malgun'un gölgesi duvara varmaz), sıcak sis 60–200 m. Kenar ışığı kuzeydoğudan, gölgesiz (yalnız 4c'de güç > 0).
 * Sayılar deneyimden, doğrulanmadı; 874×402 görüntüyle denendi.
 */
export const ISIK_4C = {
  arka: 0xe8d9b0,
  sis: { renk: 0xe8d9b0, yakin: 60, uzak: 200 },
  gok: { ust: 0xc8d8ec, alt: 0x8c7a4c, guc: 0.8 },
  gunes: { renk: 0xfff4dc, guc: 2.2, ofset: new THREE.Vector3(-5.8, 20, 10) },
  kenar: { renk: 0xbfd4ff, guc: 0.5, ofset: new THREE.Vector3(4, 14, -16) },
} as const;
export const ISIK_GECIS = 1.8;

/** Parça 1 ot öbekleri (uzun ot: gizlenme; savaş tasarımcısı yerleşimi). */
const OTLAR1: OtAlani[] = [
  { x1: -26, x2: -14, z1: 18, z2: 28, uzun: true },
  { x1: -8, x2: 14, z1: 10, z2: 28, uzun: true },
  { x1: 18, x2: 30, z1: 20, z2: 32, uzun: true },
];
/** Kart 18: Parça 2 otlu dere (gizlenme; kurtlar güney kenarda, oyuncu kuzey kenardan geçer). */
const OTLAR2: OtAlani[] = [
  { x1: 101, x2: 127, z1: -34, z2: -23, uzun: true },
  { x1: 108, x2: 124, z1: -23, z2: -18, uzun: true },
];
/** Gizlenme alanları (oyuncu okur; iki parçanınki birlikte, veri). */
export const OTLAR: OtAlani[] = [...OTLAR1, ...OTLAR2];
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
/** Kart 18: Parça 2 süs kayaları (çarpışmasız; bakış noktasının görüş çizgisinden ≥6 m; Gİ3 kovuğunu çevreleyenler dahil). [x, z, boy, model, kamera engeli] */
export const SUS_KAYALAR2: [number, number, number, number, boolean][] = [
  [108, -58.5, 2.4, 1, true], [130, -60, 3, 2, true], [96, -45, 2, 3, true],
  [106, -38, 2.5, 1, true], [122, -38.5, 2.2, 2, true], [98, -20, 2.8, 3, true],
  [136.8, -21, 2.6, 2, true], [134.2, -23.6, 2.2, 1, true], [134.4, -18.4, 2.3, 3, true], // Gİ3 kovuğu
  [146, -55, 3, 2, true], [150, -40, 3, 3, true],
  [116, -49.6, 1.6, 0, false], [120.5, -49.4, 1.4, 3, false], // tüfekçi kayasının yol tarafı (kamera engeli değil: sinematograf)
];
const KAYA_DOSYA = ['kaya-orta-1.glb', 'kaya-buyuk-1.glb', 'kaya-buyuk-2.glb', 'cakil-kumesi.glb'];

const taban = import.meta.env.BASE_URL;

/**
 * Kart 18: ortak kaynaklar (doku, ot ve kaya geometrisi/malzemesi) iki parçada da kullanılır; userData.ortak ile işaretlenir,
 * parça atılırken bırakılmaz (dispose edilmez).
 */
function ortak<T extends { userData: Record<string, unknown> }>(o: T): T { o.userData.ortak = true; return o; }
const dokular = new Map<string, THREE.Texture>();
function doku(ad: string, tekrar: number): THREE.Texture {
  const anahtar = `${ad}:${tekrar}`;
  const var_ = dokular.get(anahtar);
  if (var_) return var_;
  const t = ortak(new THREE.TextureLoader().load(`${taban}dokular/saribel/${ad}_renk.webp`));
  dokular.set(anahtar, t);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(tekrar, tekrar);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Kart 18: çayır renginde kalan düzlükler (balbal düzlüğü, bakış noktası, otlu dere). */
function otluDuz(x: number, z: number): boolean {
  for (const r of [BALBAL_DUZLUGU, BAKIS, DERE_DUZLUGU]) if (x > r.x1 - 0.8 && x < r.x2 + 0.8 && z > r.z1 - 0.8 && z < r.z2 + 0.8) return true;
  return false;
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
  const c = new THREE.Color(), cayir = new THREE.Color(0xa7a777), kaya = new THREE.Color(0x8a8378), toprak = new THREE.Color(0xa08a68), kar = new THREE.Color(ISIK.kar), arenaRengi = new THREE.Color(0xb8a070);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    uv.setXY(i, x / 6, z / 6);
    const dik = 1 - nor.getY(i); // 0 düz, ~0,35 dik yamaç
    c.copy(cayir).lerp(kaya, THREE.MathUtils.smoothstep(dik, 0.08, 0.3));
    // Kıvrım cepleri ve yol kenarı toprak (şerit tırtığını yumuşatır).
    if (icinde(x, z, -0.8) && y > 0.3 && !otluDuz(x, z)) c.lerp(toprak, 0.75);
    // Kar lekeleri: kuzeye bakan (normal −z) yüksek yamaçlarda, kenarı yumuşak (sinematograf).
    const kuzey = -nor.getZ(i);
    const k = THREE.MathUtils.smoothstep(kuzey, 0.25, 0.5) * THREE.MathUtils.smoothstep(y, 16, 22) * (0.5 + 0.5 * Math.sin(x * 0.37 + z * 0.29));
    c.lerp(kar, THREE.MathUtils.clamp(k, 0, 0.9));
    // Kart 19 (sinematograf): arena ve çevresi sarımsı (4c öğle).
    const ar = Math.hypot(x - ARENA.x, z - (ARENA.z + 4));
    if (ar < 26 && z > ARENA.z - 2) c.lerp(arenaRengi, 0.85 * (1 - THREE.MathUtils.smoothstep(ar, 14, 26)));
    renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
  const mat = new THREE.MeshStandardMaterial({ map: doku('kuru-cayir', 1), vertexColors: true, roughness: 1, envMapIntensity: 0.2 });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.name = 'zemin';
  return m;
}

/** Yol şeritleri (toprak patika dokusu): düz parçalar; kıvrım cepleri zeminin köşe renginde. Kart 18: çizgi listesiyle. */
let yolMalzemesi: THREE.MeshStandardMaterial | null = null;
function yolAgi(cizgiler: Nokta3[][]): THREE.Mesh {
  const kon: number[] = [], uvs: number[] = [], idx: number[] = [];
  let taban = 0;
  for (const c of cizgiler) {
    const nok: { x: number; z: number }[] = [];
    for (let i = 0; i + 1 < c.length; i++) {
      const p = c[i], q = c[i + 1];
      const L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(L);
      for (let k = 0; k < n; k++) nok.push({ x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n });
    }
    nok.push(c[c.length - 1]);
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
  // Kart 18 (sinematograf, Kart 17 küçüğü): yol albedosu %10 koyu. Kart 19: pembe-kahve yerine toprak-okr (mavi ~%25 kısık).
  const mat = yolMalzemesi ?? (yolMalzemesi = ortak(new THREE.MeshStandardMaterial({ map: doku('toprak-patika', 1), color: 0xe0dcae, roughness: 1, envMapIntensity: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  m.name = 'yol';
  return m;
}

/**
 * Uzak dağlar: düşük çokgen, sis dışı (fog:false), önde koyu arkada açık; kuzey yüzlerin üstünde kar.
 * Kart 18: iki ağ. DKD dilimindeki (Beejin yönü) dağlar ayrı ağdır: Parça 2'de alçalır, uzak sur görünür (Parça 1'de aynen).
 */
function uzakDaglar(): { hepsi: THREE.Group; dkd: THREE.Mesh } {
  const c = new THREE.Color(), sisRengi = new THREE.Color(ISIK.sis.renk);
  let tohum = 11;
  const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  const dizi: [number, number, number, number, number][] = [ // açı (rad, 0 = kuzey), uzaklık, yükseklik, yarıçap, katman
    [-0.9, 170, 55, 60, 0], [-0.4, 200, 75, 70, 1], [0.05, 160, 60, 55, 0], [0.45, 210, 85, 80, 1], [0.9, 175, 50, 60, 0],
    [1.3, 220, 70, 75, 1], [-1.35, 215, 65, 70, 1], [0.25, 240, 95, 90, 1], [-0.15, 230, 80, 75, 1], [1.8, 200, 45, 60, 0], [-1.8, 190, 45, 60, 0],
  ];
  const DKD_ACI = Math.atan2(DKD.x, -DKD.z);
  const geos: { g: THREE.BufferGeometry; dkd: boolean }[] = [];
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
      // Kart 19 (sinematograf, Kart 18 küçüğü): DKD dilimi düz gölgesiz, tepe 0x9aa8b6 → dip 0xc4ced6 (ufuk pusuna kaybolur);
      // yüzleri kırık cam gibi okunmasın.
      if (Math.abs(aci - DKD_ACI) < 0.5) c.setHex(0x9aa8b6).lerp(new THREE.Color(0xc4ced6), THREE.MathUtils.clamp(1 - ust, 0, 1));
      renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    g.deleteAttribute('uv');
    geos.push({ g, dkd: Math.abs(aci - DKD_ACI) < 0.5 });
  }
  const birlestir = (l: THREE.BufferGeometry[], ad: string): THREE.Mesh => {
    const say = l.reduce((t, g) => t + g.attributes.position.count, 0);
    const kon = new Float32Array(say * 3), nor = new Float32Array(say * 3), rk = new Float32Array(say * 3);
    let o = 0;
    for (const g of l) {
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
    const m = new THREE.Mesh(geo, dagMat);
    m.name = ad;
    return m;
  };
  const dagMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, flatShading: true });
  const hepsi = new THREE.Group();
  hepsi.name = 'uzak dağlar';
  const dkd = birlestir(geos.filter((x) => x.dkd).map((x) => x.g), 'uzak dağlar DKD');
  dkd.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  hepsi.add(birlestir(geos.filter((x) => !x.dkd).map((x) => x.g), 'uzak dağlar'), dkd);
  return { hepsi, dkd };
}

/** Ot öbekleri (deneme alanındaki otla aynı yöntem): alan başına tek çizim çağrısı, yükseltiye oturur. Geometri/malzeme ortak. */
let otGeo: THREE.BufferGeometry | null = null;
let otMat: THREE.MeshStandardMaterial | null = null;
function otlar(eb: THREE.Object3D, alanlar: OtAlani[], tohum0: number, ton = 0.15, yog = 40): void {
  if (!otGeo) { otGeo = ortak(new THREE.ConeGeometry(0.05, 1, 3, 1, true)); otGeo.translate(0, 0.5, 0); } // tabansız: üçgen yarıya iner (teknik sanatçı)
  otMat ??= ortak(new THREE.MeshStandardMaterial({ color: 0x9aa052, roughness: 1, envMapIntensity: 0.2 }));
  let tohum = tohum0;
  const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  for (const o of alanlar) {
    const adet = Math.round((o.x2 - o.x1) * (o.z2 - o.z1) * yog);
    const ot = new THREE.InstancedMesh(otGeo, otMat, adet);
    const m = new THREE.Object3D();
    const renk = new THREE.Color();
    for (let i = 0; i < adet; i++) {
      const x = o.x1 + rnd() * (o.x2 - o.x1), z = o.z1 + rnd() * (o.z2 - o.z1);
      m.position.set(x, zeminY(x, z), z);
      m.rotation.set((rnd() - 0.5) * 0.4, rnd() * Math.PI, (rnd() - 0.5) * 0.4);
      m.scale.set(1, 0.85 + rnd() * 0.45, 1);
      m.updateMatrix();
      ot.setMatrixAt(i, m.matrix);
      ot.setColorAt(i, renk.setHSL(ton + rnd() * 0.05, ton < 0.15 ? 0.42 : 0.3, 0.4 + rnd() * 0.12));
    }
    ot.receiveShadow = true;
    ot.name = 'ot';
    eb.add(ot);
  }
}

/** Kart 18: kaya modelleri bir kez yüklenir (ortak; iki parça da kopyalar). Yüklenmezse yer tutucu taş kalır. */
const kayaModelleri: (Promise<{ sahne: THREE.Object3D; kutu: THREE.Box3; boyut: THREE.Vector3 } | null>)[] = [];
function kayaModeli(mi: number): Promise<{ sahne: THREE.Object3D; kutu: THREE.Box3; boyut: THREE.Vector3 } | null> {
  if (!kayaModelleri[mi]) {
    const y = new GLTFLoader();
    y.setMeshoptDecoder(MeshoptDecoder);
    kayaModelleri[mi] = new Promise((coz) => {
      y.load(`${taban}modeller/kayalar/${KAYA_DOSYA[mi]}`, (gltf) => {
        const kaynak = gltf.scene;
        kaynak.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.castShadow = m.receiveShadow = true;
          const mat = m.material as THREE.MeshStandardMaterial;
          mat.envMapIntensity = 0.3;
          ortak(m.geometry); ortak(mat);
          for (const v of Object.values(mat)) if (v && typeof v === 'object' && 'isTexture' in v) ortak(v as THREE.Texture);
        });
        const kutu = new THREE.Box3().setFromObject(kaynak);
        coz({ sahne: kaynak, kutu, boyut: kutu.getSize(new THREE.Vector3()) });
      }, undefined, () => coz(null));
    });
  }
  return kayaModelleri[mi];
}

/** Kayalar: modeller yüklenince yerine oturur; yüklenmezse yer tutucu taş kalır (çarpışma baştan vardır). */
let kayaYerMat: THREE.MeshStandardMaterial | null = null;
function kayalar(eb: THREE.Object3D, engeller: THREE.Object3D[], cesit: { x: number; z: number; boy: number; model: number; engel: boolean; sus: boolean; r: number }[]): void {
  kayaYerMat ??= ortak(new THREE.MeshStandardMaterial({ color: 0x8f877c, roughness: 1, envMapIntensity: 0.2 }));
  for (const { x, z, boy, model, engel, sus, r } of cesit) {
    const g = new THREE.Group();
    g.position.set(x, zeminY(x, z) - 0.15 - (sus ? boy * 0.3 : 0), z); // süs kayası yamaçta gömülü dursun
    g.rotation.y = (x * 13.7 + z * 7.1) % (Math.PI * 2);
    const yt = new THREE.Mesh(new THREE.DodecahedronGeometry(boy * 0.6), kayaYerMat);
    yt.position.y = boy * 0.4;
    yt.castShadow = yt.receiveShadow = true;
    g.add(yt);
    eb.add(g);
    if (engel) engeller.push(yt); // kamera ışını yalnız ağa çarpar (özyinelemesiz): görünmez yer tutucu vekil olur
    void kayaModeli(model).then((km) => {
      if (!km || !g.parent) return; // parça bu arada atıldıysa ekleme
      const kopya = km.sahne.clone();
      // Çarpışmalı kayada taban, çarpışma dairesini aşmaz (oyuncu görünen kayanın içinde durmasın).
      const olcek = Math.min(boy / Math.max(0.01, km.boyut.y), (2.1 * r) / Math.max(0.01, km.boyut.x, km.boyut.z));
      kopya.scale.setScalar(olcek);
      kopya.position.set(-(km.kutu.min.x + km.boyut.x / 2) * olcek, -km.kutu.min.y * olcek, -(km.kutu.min.z + km.boyut.z / 2) * olcek);
      yt.visible = false;
      g.add(kopya);
    });
  }
}

/**
 * Kayıt noktası işareti (yer tutucu): taş yığını + direk. Kart 18 (kültür danışmanı, C.2/C.5): kırmızı keçe bayrak kaldırıldı
 * (devlet bayrağı ve çaput geleneği çağrışımı); bez yok.
 */
let tasMat: THREE.MeshStandardMaterial | null = null;
function kayitIsareti(eb: THREE.Object3D, k: { x: number; z: number }, ox = 3, oz = -3): void {
  tasMat ??= ortak(new THREE.MeshStandardMaterial({ color: 0x9a9184, roughness: 1 }));
  const g = new THREE.Group();
  const x = k.x + ox, z = k.z + oz;
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 - i * 0.12), tasMat);
    t.position.y = 0.3 + i * 0.5;
    t.castShadow = true;
    g.add(t);
  }
  const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 5), tasMat);
  direk.position.y = 1.4;
  g.add(direk);
  g.position.set(x, zeminY(x, z), z);
  eb.add(g);
}

/** Gizli yer pırıltısı (bulununca gizlenir). */
let piriltiMat: THREE.MeshBasicMaterial | null = null;
function pirilti(eb: THREE.Object3D, ad: string): THREE.Object3D {
  piriltiMat ??= ortak(new THREE.MeshBasicMaterial({ color: 0xf2d37a, transparent: true, opacity: 0.85 }));
  const g = GIZLI_YERLER.find((x) => x.ad === ad)!;
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), piriltiMat);
  m.position.set(g.x, zeminY(g.x, g.z) + 0.6, g.z);
  m.name = g.ad;
  eb.add(m);
  return m;
}

/**
 * Kart 18: balballar (anma taşı; kültür danışmanı): dikili taş, boyun çentiği, yuvarlak baş; yüzde yalnız iki göz oyuğu ve
 * hafif kaş çizgisi (bıyık, el, kap, silah, yazı/tamga yok). Çoğu dikey, 1–2'si hafif eğik. Yüzleri doğuya (+x; uyarlama, B.7).
 * Beşi tek birleştirilmiş ağ (1 çizim çağrısı).
 */
function balballar(eb: THREE.Object3D): void {
  const parcalar: THREE.BufferGeometry[] = [];
  const renkle = (g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry => {
    const n = g.toNonIndexed();
    g.dispose();
    n.deleteAttribute('uv');
    const c = new THREE.Color(hex), r = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < r.length; i += 3) { r[i] = c.r; r[i + 1] = c.g; r[i + 2] = c.b; }
    n.setAttribute('color', new THREE.BufferAttribute(r, 3));
    return n;
  };
  BALBALLAR.forEach(([x, z, boy, egim], i) => {
    const tas = [0x857f74, 0x7f796e, 0x8a8478, 0x7c766c, 0x868074][i]; // gri-bej taş (ilk denemede çok açık, beyaz okunuyordu)
    const govde = boy - 0.38;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, zeminY(x, z) - 0.08, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(egim, 0, egim * 0.5)), new THREE.Vector3(1, 1, 1));
    const ekle = (g: THREE.BufferGeometry, hex: number, px: number, py: number, pz: number, sx = 1, sy = 1, sz = 1) => {
      g.scale(sx, sy, sz);
      g.translate(px, py, pz);
      g.applyMatrix4(m);
      parcalar.push(renkle(g, hex));
    };
    // Kart 19 (sinematograf + kültür danışmanı, Kart 18 küçüğü): gövde düz kutu değil: sekizgen kesit (köşeleri pahlı,
    // ~0,05 m), yukarı doğru %85'e daralır (omuz); biçim Kart 18'de onaylanan sınırda.
    const g8 = new THREE.CylinderGeometry(0.85 / 1.848, 1 / 1.848, govde, 8, 1);
    g8.rotateY(Math.PI / 8);
    ekle(g8, tas, 0, govde / 2, 0, 0.28, 1, 0.45); // gövde (yüz +x)
    // Aşınma: yüzde iki ince dikey koyu çatlak (gelişigüzel boy).
    for (const [yz, yy, boyC] of [[0.09 - i * 0.03, 0.35, 0.3], [-0.12 + i * 0.02, 0.62, 0.22]] as const) {
      ekle(new THREE.BoxGeometry(0.012, boyC, 0.014), 0x6a645a, 0.138 - yy * 0.02, govde * yy, yz);
    }
    ekle(new THREE.BoxGeometry(0.22, 0.07, 0.32), tas, 0, govde + 0.03, 0); // boyun çentiği
    ekle(new THREE.SphereGeometry(0.19, 10, 8), tas, 0, govde + 0.2, 0, 0.82, 1.15, 1); // baş
    const koyu = 0x5f594f;
    for (const yz of [-0.065, 0.065]) ekle(new THREE.BoxGeometry(0.03, 0.03, 0.05), koyu, 0.152, govde + 0.23, yz); // göz oyukları
    ekle(new THREE.BoxGeometry(0.02, 0.018, 0.2), koyu, 0.155, govde + 0.285, 0); // kaş çizgisi
    for (const [dx, dz, r] of [[0.25, 0.22, 0.12], [-0.18, -0.3, 0.09]] as const) ekle(new THREE.DodecahedronGeometry(r), 0x8c867b, dx, r * 0.5, dz); // kaide taşları
  });
  const geo = mergeGeometries(parcalar)!;
  for (const g of parcalar) g.dispose();
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25 }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = 'balballar';
  eb.add(mesh);
}

/**
 * Kart 18: Beejin uzak katmanı (yer tutucu: kodla çizilmiş genel surlu şehir; asıl görsel sonra). Kültür danışmanı:
 * düz sur, mazgal, kare burçlar, karemsi süssüz kapı kulesi, düz çatı; kıvrık çatı, bayrak, sembol yok (B.2, C.2).
 * Kameraya bağlı düzlem (~200 m, DKD), fog:false, depthWrite:false; boyut 220 × 40 m (ekranın ≤%25'i; sinematograf).
 */
// Ana sayfa geri dönüşü: alt kenar ufkun 14 m altına iner; sur tabanı ufukta, altı sis rengine yumuşakça karışır (havada durmasın).
export const BEEJIN = { uzak: 200, en: 220, boy: 48, altKenar: -14 } as const;
function beejinKatmani(): THREE.Mesh {
  const W = 1024, H = 256;
  const tv = document.createElement('canvas');
  tv.width = W; tv.height = H;
  const c = tv.getContext('2d')!;
  c.fillStyle = '#9fb0bd';
  const taban = Math.round(H * (1 + BEEJIN.altKenar / BEEJIN.boy)); // ufuk (göz hizası) çizgisi
  // Arkadaki belirsiz yapı kitleleri (düz çatılı).
  c.globalAlpha = 0.55;
  for (let i = 0; i < 14; i++) { const x = 150 + i * 52 + ((i * 37) % 23), w = 30 + ((i * 17) % 26), h = 34 + ((i * 29) % 30); c.fillRect(x, taban - 60 - h, w, h + 10); }
  c.globalAlpha = 1;
  // Uzun sur duvarı + mazgallar.
  const duvarUst = taban - 58;
  c.fillRect(40, duvarUst, W - 80, H - duvarUst); // duvar ufkun altına, vadi pusuna iner
  for (let x = 40; x < W - 46; x += 14) c.fillRect(x, duvarUst - 8, 8, 8);
  // Kare burçlar.
  for (const x of [70, 190, 310, 650, 770, 890]) { c.fillRect(x, duvarUst - 26, 30, 26); for (let k = 0; k < 3; k++) c.fillRect(x + k * 11, duvarUst - 33, 8, 7); }
  // Ortada karemsi, süssüz kapı kulesi (iki kat, düz çatı) ve kapı boşluğu.
  c.fillRect(462, duvarUst - 52, 100, 52);
  c.fillRect(478, duvarUst - 80, 68, 30);
  c.fillRect(472, duvarUst - 84, 80, 5);
  // Ufkun altı: renk sis rengine (4b, 0xc4ced6) döner (pus).
  c.globalCompositeOperation = 'source-atop';
  const pus = c.createLinearGradient(0, taban - 10, 0, H);
  pus.addColorStop(0, 'rgba(159,176,189,0)'); pus.addColorStop(1, 'rgba(196,206,214,1)');
  c.fillStyle = pus; c.fillRect(0, taban - 10, W, H - taban + 10);
  c.globalCompositeOperation = 'destination-out';
  c.fillRect(498, taban - 30, 28, 30);
  // Kenar yumuşatma: üstte %25, ufkun altında tabandan alt kenara kadar alfa söner; yanlar %15 (sinematograf).
  const dik = c.createLinearGradient(0, 0, 0, H);
  const tf = taban / H;
  dik.addColorStop(0, 'rgba(0,0,0,1)'); dik.addColorStop(0.25, 'rgba(0,0,0,0)'); dik.addColorStop(tf, 'rgba(0,0,0,0)'); dik.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = dik; c.fillRect(0, 0, W, H);
  const yan = c.createLinearGradient(0, 0, W, 0);
  yan.addColorStop(0, 'rgba(0,0,0,1)'); yan.addColorStop(0.15, 'rgba(0,0,0,0)'); yan.addColorStop(0.85, 'rgba(0,0,0,0)'); yan.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = yan; c.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(tv);
  t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, fog: false, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(BEEJIN.en, BEEJIN.boy), mat);
  m.renderOrder = -1;
  m.frustumCulled = false;
  m.visible = false;
  m.name = 'Beejin uzak katmanı';
  return m;
}

/** Kart 18 (sinematograf, Kart 17 küçüğü "üstten gölge lekesi"): karakterlerin altında yumuşak koyu daire; tek çizim çağrısı. */
export const LEKE_EN_COK = 24;
function lekeler(): THREE.InstancedMesh {
  const tv = document.createElement('canvas');
  tv.width = tv.height = 64;
  const c = tv.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const m = new THREE.InstancedMesh(geo, mat, LEKE_EN_COK);
  m.count = 0;
  m.frustumCulled = false;
  m.name = 'gölge lekeleri';
  return m;
}

/** Bir parçanın sahnesi: grubu, kamera engelleri ve gizli yer pırıltıları. Kurulum adım adım (teknik sanatçı: tek karede değil). */
export interface ParcaSahnesi { grup: THREE.Group; engeller: THREE.Object3D[]; pirilti: THREE.Object3D[]; adimlar: (() => void)[] }

/** Parça 1: ① çayır, ② rampa (Kart 17 içeriği aynen; artık atılabilir grup). */
export function parca1Kur(): ParcaSahnesi {
  const grup = new THREE.Group();
  grup.name = 'Parça 1';
  const engeller: THREE.Object3D[] = [];
  const pir: THREE.Object3D[] = [];
  const adimlar = [
    () => grup.add(yolAgi([YOL.slice(0, 4), YOL.slice(3, 5), YOL.slice(6, 8), YOL.slice(9, 12)])),
    () => kayalar(grup, engeller, [
      ...KAYALAR.map(([x, z, boy, model, r]) => ({ x, z, boy, model, engel: true, sus: false, r })),
      ...SUS_KAYALAR.map(([x, z, boy, model]) => ({ x, z, boy, model, engel: true, sus: true, r: boy * 0.6 })), // kamera içinden geçmesin (sinematograf)
    ]),
    () => otlar(grup, OTLAR1, 7),
    () => { kayitIsareti(grup, KAYIT_NOKTALARI.K1); pir.push(pirilti(grup, 'Gİ1'), pirilti(grup, 'Gİ2')); },
  ];
  return { grup, engeller, pirilti: pir, adimlar };
}

/** Parça 2: ③ balbal düzlüğü, ④ bakış noktası, ⑤ sırt geçidi (açık sırt + otlu dere), Gİ3. */
export function parca2Kur(): ParcaSahnesi {
  const grup = new THREE.Group();
  grup.name = 'Parça 2';
  const engeller: THREE.Object3D[] = [];
  const pir: THREE.Object3D[] = [];
  const adimlar = [
    () => grup.add(yolAgi([[{ x: 52, z: -34, y: 24 }, { x: 60, z: -38, y: 24 }], SIRT, DERE])),
    () => balballar(grup),
    () => kayalar(grup, engeller, SUS_KAYALAR2.map(([x, z, boy, model, engel]) => ({ x, z, boy, model, engel, sus: engel, r: boy * 0.6 }))),
    () => otlar(grup, OTLAR2, 19),
    () => { pir.push(pirilti(grup, 'Gİ3')); },
  ];
  return { grup, engeller, pirilti: pir, adimlar };
}

/** Kart 19: köşe renkli parçaları tek ağa birleştirir (1 çizim çağrısı; balballar gibi). */
class Birlestirici {
  readonly parcalar: THREE.BufferGeometry[] = [];
  ekle(g: THREE.BufferGeometry, hex: number, m: THREE.Matrix4): void {
    g.applyMatrix4(m);
    const n = g.index ? g.toNonIndexed() : g;
    if (n !== g) g.dispose();
    for (const ad of Object.keys(n.attributes)) if (ad !== 'position' && ad !== 'normal') n.deleteAttribute(ad);
    const c = new THREE.Color(hex), r = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < r.length; i += 3) { r[i] = c.r; r[i + 1] = c.g; r[i + 2] = c.b; }
    n.setAttribute('color', new THREE.BufferAttribute(r, 3));
    this.parcalar.push(n);
  }
  ag(ad: string, mat: THREE.Material): THREE.Mesh {
    const geo = mergeGeometries(this.parcalar)!;
    for (const g of this.parcalar) g.dispose();
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    m.name = ad;
    return m;
  }
}
const mtr = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1): THREE.Matrix4 =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));

/** Kart 19: kemik boğazının kaya duvarları (var olan kaya modelleri; çarpışmasız süs, yürünebilir alanın dışında). [x, z, boy, model] */
export const SUS_KAYALAR3: [number, number, number, number][] = [
  [153.5, -40.8, 3.2, 1], [158.5, -40.4, 3.6, 2], [163.5, -40.9, 3, 1],
  [152.5, -53.4, 3, 2], [157.5, -53.6, 3.4, 3], [162.5, -53.2, 2.8, 1],
  [168, -44.5, 3, 2], [174, -50.5, 2.6, 3], [149, -40.5, 2.6, 3],
];

/**
 * Kart 19: ⑥ kemik boğazı süsü (kültür danışmanı: hayvan kemiği; insan kalıntısı, kan, vahşet yok; dağınık, tören düzeni
 * değil): iri hayvan kaburga kafesi (yarı gömülü, kırık yaylar), dağ keçisi kafatası (kısa, geriye eğik boynuz), dağınık
 * uzun kemikler; gürz izleri: yerde ezik çukur ve kırık taşlar, iki kaya levhasında çukur ve çatlaklar. Tek ağ.
 */
function kemikBogazi(eb: THREE.Object3D, engeller: THREE.Object3D[]): void {
  const b = new Birlestirici(), lv = new Birlestirici();
  const KEMIK = 0xd2c8b0, KEMIK2 = 0xc4b99d, KOYU = 0x3f3934, TAS = 0x8a8277, LEVHA = 0x7d7480, EZIK = 0x5f5762; // levha arena duvarının taşı; ezik onun koyusu
  const Y = (x: number, z: number) => zeminY(x, z);
  // Kaburga kafesi (156,5; −50,1): omurga x yönünde, yaylar yarı gömülü; bazıları kırık (kısa yay), eğimleri dağınık.
  {
    const cx = 156.5, cz = -50.1, y = Y(cx, cz) - 0.15, ry = 0.35;
    b.ekle(new THREE.CylinderGeometry(0.07, 0.06, 2.6, 6), KEMIK2, mtr(cx, y + 0.25, cz, 0, ry, Math.PI / 2 + 0.06));
    const yaylar = [[1, 0.1], [0.55, -0.12], [0.95, 0.18], [0.4, 0.05], [0.85, -0.2], [0.6, 0.14], [1, -0.05]] as const;
    yaylar.forEach(([yay, egim], i) => {
      const ox = -1.1 + i * 0.36;
      const r = 0.62 + 0.12 * Math.sin(i * 1.3);
      for (const yan of [1, -1]) {
        if (i === 3 && yan === -1) continue; // kayıp kaburga
        const kirik = (i + (yan > 0 ? 0 : 1)) % 3 === 1 ? 0.55 : 1;
        const g = new THREE.TorusGeometry(r, 0.035, 4, 10, Math.PI * 0.55 * yay * kirik);
        const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationX(yan > 0 ? 0 : Math.PI)).premultiply(new THREE.Matrix4().makeRotationZ(egim));
        const loc = new THREE.Matrix4().makeTranslation(ox, 0.25, 0).multiply(m);
        b.ekle(g, i % 2 ? KEMIK : KEMIK2, mtr(cx, y, cz, 0, ry).multiply(loc));
      }
    });
  }
  // Dağ keçisi kafatası (160,6; −44,1): uzun kafa, burun, göz çukurları, kısa geriye eğik iki boynuz; yana devrik.
  {
    const cx = 160.6, cz = -44.1, y = Y(cx, cz) + 0.12;
    const k = mtr(cx, y, cz, 0, -0.9, 0.5);
    const ek = (g: THREE.BufferGeometry, hex: number, m: THREE.Matrix4) => b.ekle(g, hex, k.clone().multiply(m));
    ek(new THREE.SphereGeometry(0.16, 9, 7), KEMIK, new THREE.Matrix4().makeScale(1, 0.85, 1.25));
    ek(new THREE.BoxGeometry(0.14, 0.1, 0.3), KEMIK, new THREE.Matrix4().makeTranslation(0, -0.04, 0.26));
    for (const yan of [-1, 1]) {
      ek(new THREE.SphereGeometry(0.035, 5, 4), KOYU, new THREE.Matrix4().makeTranslation(yan * 0.12, 0.03, 0.1));
      const boynuz = new THREE.ConeGeometry(0.045, 0.34, 6);
      ek(boynuz, KEMIK2, new THREE.Matrix4().makeTranslation(yan * 0.07, 0.2, -0.12).multiply(new THREE.Matrix4().makeRotationX(-0.9)).multiply(new THREE.Matrix4().makeRotationZ(-yan * 0.25)));
    }
  }
  // Dağınık uzun kemikler (tören düzeni yok: yönler gelişigüzel).
  for (const [x, z, ry, boy] of [[154.2, -44.6, 0.7, 0.9], [161.8, -50.3, 2.1, 0.7], [158.9, -45.6, -0.4, 0.55], [163.4, -44.4, 1.3, 0.8]] as const) {
    const y = Y(x, z) + 0.05;
    b.ekle(new THREE.CylinderGeometry(0.035, 0.035, boy, 5), KEMIK, mtr(x, y, z, 0, ry, Math.PI / 2));
    for (const u of [-1, 1]) b.ekle(new THREE.SphereGeometry(0.06, 5, 4), KEMIK2, mtr(x + Math.cos(ry) * u * boy / 2, y, z - Math.sin(ry) * u * boy / 2));
  }
  // Yerde gürz izi: ezik çukur (koyu leke) ve çevresinde kırık taşlar (155; −44,6).
  {
    const cx = 155.2, cz = -45, y = Y(cx, cz) + 0.06;
    b.ekle(new THREE.CircleGeometry(0.85, 12), KOYU, mtr(cx, y, cz, -Math.PI / 2));
    b.ekle(new THREE.RingGeometry(0.85, 1.05, 12), 0x6b6356, mtr(cx, y + 0.01, cz, -Math.PI / 2));
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.3, r = 1.05 + (i % 3) * 0.25;
      b.ekle(new THREE.DodecahedronGeometry(0.1 + (i % 2) * 0.06), TAS, mtr(cx + Math.cos(a) * r, y + 0.04, cz + Math.sin(a) * r, i, i * 2));
    }
  }
  // Kaya levhalarında gürz izleri: ezik çukurlar ve çatlaklar (boğazın iki yanı, yürünebilir alanın dışında).
  // yuz: boğaza bakan yüzün yönü (−1: kuzeye, +1: güneye). Levha gürültüyle kırık kaya (düz kutu okunmasın).
  for (const [x, z, yuz] of [[159.5, -42.4, -1], [154.2, -51.7, 1]] as const) {
    const y = Y(x, z);
    const kaya = new THREE.BoxGeometry(3.2, 2.4, 1.1, 8, 6, 2);
    const kp = kaya.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < kp.count; i++) {
      const vx = kp.getX(i), vy = kp.getY(i), vz = kp.getZ(i);
      const n = Math.sin(vx * 2.1 + vy * 1.3) * 0.12 + Math.sin(vx * 4.7 - vy * 3.1) * 0.06;
      kp.setXYZ(i, vx * (1 - 0.12 * Math.max(0, vy / 1.2)), vy + (vy > 1.1 ? Math.sin(vx * 1.9) * 0.35 : 0), vz + (Math.abs(vz) > 0.5 ? Math.sign(vz) * n : 0));
    }
    lv.ekle(kaya, LEVHA, mtr(x, y + 1.0, z, 0, 0, 0.04 * yuz));
    const on = z + yuz * 0.62;
    // Kart 19 (kültür danışmanı): ezik, kaya tonunun biraz koyusu, küçük; iki kısa çatlak (siyah delik ya da kurşun
    // izi gibi okunmasın).
    for (const [dx, dy, r] of [[-0.7, 1.3, 0.22], [0.55, 0.8, 0.18]] as const) {
      lv.ekle(new THREE.CircleGeometry(r, 9), EZIK, mtr(x + dx, y + dy, on + yuz * 0.01, 0, yuz > 0 ? 0 : Math.PI, 0, 1.1));
      for (let c = 0; c < 2; c++) { // çukurdan iki kısa çatlak
        const a = c * 2.3 + dx;
        lv.ekle(new THREE.BoxGeometry(0.22 + c * 0.08, 0.025, 0.02), EZIK, mtr(x + dx + Math.cos(a) * (r + 0.12), y + dy + Math.sin(a) * (r + 0.12), on + yuz * 0.015, 0, yuz > 0 ? 0 : Math.PI, a));
      }
    }
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25, flatShading: true });
  eb.add(b.ag('kemik boğazı süsü', mat));
  // Gürz izli kaya levhaları ayrı ağ: kamera engeli (kamera içlerine girmesin). Malzeme ortak değil, parçayla atılır.
  const levha = lv.ag('gürz izli kaya levhaları', mat);
  eb.add(levha);
  engeller.push(levha);
}

/** Kart 19 (sinematograf): arena kaya duvarının rengi. Kart 21 (sinematograf): koyulaştı (#7a7080 → #5e5666): kül gri
 * katır ve Malgun silueti duvardan ayrılsın (Kart 19 küçüğü). */
export const DUVAR_RENK = 0x5e5666;
/**
 * Kart 19: ⑦ arena: kuzeyde yüksek kırık kaya duvarı (≥6 m; 32 × 9 m görünür, köşeleri gürültüyle kırık) ve yan/güney
 * kenarda alçak taşlar (≤1 m; güneyde 4 m kapı boşluğu). Duvar kamera engelidir; taşlar değil (kamerayı örtmez).
 */
function arena(eb: THREE.Object3D, engeller: THREE.Object3D[]): void {
  // Duvar: alt bölümlü kutu, ön yüz (güney) z = ARENA.z; tepe ve ön yüz dalgalı.
  const g = new THREE.BoxGeometry(34, 10.5, 3.5, 34, 10, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * 0.9) * 0.5 + Math.sin(x * 2.3 + y * 1.7) * 0.25 + Math.cos(y * 1.1 + x * 0.4) * 0.3;
    if (y > 5) p.setY(i, y + Math.sin(x * 0.55) * 1.1 + Math.sin(x * 1.7) * 0.5);
    if (z > 1.7) p.setZ(i, z + n * 0.45 - (Math.abs(x) > 15 ? (Math.abs(x) - 15) * 1.2 : 0));
    if (Math.abs(x) > 16.5) p.setY(i, p.getY(i) - 1.5);
  }
  g.translate(ARENA.x, ARENA.y - 1.25 + 5.25, ARENA.z - 1.75);
  g.computeVertexNormals();
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const renk = new Float32Array(p.count * 3), c = new THREE.Color(), taban = new THREE.Color(DUVAR_RENK);
  for (let i = 0; i < p.count; i++) {
    const v = 0.9 + 0.12 * Math.sin(p.getX(i) * 1.3 + p.getY(i) * 0.8);
    c.copy(taban).multiplyScalar(v);
    if (nor.getY(i) > 0.5) c.lerp(new THREE.Color(0x9a9482), 0.4); // tepede kuru toprak
    renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
  g.deleteAttribute('uv');
  const duvar = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25, flatShading: true }));
  duvar.castShadow = duvar.receiveShadow = true;
  duvar.name = 'arena duvarı';
  eb.add(duvar);
  engeller.push(duvar);
  // Alçak çevre taşları: yay boyunca r 13,3; kapı (güney) ±2,4 m boş. Yükseklik ≤1 m.
  const b = new Birlestirici();
  const R = ARENA.r + 0.8, kapiAci = Math.asin((ARENA.kapiEn / 2 + 0.4) / R);
  let i = 0;
  for (let a = 0.08; a < Math.PI - 0.07; a += 0.13, i++) {
    if (Math.abs(a - Math.PI / 2) < kapiAci) continue;
    const x = ARENA.x + Math.cos(a) * R, z = ARENA.z + Math.sin(a) * R;
    const r = 0.45 + 0.15 * Math.sin(i * 2.1), sy = Math.min(1, 0.95 / (2 * r)) * (0.75 + 0.25 * Math.sin(i * 1.3));
    const m = mtr(x, zeminY(x, z) + r * sy * 0.55, z, i * 0.7, i * 1.9);
    m.scale(new THREE.Vector3(1.25, sy, 1));
    b.ekle(new THREE.DodecahedronGeometry(r), i % 2 ? 0x8f877c : 0x857d72, m);
  }
  eb.add(b.ag('arena çevre taşları', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.2, flatShading: true })));
}

/** Kart 19: arenanın dışında sarımsı kısa ot (gizlenme alanı değil: OTLAR listesinde yok). */
const OTLAR3: OtAlani[] = [
  { x1: 151.5, x2: 157, z1: -66, z2: -55, uzun: false },
  { x1: 183.5, x2: 189, z1: -67, z2: -56, uzun: false },
  { x1: 175, x2: 182, z1: -55, z2: -51.5, uzun: false },
];

/** Parça 3: ⑥ kemik boğazı (K3), ⑦ Malgun arenası (Malgun ve korumaları bölüm kurar). */
export function parca3Kur(): ParcaSahnesi {
  const grup = new THREE.Group();
  grup.name = 'Parça 3';
  const engeller: THREE.Object3D[] = [];
  const adimlar = [
    () => grup.add(yolAgi([[{ x: 143, z: -47, y: 25 }, { x: 153, z: -47, y: 25 }, { x: 160, z: -47, y: 25 }, ...ARENA_YOLU.slice(1)]])),
    () => kemikBogazi(grup, engeller),
    () => arena(grup, engeller),
    () => kayalar(grup, engeller, SUS_KAYALAR3.map(([x, z, boy, model]) => ({ x, z, boy, model, engel: true, sus: true, r: boy * 0.6 }))),
    () => { otlar(grup, OTLAR3, 31, 0.11, 14); kayitIsareti(grup, KAYIT_NOKTALARI.K3, 1, 3); },
  ];
  return { grup, engeller, pirilti: [], adimlar };
}

/** Deneme ve belge için: katır çizgisi ve kemik boğazı (veri). */
export { KATIR_CIZGISI, KEMIK_BOGAZI };

/** Kart 18: Parça 2'nin çarpışmaları (veri; parça atılsa da kalır): balballar (dokunulmaz, üstüne çıkılmaz). */
export const CARPISMA2: Carpisma[] = BALBALLAR.map(([x, z]) => ({ tur: 'daire' as const, x, z, r: 0.4 }));

export interface SaribelSahne extends Sahne {
  /** Ortam haritası (envMap): çizici gerekir, açılışta main.ts çağırır. */
  ortamKur(cizer: THREE.WebGLRenderer): void;
  /** Kart 19: güneşin oyuncuya göre yeri (ışıkla değişir; main.ts bunu kullanır). */
  gunesOfset: THREE.Vector3;
  kenar: THREE.DirectionalLight;
  /** Kart 18–19: ışık karışımı (0: 4a, 1: 4b, 2: 4c). */
  isikKoy(m: number): void;
  /** Kart 18: her kare: uzak dağlar ve Beejin katmanı kameraya göre (Parça 2'de). p2: Parça 2 yüklü mü. */
  uzakGuncelle(kamera: THREE.Camera, p2: boolean, beejinGoster: boolean): void;
  beejin: THREE.Mesh;
  lekeler: THREE.InstancedMesh;
  daglar: THREE.Group;
}

export function saribelSahneKur(): SaribelSahne {
  const scene = new THREE.Scene();
  const arka = new THREE.Color(ISIK.arka);
  scene.background = arka;
  const sis = new THREE.Fog(ISIK.sis.renk, ISIK.sis.yakin, ISIK.sis.uzak);
  scene.fog = sis;
  const gok = new THREE.HemisphereLight(ISIK.gok.ust, ISIK.gok.alt, ISIK.gok.guc);
  const gunes = new THREE.DirectionalLight(ISIK.gunes.renk, ISIK.gunes.guc);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(1024, 1024);
  gunes.shadow.radius = 4;
  gunes.shadow.bias = -0.0005;
  gunes.shadow.normalBias = 0.03;
  Object.assign(gunes.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 });
  scene.add(gok, gunes, gunes.target);

  const daglar = uzakDaglar();
  const beejin = beejinKatmani();
  const leke = lekeler();
  scene.add(zeminAgi(), daglar.hepsi, beejin, leke);
  const engeller: THREE.Object3D[] = [];
  const carpismalar: Carpisma[] = [];
  for (const [x, z, , , r] of KAYALAR) carpismalar.push({ tur: 'daire', x, z, r });
  carpismalar.push(...CARPISMA2);
  // K2 işareti iki parçanın sınırında: ortak.
  kayitIsareti(scene, KAYIT_NOKTALARI.K2);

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

  const a = { arka: new THREE.Color(ISIK.arka), sis: new THREE.Color(ISIK.sis.renk), ust: new THREE.Color(ISIK.gok.ust) };
  const b = { arka: new THREE.Color(ISIK_4B.arka), sis: new THREE.Color(ISIK_4B.sis.renk), ust: new THREE.Color(ISIK_4B.gok.ust) };
  const c4 = { arka: new THREE.Color(ISIK_4C.arka), sis: new THREE.Color(ISIK_4C.sis.renk), ust: new THREE.Color(ISIK_4C.gok.ust), alt: new THREE.Color(ISIK_4C.gok.alt), gunes: new THREE.Color(ISIK_4C.gunes.renk) };
  const altA = new THREE.Color(ISIK.gok.alt), gunesA = new THREE.Color(ISIK.gunes.renk);
  // Kart 19: kenar ışığı baştan sahnede, gücü 0 (teknik sanatçı: sonradan eklenirse bütün malzemeler yeniden derlenir).
  const kenar = new THREE.DirectionalLight(ISIK_4C.kenar.renk, 0);
  kenar.name = 'kenar ışığı (4c)';
  scene.add(kenar, kenar.target);
  const gunesOfset = ISIK.gunes.ofset.clone();
  const L = THREE.MathUtils.lerp;
  const _v = new THREE.Vector3();
  return {
    scene, manas, engeller, carpismalar, otlar: OTLAR, gunes, beejin, lekeler: leke, daglar: daglar.hepsi, gunesOfset, kenar,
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
    isikKoy(m0) {
      // Kart 19: 0 → 1 → 2 (4a → 4b → 4c). 4b → 4c bölümü ayrı karışım.
      if (m0 > 1) {
        const m = m0 - 1;
        arka.copy(b.arka).lerp(c4.arka, m);
        sis.color.copy(b.sis).lerp(c4.sis, m);
        sis.near = L(ISIK_4B.sis.yakin, ISIK_4C.sis.yakin, m);
        sis.far = L(ISIK_4B.sis.uzak, ISIK_4C.sis.uzak, m);
        gok.color.copy(b.ust).lerp(c4.ust, m);
        gok.groundColor.copy(altA).lerp(c4.alt, m);
        gok.intensity = L(ISIK_4B.gok.guc, ISIK_4C.gok.guc, m);
        gunes.color.copy(gunesA).lerp(c4.gunes, m);
        gunes.intensity = L(ISIK_4B.gunes.guc, ISIK_4C.gunes.guc, m);
        gunesOfset.copy(ISIK.gunes.ofset).lerp(ISIK_4C.gunes.ofset, m);
        kenar.intensity = ISIK_4C.kenar.guc * m;
        return;
      }
      const m = m0;
      gok.groundColor.copy(altA);
      gunes.color.copy(gunesA);
      gunesOfset.copy(ISIK.gunes.ofset);
      kenar.intensity = 0;
      arka.copy(a.arka).lerp(b.arka, m);
      sis.color.copy(a.sis).lerp(b.sis, m);
      sis.near = L(ISIK.sis.yakin, ISIK_4B.sis.yakin, m);
      sis.far = L(ISIK.sis.uzak, ISIK_4B.sis.uzak, m);
      gok.color.copy(a.ust).lerp(b.ust, m);
      gok.intensity = L(ISIK.gok.guc, ISIK_4B.gok.guc, m);
      gunes.intensity = L(ISIK.gunes.guc, ISIK_4B.gunes.guc, m);
    },
    uzakGuncelle(kamera, p2, beejinGoster) {
      // Uzak dağlar Parça 1'de yerinde (paralaks aynı); Parça 2'ye doğru kamerayla kayar (yürünebilir alana girmesin), sıçramasız.
      const kp = kamera.position;
      if (kenar.intensity > 0) { kenar.target.position.copy(kp); kenar.position.copy(kp).add(ISIK_4C.kenar.ofset); } // yön sabit (kameraya bağlı konum yeter)
      daglar.hepsi.position.set(Math.max(0, kp.x - 50), 0, Math.min(0, kp.z + 34));
      // DKD dilimi Parça 2'de alçalır: Beejin vadinin ardında görünür.
      const k = THREE.MathUtils.clamp((kp.x - 56) / 20, 0, 1);
      // Alçalır ve vadinin altına gömülür (zemin örter): yarı alçalmış dağ beyaz çadır gibi görünüyordu.
      daglar.dkd.scale.y = 1 - 0.7 * k;
      daglar.dkd.position.y = -18 * 0.7 * k - 25 * k;
      // Kart 19 (teknik, Kart 18 küçüğü): tamamen gömülünce gizli: zemin ağının sınırı ötesinde altı görünmesin.
      daglar.dkd.visible = k < 1;
      // Kullanıcı seçimi #104: Beejin ilk kez bakış noktası ara sahnesinde görünür; ondan önce gizli.
      beejin.visible = p2 && beejinGoster;
      if (!beejin.visible) return;
      _v.set(kp.x + DKD.x * BEEJIN.uzak, kp.y + BEEJIN.altKenar + BEEJIN.boy / 2, kp.z + DKD.z * BEEJIN.uzak);
      beejin.position.copy(_v);
      beejin.rotation.set(0, Math.atan2(-DKD.x, -DKD.z), 0);
    },
  };
}

export { ALANLAR, BAKIS_MERKEZ };
