import * as THREE from 'three';
import { BUS_POS, LAYOUT } from '../config.js';
import { roundedBox, taperedTubeGeometry, merge, normalizeForMerge } from '../lib/geometry.js';
import { getFloraAssets } from './flora.js';
import { mulberry32, rand, pick } from '../lib/rng.js';

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function cylinder(radius, height, mat, axis = 'y', x = 0, y = 0, z = 0, seg = 12) {
  const geo = new THREE.CylinderGeometry(radius, radius, height, seg);
  if (axis === 'z') geo.rotateX(Math.PI / 2);
  if (axis === 'x') geo.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

/**
 * 模块 3：淡紫色双层观光巴士
 * 车头朝左（-X），下层封闭车窗 + 上层露天观光座与花束栏杆
 */
export function createBus(materials) {
  const group = new THREE.Group();
  group.name = 'bus';
  const local = new THREE.Group();
  group.add(local);
  group.position.set(BUS_POS.x, LAYOUT.roadTop, BUS_POS.z);

  const L = 4.7;
  const W = 1.34;
  const lowerTop = 1.44;

  /* ---------------- 底盘与车体 ---------------- */
  const chassis = mesh(roundedBox(L - 0.16, 0.26, W - 0.12, 0.06, 2), materials.metalDark, 0, 0.44, 0);
  chassis.castShadow = true;
  local.add(chassis);

  // 下层：下裙板 / 上沿 / 前后围板（留出整面窗洞，便于看到车内）
  const sill = mesh(roundedBox(L, 0.26, W, 0.07, 3), materials.lavenderPaint, 0, 0.62, 0);
  sill.castShadow = true;
  sill.receiveShadow = true;
  local.add(sill);

  const topBand = mesh(roundedBox(L, 0.16, W, 0.06, 3), materials.lavenderPaint, 0, lowerTop - 0.06, 0);
  topBand.castShadow = true;
  local.add(topBand);

  // 四根车角立柱，让前后挡风玻璃真正通透
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pillar = mesh(
        roundedBox(0.15, 0.86, 0.12, 0.03, 2),
        materials.lavenderPaint,
        sx * (L / 2 - 0.08),
        1.02,
        sz * (W / 2 - 0.05)
      );
      pillar.castShadow = true;
      local.add(pillar);
    }
  }

  // 车头/车尾包角与保险杠
  for (const sx of [-1, 1]) {
    const bumper = mesh(roundedBox(0.16, 0.22, W - 0.02, 0.05, 2), materials.metalSoft, sx * (L / 2 + 0.03), 0.5, 0);
    bumper.castShadow = true;
    local.add(bumper);
    const nose = mesh(roundedBox(0.2, 0.24, W, 0.08, 3), materials.lavenderPaint, sx * (L / 2 - 0.02), 0.61, 0);
    nose.castShadow = true;
    local.add(nose);
  }

  // 下层车内底板
  const floor = mesh(roundedBox(L - 0.3, 0.06, W - 0.14, 0.02, 2), materials.interior, 0, 0.78, 0);
  floor.receiveShadow = true;
  local.add(floor);

  /* ---------------- 下层车窗与窗框 ---------------- */
  const sideZ = W / 2 + 0.012;
  const winBottom = 0.76;
  const winTop = 1.36;
  const winH = winTop - winBottom;
  const winY = (winTop + winBottom) / 2;
  const panes = [-1.72, -0.86, 0.0, 0.86, 1.72];
  const paneW = 0.74;

  for (const side of [-1, 1]) {
    for (const px of panes) {
      const glass = mesh(new THREE.BoxGeometry(paneW, winH - 0.06, 0.012), materials.glass, px, winY, side * sideZ);
      glass.renderOrder = 1;
      local.add(glass);
    }
    // 窗框
    const frameParts = [];
    for (const px of [-2.12, ...panes.map((p) => p + 0.425), 2.12]) {
      frameParts.push(new THREE.BoxGeometry(0.05, winH + 0.08, 0.045).translate(px, winY, side * (sideZ + 0.002)));
    }
    frameParts.push(new THREE.BoxGeometry(L - 0.2, 0.05, 0.05).translate(0, winTop + 0.035, side * (sideZ + 0.002)));
    frameParts.push(new THREE.BoxGeometry(L - 0.2, 0.05, 0.05).translate(0, winBottom - 0.03, side * (sideZ + 0.002)));
    const frames = new THREE.Mesh(merge(frameParts.map(normalizeForMerge)), materials.cream);
    frames.castShadow = true;
    local.add(frames);
  }

  // 前挡风与后窗
  const windshield = mesh(new THREE.BoxGeometry(0.02, winH - 0.06, W - 0.18), materials.glass, -L / 2 - 0.008, winY, 0);
  local.add(windshield);
  const rearGlass = mesh(new THREE.BoxGeometry(0.02, winH - 0.08, W - 0.2), materials.glass, L / 2 + 0.008, winY, 0);
  local.add(rearGlass);

  // 车门（右侧靠前，带框和透明玻璃）
  const door = new THREE.Group();
  door.position.set(-1.62, winY, sideZ + 0.012);
  const doorGlass = mesh(new THREE.BoxGeometry(0.66, winH + 0.12, 0.012), materials.glass, 0, 0, 0);
  door.add(doorGlass);
  const doorFrameParts = [
    new THREE.BoxGeometry(0.05, winH + 0.22, 0.05).translate(-0.35, 0, 0.004),
    new THREE.BoxGeometry(0.05, winH + 0.22, 0.05).translate(0.35, 0, 0.004),
    new THREE.BoxGeometry(0.75, 0.05, 0.05).translate(0, (winH + 0.17) / 2, 0.004),
    new THREE.BoxGeometry(0.75, 0.05, 0.05).translate(0, -(winH + 0.17) / 2, 0.004)
  ];
  const doorFrame = new THREE.Mesh(merge(doorFrameParts.map(normalizeForMerge)), materials.cream);
  door.add(doorFrame);
  const doorBar = mesh(new THREE.BoxGeometry(0.04, winH + 0.2, 0.045), materials.cream, 0.06, 0, 0.008);
  door.add(doorBar);
  local.add(door);

  /* ---------------- 车内座椅 ---------------- */
  const seatParts = [];
  const seatBackParts = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const sx = -1.15 + i * 0.92;
      seatParts.push(roundedBox(0.46, 0.1, 0.38, 0.03, 2).translate(sx, 0.86, side * 0.32));
      seatBackParts.push(roundedBox(0.11, 0.44, 0.38, 0.03, 2).translate(sx + 0.26, 1.04, side * 0.32));
    }
  }
  const seatMesh = new THREE.Mesh(merge(seatParts.map(normalizeForMerge)), materials.seat);
  seatMesh.receiveShadow = true;
  const seatBacks = new THREE.Mesh(merge(seatBackParts.map(normalizeForMerge)), materials.seat);
  seatBacks.castShadow = true;
  local.add(seatMesh, seatBacks);

  // 车内扶手
  const railParts = [];
  for (const side of [-1, 1]) {
    railParts.push(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 8).translate(0, 1.1, side * 0.6));
    railParts.push(new THREE.CylinderGeometry(0.012, 0.012, 2.8, 8).rotateZ(Math.PI / 2).translate(0.2, 1.52, side * 0.6));
  }
  local.add(new THREE.Mesh(merge(railParts.map(normalizeForMerge)), materials.brass));

  // 车内暖光条（夜间开启）
  const warmStrips = [];
  for (const zz of [-0.44, 0.44]) {
    const strip = mesh(new THREE.BoxGeometry(L - 1.2, 0.025, 0.06), materials.warmLightStrip, 0, lowerTop - 0.11, zz);
    warmStrips.push(strip);
    local.add(strip);
  }

  /* ---------------- 上层露天观光层 ---------------- */
  const upperFloor = mesh(roundedBox(L + 0.02, 0.1, W + 0.04, 0.04, 2), materials.lavenderDeep, 0, 1.49, 0);
  upperFloor.castShadow = true;
  upperFloor.receiveShadow = true;
  local.add(upperFloor);

  const upperRailParts = [];
  const railTopY = 2.12;
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 8; i++) {
      const px = -2.18 + (i / 8) * 4.36;
      upperRailParts.push(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8).translate(px, 1.85, side * (W / 2 - 0.02)));
    }
    upperRailParts.push(
      new THREE.CylinderGeometry(0.022, 0.022, 4.44, 10).rotateZ(Math.PI / 2).translate(0, railTopY, side * (W / 2 - 0.02))
    );
    upperRailParts.push(
      new THREE.CylinderGeometry(0.011, 0.011, 4.42, 8).rotateZ(Math.PI / 2).translate(0, 1.78, side * (W / 2 - 0.02))
    );
  }
  // 后侧栏杆
  for (let i = 0; i <= 3; i++) {
    upperRailParts.push(
      new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8).translate(L / 2 - 0.02, 1.85, -W / 2 + 0.04 + (i / 3) * (W - 0.08))
    );
  }
  upperRailParts.push(
    new THREE.CylinderGeometry(0.022, 0.022, W - 0.06, 10).rotateX(Math.PI / 2).translate(L / 2 - 0.02, railTopY, 0)
  );
  // 前侧矮挡板
  const frontBoard = mesh(roundedBox(0.05, 0.26, W - 0.04, 0.02, 2), materials.lavenderDeep, -L / 2 + 0.05, 1.66, 0);
  local.add(frontBoard);
  const railing = new THREE.Mesh(merge(upperRailParts.map(normalizeForMerge)), materials.brass);
  railing.castShadow = true;
  local.add(railing);

  // 上层座椅（露天）
  const upSeatParts = [];
  const upBackParts = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const sx = -1.05 + i * 0.92;
      upSeatParts.push(roundedBox(0.46, 0.11, 0.36, 0.035, 2).translate(sx, 1.595, side * 0.3));
      upBackParts.push(roundedBox(0.12, 0.4, 0.36, 0.035, 2).translate(sx + 0.26, 1.8, side * 0.3));
    }
  }
  const upSeats = new THREE.Mesh(merge(upSeatParts.map(normalizeForMerge)), materials.seatLight);
  upSeats.castShadow = true;
  const upBacks = new THREE.Mesh(merge(upBackParts.map(normalizeForMerge)), materials.seatLight);
  upBacks.castShadow = true;
  local.add(upSeats, upBacks);

  /* ---------------- 车轮 / 后视镜 / 灯具 ---------------- */
  const wheels = new THREE.Group();
  for (const sx of [-1.5, 1.5]) {
    for (const sz of [-1, 1]) {
      const wheel = new THREE.Group();
      const tire = cylinder(0.345, 0.2, materials.tire, 'z', 0, 0, 0, 20);
      tire.castShadow = true;
      wheel.add(tire);
      wheel.add(cylinder(0.215, 0.204, materials.rim, 'z', 0, 0, 0, 16));
      wheel.add(cylinder(0.06, 0.208, materials.metalDark, 'z', 0, 0, 0, 10));
      wheel.position.set(sx, 0.345, sz * (W / 2 - 0.04));
      wheels.add(wheel);
    }
  }
  local.add(wheels);

  // 轮眉
  for (const sx of [-1.5, 1.5]) {
    for (const sz of [-1, 1]) {
      const fender = mesh(
        new THREE.TorusGeometry(0.39, 0.055, 6, 14, Math.PI),
        materials.lavenderDeep,
        sx,
        0.345,
        sz * (W / 2 + 0.005)
      );
      fender.rotation.set(0, 0, 0);
      fender.castShadow = true;
      local.add(fender);
    }
  }

  // 后视镜
  for (const sz of [-1, 1]) {
    const arm = cylinder(0.018, 0.34, materials.metalDark, 'z', -L / 2 + 0.3, 1.3, sz * (W / 2 + 0.08), 8);
    arm.rotation.x = 0;
    local.add(arm);
    const mirror = mesh(roundedBox(0.06, 0.22, 0.13, 0.02, 2), materials.metalDark, -L / 2 + 0.3, 1.3, sz * (W / 2 + 0.24));
    local.add(mirror);
    const mirrorGlass = mesh(new THREE.BoxGeometry(0.012, 0.17, 0.1), materials.glassClear, -L / 2 + 0.273, 1.3, sz * (W / 2 + 0.24));
    local.add(mirrorGlass);
  }

  // 车头灯 / 尾灯
  for (const sz of [-1, 1]) {
    const head = cylinder(0.075, 0.03, materials.headlight, 'x', -L / 2 - 0.06, 0.72, sz * 0.42, 14);
    local.add(head);
    const tail = mesh(new THREE.BoxGeometry(0.03, 0.1, 0.16), materials.headlight, L / 2 + 0.06, 0.72, sz * 0.42);
    tail.material = materials.headlight.clone();
    tail.material.color.set(0xd96a6a);
    tail.material.emissive.set(0xff5f5f);
    local.add(tail);
  }

  /* ---------------- 栏杆花束（实例化） ---------------- */
  const flora = getFloraAssets();
  const rng = mulberry32(20260426);
  const flowerMats = [];
  const orchidMats = [];
  const leafMats = [];
  const stemGeos = [];
  const flowerColors = [];
  const orchidColors = [];
  const leafColors = [];

  const tmpObj = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);

  const clusterDefs = [
    { x: -1.98, side: 1, len: 0.5, size: 1.15 },
    { x: -1.18, side: 1, len: 0.34, size: 0.92 },
    { x: -0.22, side: 1, len: 0.58, size: 1.22 },
    { x: 0.86, side: 1, len: 0.3, size: 0.86 },
    { x: 1.78, side: 1, len: 0.46, size: 1.05 },
    { x: -1.55, side: -1, len: 0.38, size: 0.95 },
    { x: -0.65, side: -1, len: 0.52, size: 1.12 },
    { x: 0.42, side: -1, len: 0.32, size: 0.88 },
    { x: 1.42, side: -1, len: 0.44, size: 1.02 },
    { x: 2.02, side: 0, len: 0.4, size: 0.9 }
  ];

  const addFlower = (pos, dir, scale, color) => {
    tmpObj.position.copy(pos);
    tmpObj.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    tmpObj.rotateY(rand(rng, 0, Math.PI * 2));
    tmpObj.scale.setScalar(scale);
    tmpObj.updateMatrix();
    flowerMats.push(tmpObj.matrix.clone());
    flowerColors.push(new THREE.Color(color).multiplyScalar(0.92));
  };

  clusterDefs.forEach((cluster) => {
    const zSide = cluster.side === 0 ? -1 : cluster.side;
    const attach = new THREE.Vector3(cluster.x, 2.1, cluster.side === 0 ? -W / 2 + 0.06 : cluster.side * (W / 2 - 0.015));
    const outward = new THREE.Vector3(0, 0, zSide).normalize();

    // 蓬松花团：压在栏杆上方，向外垂
    const bunchCount = 12 + Math.floor(rng() * 6);
    for (let i = 0; i < bunchCount; i++) {
      const p = attach.clone().add(
        new THREE.Vector3(
          rand(rng, -0.26, 0.26) * cluster.size,
          rand(rng, -0.09, 0.13) * cluster.size,
          rand(rng, 0.01, 0.15) * zSide
        )
      );
      const dir = new THREE.Vector3(rand(rng, -0.6, 0.5), rand(rng, 0.15, 0.85), (0.45 + rng() * 0.5) * zSide).normalize();
      addFlower(p, dir, rand(rng, 0.72, 1.06) * cluster.size, pick(rng, flora.palette));
    }
    // 紧贴栏杆的基部花团，避免花束悬空
    for (let i = 0; i < 5; i++) {
      const p = attach.clone().add(
        new THREE.Vector3(rand(rng, -0.24, 0.24), rand(rng, -0.05, 0.04), rand(rng, 0, 0.05) * zSide)
      );
      const dir = new THREE.Vector3(rand(rng, -0.8, 0.8), rand(rng, -0.1, 0.5), (0.5 + rng() * 0.5) * zSide).normalize();
      addFlower(p, dir, rand(rng, 0.66, 0.9) * cluster.size, pick(rng, flora.palette));
    }

    // 垂落花串：每组长度不同
    const strandCount = 2 + (rng() > 0.35 ? 1 : 0);
    for (let s = 0; s < strandCount; s++) {
      const start = new THREE.Vector3(
        cluster.x + rand(rng, -0.2, 0.2),
        2.09,
        (cluster.side === 0 ? -W / 2 - 0.01 : cluster.side * (W / 2 - 0.01)) + rand(rng, 0, 0.04) * zSide
      );
      const length = cluster.len * rand(rng, 0.8, 1.35);
      const bow = rand(rng, 0.06, 0.16) * zSide;
      const curve = new THREE.CatmullRomCurve3([
        start,
        start.clone().add(new THREE.Vector3(rand(rng, -0.06, 0.06), -length * 0.4, bow * 0.7)),
        start.clone().add(new THREE.Vector3(rand(rng, -0.08, 0.08), -length * 0.78, bow)),
        start.clone().add(new THREE.Vector3(rand(rng, -0.05, 0.1), -length, bow * 1.15))
      ]);
      const stem = taperedTubeGeometry(curve, 7, 4, 0.016, 0.006, 1);
      stemGeos.push(normalizeForMerge(stem));

      const n = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        const t = 0.3 + (i / Math.max(1, n - 1)) * 0.65;
        const p = curve.getPointAt(Math.min(1, t));
        const dir = new THREE.Vector3(rand(rng, -0.7, 0.7), rand(rng, -0.5, 0.25), (0.6 + rng() * 0.6) * zSide).normalize();
        addFlower(p, dir, rand(rng, 0.62, 0.9) * cluster.size, pick(rng, flora.palette));
      }

      // 垂落蝴蝶兰
      const orchidN = 1 + Math.floor(rng() * 2);
      for (let i = 0; i < orchidN; i++) {
        const t = 0.6 + rng() * 0.4;
        const p = curve.getPointAt(Math.min(1, t)).add(new THREE.Vector3(rand(rng, -0.04, 0.04), -0.02, rand(rng, 0, 0.05) * zSide));
        tmpObj.position.copy(p);
        const dir = new THREE.Vector3(rand(rng, -0.5, 0.5), rand(rng, -0.55, -0.1), zSide * (0.25 + rng() * 0.5)).normalize();
        tmpObj.quaternion.setFromUnitVectors(up, dir);
        tmpObj.rotateY(rand(rng, 0, Math.PI * 2));
        tmpObj.scale.setScalar(rand(rng, 0.8, 1.08) * cluster.size);
        tmpObj.updateMatrix();
        orchidMats.push(tmpObj.matrix.clone());
        orchidColors.push(new THREE.Color().setHSL(0.68 + rng() * 0.05, 0.15 + rng() * 0.1, 0.82 + rng() * 0.08));
      }

      // 少量绿叶
      const leafN = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < leafN; i++) {
        const t = 0.2 + rng() * 0.75;
        const p = curve.getPointAt(Math.min(1, t)).add(new THREE.Vector3(rand(rng, -0.08, 0.08), rand(rng, -0.03, 0.03), rand(rng, -0.02, 0.06) * zSide));
        tmpObj.position.copy(p);
        const dir = new THREE.Vector3(rand(rng, -0.8, 0.8), rand(rng, -0.7, 0.2), (0.4 + rng() * 0.6) * zSide).normalize();
        tmpObj.quaternion.setFromUnitVectors(up, dir);
        tmpObj.rotateY(rand(rng, 0, Math.PI * 2));
        tmpObj.scale.set(rand(rng, 0.8, 1.15), rand(rng, 0.9, 1.4), rand(rng, 0.8, 1.15));
        tmpObj.updateMatrix();
        leafMats.push(tmpObj.matrix.clone());
        leafColors.push(new THREE.Color().setHSL(0.28 + rng() * 0.05, 0.28, 0.28 + rng() * 0.1));
      }
    }

    // 顶部的花团补几枝绿叶
    for (let i = 0; i < 4; i++) {
      const p = attach.clone().add(new THREE.Vector3(rand(rng, -0.26, 0.26), rand(rng, 0, 0.15), rand(rng, -0.02, 0.12) * zSide));
      tmpObj.position.copy(p);
      const dir = new THREE.Vector3(rand(rng, -0.8, 0.8), rand(rng, 0.1, 0.7), (0.3 + rng() * 0.6) * zSide).normalize();
      tmpObj.quaternion.setFromUnitVectors(up, dir);
      tmpObj.rotateY(rand(rng, 0, Math.PI * 2));
      tmpObj.scale.set(rand(rng, 0.8, 1.1), rand(rng, 1.0, 1.4), rand(rng, 0.8, 1.1));
      tmpObj.updateMatrix();
      leafMats.push(tmpObj.matrix.clone());
      leafColors.push(new THREE.Color().setHSL(0.29, 0.3, 0.3 + rng() * 0.08));
    }
  });

  const makeInstanced = (geo, mat, matrices, colors, castShadow = false) => {
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) {
      im.setMatrixAt(i, matrices[i]);
      if (colors) im.setColorAt(i, colors[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = castShadow;
    im.frustumCulled = false;
    local.add(im);
    return im;
  };

  const bouquetFlowers = makeInstanced(flora.flowerGeo, flora.flowerMat, flowerMats, flowerColors);
  const bouquetOrchids = makeInstanced(flora.orchidGeo, flora.orchidMat, orchidMats, orchidColors);
  const bouquetLeaves = makeInstanced(flora.leafGeo, flora.leafMat, leafMats, leafColors);
  const stems = new THREE.Mesh(merge(stemGeos), new THREE.MeshPhysicalMaterial({
    color: 0x3f5a36,
    roughness: 0.8,
    metalness: 0
  }));
  stems.castShadow = false;
  local.add(stems);

  // 车底接触阴影
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.3), materials.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.004, 0);
  shadow.renderOrder = 2;
  local.add(shadow);

  // 夜间车内暖光
  const interiorLight = new THREE.PointLight(0xffb867, 0, 4.2, 2);
  interiorLight.position.set(0, 1.25, 0);
  local.add(interiorLight);

  return {
    group,
    interiorLight,
    warmStrips,
    warmMaterials: materials.warmLightStrip,
    glassMaterial: materials.glass,
    flowerInstances: [bouquetFlowers, bouquetOrchids, bouquetLeaves]
  };
}
