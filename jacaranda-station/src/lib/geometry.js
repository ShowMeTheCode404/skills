import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function roundedBox(w, h, d, radius = 0.02, seg = 3) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(radius, Math.min(w, h, d) * 0.49));
}

/**
 * 带锥度的管状枝干：沿曲线生成，尖端逐渐变细。
 * 用于所有等级的树枝，保证枝干是实体几何而非贴图。
 */
export function taperedTubeGeometry(curve, tubularSegments, radialSegments, rStart, rEnd, taperPower = 0.9) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, taperPower));
    const p = curve.getPointAt(t);
    const n = frames.normals[i];
    const b = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const nx = cos * n.x + sin * b.x;
      const ny = cos * n.y + sin * b.y;
      const nz = cos * n.z + sin * b.z;
      positions.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
      normals.push(nx, ny, nz);
      uvs.push(t, j / radialSegments);
    }
  }

  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = (radialSegments + 1) * (i - 1) + (j - 1);
      const b = (radialSegments + 1) * i + (j - 1);
      const c = (radialSegments + 1) * i + j;
      const d = (radialSegments + 1) * (i - 1) + j;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * 真实曲面的花瓣/叶片：有弧度、有中脊折叠、有厚度感（双面材质）。
 * 不是平面 billboard，也不是矩形纸片。
 */
export function petalGeometry({
  length = 0.1,
  width = 0.055,
  cup = 0.02,
  ridge = 0.01,
  twist = 0.0,
  segW = 3,
  segL = 4
} = {}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segL; iv++) {
    const v = iv / segL;
    // 花瓣轮廓：基部窄，中段最宽，末端圆润收拢
    const shape = 0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, Math.pow(v, 0.72) * 0.94 + 0.03));
    for (let iu = 0; iu <= segW; iu++) {
      const u = (iu / segW) * 2 - 1;
      const x = u * (width * 0.5) * shape;
      const z = v * length;
      const fold = ridge * (1 - Math.abs(u)) * Math.sin(Math.PI * Math.min(1, v * 1.3));
      const y = -cup * v * v + fold + twist * u * v * v;
      positions.push(x, y, z);
      uvs.push(iu / segW, v);
    }
  }

  const stride = segW + 1;
  for (let iv = 0; iv < segL; iv++) {
    for (let iu = 0; iu < segW; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** 给几何体整体染色（顶点色），用于花朵喉部渐暗等细节 */
export function tintGeometry(geo, colorFn) {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = colorFn(pos.getX(i), pos.getY(i), pos.getZ(i));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function merge(geos) {
  return mergeGeometries(geos, false);
}

/** 统一几何体属性集合，便于合并 */
export function normalizeForMerge(geo) {
  if (!geo.attributes.uv) {
    const count = geo.attributes.position.count;
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.color) {
    const count = geo.attributes.position.count;
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  return geo;
}

/** 简易接触阴影贴片：accepted decal，用来补充柔和接触遮蔽 */
export function makeContactDecal(texture, w, d, opacity = 0.6) {
  const geo = new THREE.PlaneGeometry(w, d);
  const mat = new THREE.MeshPhysicalMaterial({
    map: texture,
    color: 0x1f191c,
    transparent: true,
    opacity,
    roughness: 1,
    metalness: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;
  return mesh;
}
