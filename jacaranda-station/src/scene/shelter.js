import * as THREE from 'three';
import { SHELTER_POS, LAYOUT } from '../config.js';
import { roundedBox, merge, normalizeForMerge } from '../lib/geometry.js';
import { getFloraAssets } from './flora.js';
import { mulberry32, rand, pick } from '../lib/rng.js';

function makeSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eee5d7';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(112,90,124,0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 108);
  ctx.fillStyle = '#53405f';
  ctx.font = '500 54px "Songti SC", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('蓝 花 楹 站 · 3', 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 模块 3：米白色候车亭 + 木条长椅 + 小物
 */
export function createShelter(materials) {
  const group = new THREE.Group();
  group.name = 'shelter';
  group.position.set(SHELTER_POS.x, LAYOUT.sidewalkTop, SHELTER_POS.z);

  const padTop = 0.055;

  /* ---------- 石材垫台 ---------- */
  const pad = new THREE.Mesh(roundedBox(3.5, padTop, 1.9, 0.02, 2), materials.creamDark);
  pad.position.y = padTop / 2;
  pad.receiveShadow = true;
  pad.castShadow = true;
  group.add(pad);

  /* ---------- 细立柱 ---------- */
  const colGeo = new THREE.CylinderGeometry(0.052, 0.058, 2.2, 10);
  const columns = new THREE.Group();
  for (const x of [-1.45, 1.45]) {
    for (const z of [-0.62, 0.62]) {
      const col = new THREE.Mesh(colGeo, materials.cream);
      col.position.set(x, padTop + 1.1, z);
      col.castShadow = true;
      col.receiveShadow = true;
      columns.add(col);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.05, 10), materials.metalSoft);
      foot.position.set(x, padTop + 0.025, z);
      columns.add(foot);
    }
  }
  group.add(columns);

  /* ---------- 轻薄平顶 ---------- */
  const roof = new THREE.Mesh(roundedBox(3.42, 0.09, 1.66, 0.035, 3), materials.cream);
  roof.position.set(0, padTop + 2.24, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const roofUnder = new THREE.Mesh(roundedBox(3.2, 0.035, 1.44, 0.015, 2), materials.creamDark);
  roofUnder.position.set(0, padTop + 2.19, 0);
  group.add(roofUnder);

  // 顶面细肋与四面收边
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 1.5), materials.creamDark);
    rib.position.set(i * 0.62, padTop + 2.294, 0);
    group.add(rib);
  }
  const edgeParts = [
    new THREE.BoxGeometry(3.46, 0.014, 0.035).translate(0, 0, 0.845),
    new THREE.BoxGeometry(3.46, 0.014, 0.035).translate(0, 0, -0.845),
    new THREE.BoxGeometry(0.035, 0.014, 1.66).translate(1.723, 0, 0),
    new THREE.BoxGeometry(0.035, 0.014, 1.66).translate(-1.723, 0, 0)
  ];
  const roofTrim = new THREE.Mesh(merge(edgeParts.map(normalizeForMerge)), materials.creamDark);
  roofTrim.position.y = padTop + 2.292;
  group.add(roofTrim);

  /* ---------- 广告背板 + 竖版海报 ---------- */
  const panel = new THREE.Mesh(roundedBox(2.42, 1.68, 0.09, 0.02, 2), materials.adPanel);
  panel.position.set(0, padTop + 1.28, -0.62);
  panel.castShadow = true;
  group.add(panel);

  const posterSide = materials.adPanel;
  const posterMats = [posterSide, posterSide, posterSide, posterSide, materials.poster, posterSide];
  const posterMesh = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.4, 0.022), posterMats);
  posterMesh.position.set(0, padTop + 1.3, -0.56);
  posterMesh.name = 'poster';
  group.add(posterMesh);

  // 竖版海报的铜色细框
  const frameParts = [
    new THREE.BoxGeometry(1.1, 0.025, 0.035).translate(0, 0.715, 0),
    new THREE.BoxGeometry(1.1, 0.025, 0.035).translate(0, -0.715, 0),
    new THREE.BoxGeometry(0.025, 1.45, 0.035).translate(-0.54, 0, 0),
    new THREE.BoxGeometry(0.025, 1.45, 0.035).translate(0.54, 0, 0)
  ];
  const frame = new THREE.Mesh(merge(frameParts.map(normalizeForMerge)), materials.brass);
  frame.position.set(0, padTop + 1.3, -0.548);
  frame.castShadow = true;
  group.add(frame);

  // 背板下方的细铜线与小站牌，避免大面积留白
  const panelTrim = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.012, 0.012), materials.brass);
  panelTrim.position.set(0, padTop + 0.48, -0.57);
  group.add(panelTrim);
  const kmPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.014), materials.posterFrame);
  kmPlate.position.set(0.92, padTop + 0.68, -0.568);
  group.add(kmPlate);
  const kmDot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 12), materials.brass);
  kmDot.rotation.x = Math.PI / 2;
  kmDot.position.set(0.92, padTop + 0.68, -0.559);
  group.add(kmDot);

  /* ---------- 木条长椅 ---------- */
  const bench = new THREE.Group();
  bench.position.set(0, 0, 0.2);
  const benchY = padTop + 0.45;
  const slatGeo = new THREE.BoxGeometry(2.02, 0.042, 0.13);
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(slatGeo, materials.benchWood);
    slat.position.set(0, benchY, -0.26 + i * 0.13);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }
  // 椅腿
  for (const x of [-0.82, 0.82]) {
    const legTop = new THREE.Mesh(roundedBox(0.07, 0.06, 0.5, 0.015, 2), materials.benchMetal);
    legTop.position.set(x, benchY - 0.05, 0);
    bench.add(legTop);
    for (const z of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), materials.benchMetal);
      leg.position.set(x, padTop + 0.24, z);
      leg.castShadow = true;
      bench.add(leg);
    }
  }
  // 横撑
  const brace = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.04), materials.benchMetal);
  brace.position.set(0, padTop + 0.12, 0);
  bench.add(brace);
  group.add(bench);

  /* ---------- 杂志 ---------- */
  const mags = [
    { x: 0.36, z: -0.08, r: 0.18, m: materials.magazineA },
    { x: 0.52, z: 0.02, r: -0.1, m: materials.magazineB },
    { x: 0.22, z: 0.06, r: 0.52, m: materials.magazineC }
  ];
  mags.forEach((mg) => {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.31), mg.m);
    mag.position.set(mg.x, benchY + 0.032, mg.z);
    mag.rotation.y = mg.r;
    mag.castShadow = true;
    bench.add(mag);
    const pageEdge = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.006, 0.3), materials.paper);
    pageEdge.position.set(mg.x + 0.004, benchY + 0.024, mg.z);
    pageEdge.rotation.y = mg.r;
    bench.add(pageEdge);
  });

  /* ---------- 包装花束 ---------- */
  const flora = getFloraAssets();
  const rng = mulberry32(404);
  const bouquet = new THREE.Group();
  bouquet.position.set(-0.62, benchY + 0.02, 0.0);
  bouquet.rotation.z = -0.08;

  const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.28, 9, 1, true), materials.paperShadow);
  wrap.rotation.x = Math.PI;
  wrap.position.y = 0.14;
  wrap.castShadow = true;
  bouquet.add(wrap);
  const wrapBand = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 10, 1, true), materials.brass);
  wrapBand.position.y = 0.12;
  bouquet.add(wrapBand);

  const flowerMats = [];
  const leafMats = [];
  const flowerCols = [];
  const leafCols = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < 9; i++) {
    const dir = new THREE.Vector3(rand(rng, -0.8, 0.8), rand(rng, 0.5, 1.2), rand(rng, -0.8, 0.8)).normalize();
    tmp.position.set(rand(rng, -0.07, 0.07), rand(rng, 0.24, 0.4), rand(rng, -0.07, 0.07));
    tmp.quaternion.setFromUnitVectors(up, dir);
    tmp.rotateY(rand(rng, 0, Math.PI * 2));
    tmp.scale.setScalar(rand(rng, 0.7, 1.0));
    tmp.updateMatrix();
    flowerMats.push(tmp.matrix.clone());
    flowerCols.push(new THREE.Color(pick(rng, flora.palette)));
  }
  for (let i = 0; i < 7; i++) {
    const dir = new THREE.Vector3(rand(rng, -1, 1), rand(rng, 0.2, 0.8), rand(rng, -1, 1)).normalize();
    tmp.position.set(rand(rng, -0.09, 0.09), rand(rng, 0.22, 0.36), rand(rng, -0.09, 0.09));
    tmp.quaternion.setFromUnitVectors(up, dir);
    tmp.rotateY(rand(rng, 0, Math.PI * 2));
    tmp.scale.set(rand(rng, 0.7, 1.0), rand(rng, 0.9, 1.3), rand(rng, 0.7, 1.0));
    tmp.updateMatrix();
    leafMats.push(tmp.matrix.clone());
    leafCols.push(new THREE.Color().setHSL(0.29, 0.3, 0.28 + rng() * 0.1));
  }
  const fm = new THREE.InstancedMesh(flora.flowerGeo, flora.flowerMat, flowerMats.length);
  flowerMats.forEach((m, i) => {
    fm.setMatrixAt(i, m);
    fm.setColorAt(i, flowerCols[i]);
  });
  fm.instanceMatrix.needsUpdate = true;
  if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
  bouquet.add(fm);
  const lm = new THREE.InstancedMesh(flora.leafGeo, flora.leafMat, leafMats.length);
  leafMats.forEach((m, i) => {
    lm.setMatrixAt(i, m);
    lm.setColorAt(i, leafCols[i]);
  });
  lm.instanceMatrix.needsUpdate = true;
  if (lm.instanceColor) lm.instanceColor.needsUpdate = true;
  bouquet.add(lm);
  bench.add(bouquet);

  /* ---------- 亭旁花池，填补中央空地 ---------- */
  const planter = new THREE.Group();
  planter.position.set(2.95, 0, 1.5);
  const planterBody = new THREE.Mesh(roundedBox(1.3, 0.42, 0.62, 0.045, 3), materials.creamDark);
  planterBody.position.y = 0.21;
  planterBody.castShadow = true;
  planterBody.receiveShadow = true;
  planter.add(planterBody);
  const planterRim = new THREE.Mesh(roundedBox(1.36, 0.06, 0.68, 0.02, 2), materials.curb);
  planterRim.position.y = 0.42;
  planterRim.castShadow = true;
  planter.add(planterRim);
  const planterSoil = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.5), materials.soil);
  planterSoil.position.y = 0.4;
  planter.add(planterSoil);

  const bushFlowerMats = [];
  const bushFlowerCols = [];
  const bushLeafMats = [];
  const bushLeafCols = [];
  const brng = mulberry32(818);
  const btmp = new THREE.Object3D();
  const bup = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 54; i++) {
    const a = brng() * Math.PI * 2;
    const r = Math.pow(brng(), 0.6) * 0.48;
    const dir = new THREE.Vector3(rand(brng, -0.8, 0.8), rand(brng, 0.3, 1), rand(brng, -0.8, 0.8)).normalize();
    btmp.position.set(Math.cos(a) * r, rand(brng, 0.55, 0.95), Math.sin(a) * r * 0.55);
    btmp.quaternion.setFromUnitVectors(bup, dir);
    btmp.rotateY(rand(brng, 0, Math.PI * 2));
    btmp.scale.setScalar(rand(brng, 0.65, 0.95));
    btmp.updateMatrix();
    bushFlowerMats.push(btmp.matrix.clone());
    bushFlowerCols.push(new THREE.Color(pick(brng, flora.palette)));
  }
  for (let i = 0; i < 46; i++) {
    const a = brng() * Math.PI * 2;
    const r = Math.pow(brng(), 0.6) * 0.46;
    const dir = new THREE.Vector3(rand(brng, -1, 1), rand(brng, 0.1, 0.9), rand(brng, -1, 1)).normalize();
    btmp.position.set(Math.cos(a) * r, rand(brng, 0.48, 0.88), Math.sin(a) * r * 0.55);
    btmp.quaternion.setFromUnitVectors(bup, dir);
    btmp.rotateY(rand(brng, 0, Math.PI * 2));
    btmp.scale.set(rand(brng, 0.6, 0.9), rand(brng, 0.8, 1.1), rand(brng, 0.6, 0.9));
    btmp.updateMatrix();
    bushLeafMats.push(btmp.matrix.clone());
    bushLeafCols.push(new THREE.Color().setHSL(0.28 + brng() * 0.05, 0.28, 0.24 + brng() * 0.08));
  }
  const bushFlowers = new THREE.InstancedMesh(flora.flowerGeo, flora.flowerMat, bushFlowerMats.length);
  bushFlowerMats.forEach((m, i) => {
    bushFlowers.setMatrixAt(i, m);
    bushFlowers.setColorAt(i, bushFlowerCols[i]);
  });
  bushFlowers.instanceMatrix.needsUpdate = true;
  if (bushFlowers.instanceColor) bushFlowers.instanceColor.needsUpdate = true;
  planter.add(bushFlowers);
  const bushLeaves = new THREE.InstancedMesh(flora.leafGeo, flora.leafMat, bushLeafMats.length);
  bushLeafMats.forEach((m, i) => {
    bushLeaves.setMatrixAt(i, m);
    bushLeaves.setColorAt(i, bushLeafCols[i]);
  });
  bushLeaves.instanceMatrix.needsUpdate = true;
  if (bushLeaves.instanceColor) bushLeaves.instanceColor.needsUpdate = true;
  planter.add(bushLeaves);
  const planterShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.95), materials.contactShadow);
  planterShadow.rotation.x = -Math.PI / 2;
  planterShadow.position.y = 0.004;
  planterShadow.renderOrder = 2;
  planter.add(planterShadow);
  group.add(planter);

  /* ---------- 吊挂站牌 ---------- */
  const signMat = new THREE.MeshPhysicalMaterial({
    map: makeSignTexture(),
    color: 0xffffff,
    roughness: 0.6,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 0.03), signMat);
  sign.position.set(-0.55, padTop + 2.03, 0.58);
  sign.castShadow = true;
  group.add(sign);
  for (const dx of [-0.34, 0.34]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), materials.brass);
    rod.position.set(-0.55 + dx, padTop + 2.2, 0.58);
    group.add(rod);
  }

  /* ---------- 长椅接触阴影 ---------- */
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.0), materials.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, padTop + 0.006, 0.28);
  shadow.renderOrder = 2;
  shadow.material = materials.contactShadow;
  group.add(shadow);

  // 夜间候车亭暖灯（初始关闭）
  const shelterLight = new THREE.PointLight(0xffc07a, 0, 3.6, 2);
  shelterLight.position.set(0, padTop + 2.05, 0.1);
  group.add(shelterLight);

  return {
    group,
    posterMesh,
    posterMaterial: materials.poster,
    posterPages: materials._posterPages,
    shelterLight,
    benchY
  };
}
