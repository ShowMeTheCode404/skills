import * as THREE from 'three';
import { BASE, LAYOUT, TREE_SPOTS } from '../config.js';
import { roundedBox } from '../lib/geometry.js';

function makePlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 200;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 200);
  g.addColorStop(0, '#d9bd8a');
  g.addColorStop(0.5, '#c2a26c');
  g.addColorStop(1, '#a98853');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 200);
  ctx.strokeStyle = 'rgba(84,63,37,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 996, 172);
  ctx.fillStyle = 'rgba(66,49,30,0.82)';
  ctx.font = '500 52px "Songti SC", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('蓝花楹花季 · 昆明站', 512, 88);
  ctx.font = '30px "Songti SC", serif';
  ctx.fillStyle = 'rgba(66,49,30,0.6)';
  ctx.fillText('JACARANDA  STATION   ·   KM 0426', 512, 142);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 模块 2：实体底座地台系统
 * 木底座 → 瓷砖人行道 → 窄道路 → 路缘石 → 树池格栅 → 排水口 → 停车标线
 */
export function createBase(materials) {
  const group = new THREE.Group();
  group.name = 'base';

  const W = BASE.width;
  const D = BASE.depth;
  const ySide = LAYOUT.sidewalkTop;
  const yRoad = LAYOUT.roadTop;
  const sidewalkDepth = LAYOUT.sidewalkZTo - LAYOUT.sidewalkZFrom;
  const sidewalkCenterZ = (LAYOUT.sidewalkZFrom + LAYOUT.sidewalkZTo) / 2;

  /* ---------- 木质底座（有实体厚度） ---------- */
  const slab = new THREE.Mesh(
    roundedBox(W, BASE.height, D, BASE.radius, 5),
    materials.wood
  );
  slab.position.set(0, -BASE.height / 2, 0);
  slab.castShadow = true;
  slab.receiveShadow = true;
  group.add(slab);

  /* ---------- 米灰色瓷砖人行道（薄实体层） ---------- */
  const sidewalk = new THREE.Mesh(
    roundedBox(W - 0.14, ySide, sidewalkDepth - 0.02, 0.025, 2),
    materials.tile
  );
  sidewalk.position.set(0, ySide / 2, sidewalkCenterZ);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  /* ---------- 深蓝灰窄道路 ---------- */
  const roadDepth = LAYOUT.roadZTo - LAYOUT.roadZFrom;
  const road = new THREE.Mesh(
    roundedBox(W - 0.14, yRoad, roadDepth, 0.02, 2),
    materials.asphalt
  );
  road.position.set(0, yRoad / 2, (LAYOUT.roadZFrom + LAYOUT.roadZTo) / 2);
  road.receiveShadow = true;
  group.add(road);

  /* ---------- 路缘石 ---------- */
  const curb = new THREE.Mesh(
    roundedBox(W - 0.1, LAYOUT.curbHeight, LAYOUT.curbWidth, 0.028, 2),
    materials.curb
  );
  curb.position.set(0, LAYOUT.curbHeight / 2, LAYOUT.curbZ);
  curb.castShadow = true;
  curb.receiveShadow = true;
  group.add(curb);

  // 路缘石分缝
  const jointGeo = new THREE.BoxGeometry(0.012, LAYOUT.curbHeight - 0.03, LAYOUT.curbWidth + 0.004);
  const joints = new THREE.InstancedMesh(jointGeo, materials.curbJoint, 12);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    dummy.position.set(-6.3 + i * 1.15, LAYOUT.curbHeight / 2 - 0.01, LAYOUT.curbZ);
    dummy.updateMatrix();
    joints.setMatrixAt(i, dummy.matrix);
  }
  joints.instanceMatrix.needsUpdate = true;
  group.add(joints);

  /* ---------- 停车标线（实体薄片，贴在路面上） ---------- */
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e0d2,
    roughness: 0.82,
    metalness: 0,
    envMapIntensity: 0.5
  });
  const lineY = yRoad + 0.006;
  const bayLineGeo = new THREE.BoxGeometry(0.085, 0.006, roadDepth - 0.24);
  for (const x of [1.55, 6.95]) {
    const line = new THREE.Mesh(bayLineGeo, paintMat);
    line.position.set(x, lineY, (LAYOUT.roadZFrom + LAYOUT.roadZTo) / 2 + 0.04);
    line.receiveShadow = true;
    group.add(line);
  }
  const bayDashGeo = new THREE.BoxGeometry(0.06, 0.006, 0.5);
  const dashA = new THREE.Mesh(bayDashGeo, paintMat);
  dashA.position.set(4.25, lineY, LAYOUT.roadZFrom + 0.2);
  group.add(dashA);
  const dashB = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.006, 0.06), paintMat);
  dashB.position.set(1.55, lineY, LAYOUT.roadZTo - 0.12);
  group.add(dashB);
  const dashC = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.006, 0.06), paintMat);
  dashC.position.set(6.95, lineY, LAYOUT.roadZTo - 0.12);
  group.add(dashC);

  /* ---------- 排水口 ---------- */
  const drain = new THREE.Group();
  const drainBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.022, 0.3), materials.metalDark);
  drainBase.position.y = ySide + 0.004;
  drainBase.receiveShadow = true;
  drain.add(drainBase);
  const slotGeo = new THREE.BoxGeometry(0.5, 0.014, 0.028);
  for (let i = 0; i < 5; i++) {
    const slot = new THREE.Mesh(slotGeo, materials.grateHi);
    slot.position.set(0, ySide + 0.017, -0.1 + i * 0.05);
    drain.add(slot);
  }
  const drainRim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.012, 0.4), materials.curb);
  drainRim.position.y = ySide + 0.002;
  drainRim.rotation.y = 0.02;
  drain.add(drainRim);
  drainBase.renderOrder = 3;
  drain.position.set(-1.35, 0, 2.38);
  group.add(drain);

  /* ---------- 树池（土 + 格栅） ---------- */
  const pitSize = 1.02;
  const pitters = TREE_SPOTS;
  const frameMat = materials.grate;
  const frameGeoX = new THREE.BoxGeometry(pitSize, 0.035, 0.05);
  const frameGeoZ = new THREE.BoxGeometry(0.05, 0.035, pitSize);
  const frames = new THREE.InstancedMesh(frameGeoX, frameMat, pitters.length * 2);
  const framesZ = new THREE.InstancedMesh(frameGeoZ, frameMat, pitters.length * 2);

  const slatGeoX = new THREE.BoxGeometry(pitSize - 0.12, 0.022, 0.026);
  const slatGeoZ = new THREE.BoxGeometry(0.026, 0.022, pitSize - 0.12);
  const slatsPerDir = 7;
  const slatsX = new THREE.InstancedMesh(slatGeoX, materials.grate, pitters.length * slatsPerDir);
  const slatsZ = new THREE.InstancedMesh(slatGeoZ, materials.grate, pitters.length * slatsPerDir);

  const soilGeo = new THREE.BoxGeometry(pitSize - 0.06, 0.05, pitSize - 0.06);
  const soil = new THREE.InstancedMesh(soilGeo, materials.soil, pitters.length);

  let fi = 0;
  let si = 0;
  pitters.forEach((spot, index) => {
    const yF = ySide + 0.018;
    dummy.position.set(spot.x, yF, spot.z - pitSize / 2);
    dummy.updateMatrix();
    frames.setMatrixAt(fi++, dummy.matrix);
    dummy.position.set(spot.x, yF, spot.z + pitSize / 2);
    dummy.updateMatrix();
    frames.setMatrixAt(fi++, dummy.matrix);
    dummy.position.set(spot.x - pitSize / 2, yF, spot.z);
    dummy.updateMatrix();
    framesZ.setMatrixAt(index * 2, dummy.matrix);
    dummy.position.set(spot.x + pitSize / 2, yF, spot.z);
    dummy.updateMatrix();
    framesZ.setMatrixAt(index * 2 + 1, dummy.matrix);

    for (let k = 0; k < slatsPerDir; k++) {
      const off = -pitSize * 0.5 + 0.12 + (k / (slatsPerDir - 1)) * (pitSize - 0.24);
      dummy.position.set(spot.x, ySide + 0.012, spot.z + off);
      dummy.updateMatrix();
      slatsX.setMatrixAt(si, dummy.matrix);
      dummy.position.set(spot.x + off, ySide + 0.012, spot.z);
      dummy.updateMatrix();
      slatsZ.setMatrixAt(si, dummy.matrix);
      si++;
    }

    dummy.position.set(spot.x, ySide - 0.006, spot.z);
    dummy.updateMatrix();
    soil.setMatrixAt(index, dummy.matrix);
  });
  frames.instanceMatrix.needsUpdate = true;
  framesZ.instanceMatrix.needsUpdate = true;
  slatsX.instanceMatrix.needsUpdate = true;
  slatsZ.instanceMatrix.needsUpdate = true;
  soil.instanceMatrix.needsUpdate = true;
  soil.receiveShadow = true;
  group.add(soil, frames, framesZ, slatsX, slatsZ);

  /* ---------- 底座铜牌 ---------- */
  const plaqueMat = new THREE.MeshPhysicalMaterial({
    map: makePlaqueTexture(),
    color: 0xffffff,
    metalness: 0.35,
    roughness: 0.4,
    envMapIntensity: 1.2
  });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 0.018), plaqueMat);
  plaque.position.set(-4.55, -0.34, D / 2 + 0.002);
  group.add(plaque);

  // 底座侧面的细微收边线，强调手作模型质感
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: 0x4f4136,
    roughness: 0.7,
    metalness: 0.1
  });
  const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.008, 0.035, D + 0.008), trimMat);
  trim.position.y = -0.09;
  group.add(trim);

  return { group, sidewalkTop: ySide, roadTop: yRoad };
}
