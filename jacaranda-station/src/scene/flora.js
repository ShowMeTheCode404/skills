import * as THREE from 'three';
import { petalGeometry, tintGeometry, merge, normalizeForMerge } from '../lib/geometry.js';

let cache = null;

/** 五裂喇叭花冠：真实曲面花瓣 + 花冠筒，全部是几何体 */
function buildFlowerGeometry() {
  const profile = [
    new THREE.Vector2(0.007, 0.0),
    new THREE.Vector2(0.014, 0.026),
    new THREE.Vector2(0.021, 0.056),
    new THREE.Vector2(0.03, 0.086),
    new THREE.Vector2(0.042, 0.11),
    new THREE.Vector2(0.05, 0.122)
  ];
  const trumpet = new THREE.LatheGeometry(profile, 9);
  tintGeometry(trumpet, (x, y) => {
    const t = THREE.MathUtils.clamp(y / 0.12, 0, 1);
    const v = 0.48 + 0.52 * Math.pow(t, 0.8);
    return new THREE.Color(v, v, v);
  });
  normalizeForMerge(trumpet);

  const parts = [trumpet];
  const petalBase = petalGeometry({
    length: 0.072,
    width: 0.045,
    cup: 0.012,
    ridge: 0.006,
    twist: 0.008,
    segW: 3,
    segL: 4
  });
  petalBase.translate(0, 0, 0.042);

  for (let i = 0; i < 5; i++) {
    const geo = petalBase.clone();
    geo.rotateX(0.52 + (i % 2 === 0 ? 0.04 : -0.05));
    geo.rotateY((i / 5) * Math.PI * 2 + 0.15);
    geo.translate(0, 0.112, 0);
    tintGeometry(geo, () => new THREE.Color(1, 1, 1));
    parts.push(normalizeForMerge(geo));
  }
  // 花喉一点点深色花心
  const throat = new THREE.CircleGeometry(0.017, 8);
  throat.rotateX(-Math.PI / 2);
  throat.translate(0, 0.101, 0);
  tintGeometry(throat, () => new THREE.Color(0.42, 0.34, 0.52));
  normalizeForMerge(throat);
  parts.push(throat);

  const geo = merge(parts);
  geo.computeBoundingSphere();
  return geo;
}

function buildOrchidGeometry() {
  const parts = [];
  const petal = petalGeometry({
    length: 0.058,
    width: 0.052,
    cup: 0.014,
    ridge: 0.004,
    segW: 3,
    segL: 3
  });
  petal.translate(0, 0, 0.012);

  for (let i = 0; i < 5; i++) {
    const g = petal.clone();
    const angle = (i / 5) * Math.PI * 2;
    g.rotateX(0.95 + (i % 2) * 0.1);
    g.rotateY(angle);
    g.translate(0, 0.0, 0);
    tintGeometry(g, () => new THREE.Color(0.97, 0.95, 0.99));
    parts.push(normalizeForMerge(g));
  }
  // 蝴蝶兰的浅蓝色唇瓣
  const lip = petalGeometry({ length: 0.042, width: 0.034, cup: 0.01, ridge: 0.006, segW: 2, segL: 3 });
  lip.translate(0, 0, 0.006);
  lip.rotateX(0.15);
  lip.rotateY(Math.PI);
  tintGeometry(lip, (x, y, z) => {
    const t = THREE.MathUtils.clamp(z / 0.05, 0, 1);
    return new THREE.Color(0.56 + 0.3 * t, 0.66 + 0.24 * t, 0.86);
  });
  parts.push(normalizeForMerge(lip));

  const geo = merge(parts);
  geo.computeBoundingSphere();
  return geo;
}

export function getFloraAssets() {
  if (cache) return cache;

  const flowerGeo = buildFlowerGeometry();
  const petalGeo = petalGeometry({
    length: 0.105,
    width: 0.058,
    cup: 0.02,
    ridge: 0.009,
    twist: 0.014,
    segW: 3,
    segL: 4
  });
  petalGeo.translate(0, 0, 0.01);

  const leafGeo = petalGeometry({
    length: 0.15,
    width: 0.075,
    cup: 0.022,
    ridge: 0.008,
    twist: 0.01,
    segW: 3,
    segL: 4
  });
  const orchidGeo = buildOrchidGeometry();

  const flowerMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0,
    side: THREE.DoubleSide,
    sheen: 0.42,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xbfa3e6),
    envMapIntensity: 0.65
  });

  const petalMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0,
    side: THREE.DoubleSide,
    sheen: 0.5,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xe2d0f5),
    envMapIntensity: 0.7
  });

  const leafMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.7,
    metalness: 0,
    side: THREE.DoubleSide,
    sheen: 0.25,
    sheenColor: new THREE.Color(0x9fb98a),
    envMapIntensity: 0.5
  });

  const orchidMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.5,
    metalness: 0,
    side: THREE.DoubleSide,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xdfe8fb),
    envMapIntensity: 0.9
  });

  const palette = [
    0x9376c9, 0x8869bf, 0x9d80d0, 0x7d5db2, 0xa78cd8, 0x8f72c2,
    0xb49bdd, 0x6f51a3, 0xc0a9e4, 0x8666ba, 0xb098d8, 0x9578ca,
    0xcbb5e8, 0x7a5cae, 0x9a7fd0, 0x8b6dc4
  ];

  cache = {
    flowerGeo,
    petalGeo,
    leafGeo,
    orchidGeo,
    flowerMat,
    petalMat,
    leafMat,
    orchidMat,
    palette
  };
  return cache;
}
