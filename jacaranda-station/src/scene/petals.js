import * as THREE from 'three';
import { LAYOUT, BASE, SHELTER_POS } from '../config.js';
import { getFloraAssets } from './flora.js';
import { mulberry32, rand, pick } from '../lib/rng.js';

/**
 * 模块 5：地面落花 / 亭顶落花 / 空中飘落花瓣
 * 落花与花瓣全部为 InstancedMesh，花瓣具有真实曲面轮廓。
 */
export function createPetals(treeRecords = []) {
  const flora = getFloraAssets();
  const group = new THREE.Group();
  group.name = 'petals';

  const rng = mulberry32(20260426);
  const palette = flora.palette;
  const groundY = LAYOUT.sidewalkTop + 0.012;

  const groundFlowerMats = [];
  const groundFlowerCols = [];
  const groundPetalMats = [];
  const groundPetalCols = [];
  const tmp = new THREE.Object3D();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  const addGroundFlower = (x, z, y = groundY, scale = 1, colorShift = 0) => {
    euler.set(Math.PI / 2 + rand(rng, -0.35, 0.35), rand(rng, 0, Math.PI * 2), rand(rng, -0.25, 0.25));
    tmp.rotation.copy(euler);
    tmp.position.set(x, y + rand(rng, 0.005, 0.02), z);
    tmp.scale.setScalar(rand(rng, 0.55, 0.9) * scale);
    tmp.updateMatrix();
    groundFlowerMats.push(tmp.matrix.clone());
    const c = new THREE.Color(pick(rng, palette));
    c.offsetHSL(rand(rng, -0.02, 0.02), -0.06, rand(rng, -0.04, 0.05) + colorShift);
    groundFlowerCols.push(c);
  };

  const addGroundPetal = (x, z, y = groundY, scale = 1, colorShift = 0) => {
    euler.set(-Math.PI / 2 + rand(rng, -0.22, 0.22), rand(rng, 0, Math.PI * 2), rand(rng, -0.3, 0.3));
    tmp.rotation.copy(euler);
    tmp.position.set(x, y + rand(rng, 0.002, 0.012), z);
    tmp.scale.setScalar(rand(rng, 0.55, 1.05) * scale);
    tmp.updateMatrix();
    groundPetalMats.push(tmp.matrix.clone());
    let c;
    const roll = rng();
    if (roll > 0.8) c = new THREE.Color(0xf0e4f2);
    else if (roll > 0.66) c = new THREE.Color(0xd8b6cf);
    else c = new THREE.Color(pick(rng, palette));
    c.offsetHSL(0, -0.03, rand(rng, -0.02, 0.04) + colorShift);
    groundPetalCols.push(c);
  };

  /* ---------------- 树下落花：密度最高 ---------------- */
  treeRecords.forEach((tree) => {
    const cx = tree.origin.x;
    const cz = tree.origin.z;
    const radius = tree.radius * 0.75;
    for (let i = 0; i < 58; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.65) * radius;
      addGroundFlower(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
    }
    for (let i = 0; i < 150; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.6) * (radius + 0.65);
      addGroundPetal(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
    }
  });

  /* ---------------- 路缘 / 排水沟附近的落花 ---------------- */
  for (let i = 0; i < 70; i++) {
    const x = rand(rng, -6.6, 6.7);
    const z = rand(rng, 2.15, 2.66);
    addGroundFlower(x, z);
  }
  for (let i = 0; i < 180; i++) {
    const x = rand(rng, -6.7, 6.8);
    const z = rand(rng, 1.8, 2.7);
    addGroundPetal(x, z);
  }
  for (let i = 0; i < 60; i++) {
    const x = rand(rng, -6.6, 6.7);
    const z = rand(rng, LAYOUT.roadZFrom + 0.05, LAYOUT.roadZTo - 0.05);
    addGroundPetal(x, z, LAYOUT.roadTop + 0.008, 1);
  }

  /* ---------------- 其余砖缝零散 ---------------- */
  for (let i = 0; i < 95; i++) {
    const x = rand(rng, -6.5, 6.5);
    const z = rand(rng, -3.9, 2.1);
    addGroundFlower(x, z);
  }
  for (let i = 0; i < 300; i++) {
    const x = rand(rng, -6.6, 6.6);
    const z = rand(rng, -4.05, 2.2);
    addGroundPetal(x, z);
  }

  /* ---------------- 候车亭顶落花 ---------------- */
  const roofY = LAYOUT.sidewalkTop + 0.055 + 2.342;
  for (let i = 0; i < 6; i++) {
    addGroundFlower(SHELTER_POS.x + rand(rng, -1.4, 1.4), SHELTER_POS.z + rand(rng, -0.6, 0.6), roofY, 0.8);
  }
  for (let i = 0; i < 26; i++) {
    addGroundPetal(SHELTER_POS.x + rand(rng, -1.55, 1.55), SHELTER_POS.z + rand(rng, -0.7, 0.7), roofY, 0.9);
  }

  const makeInstanced = (geo, mat, matrices, colors) => {
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => {
      im.setMatrixAt(i, m);
      im.setColorAt(i, colors[i]);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.receiveShadow = true;
    im.castShadow = false;
    im.frustumCulled = false;
    group.add(im);
    return im;
  };

  const fallenFlowers = makeInstanced(flora.flowerGeo, flora.flowerMat, groundFlowerMats, groundFlowerCols);
  const fallenPetals = makeInstanced(flora.petalGeo, flora.petalMat, groundPetalMats, groundPetalCols);

  /* ---------------- 空中飘落花瓣 ---------------- */
  const COUNT = 360;
  const fallMesh = new THREE.InstancedMesh(flora.petalGeo, flora.petalMat, COUNT);
  fallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fallMesh.frustumCulled = false;
  fallMesh.castShadow = false;
  fallMesh.receiveShadow = false;
  group.add(fallMesh);

  const petalColors = [];
  const falls = [];
  const bounds = { x0: -6.8, x1: 6.8, z0: -4.1, z1: 4.0 };

  const spawn = (p, burst = null) => {
    if (burst) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.6) * burst.radius;
      p.x = burst.center.x + Math.cos(a) * r;
      p.z = burst.center.z + Math.sin(a) * r;
      p.y = burst.center.y + rand(rng, -0.8, 0.9);
      p.vy = rand(rng, 0.42, 0.75);
      p.swayAmp = rand(rng, 0.25, 0.55);
      p.swaySpeed = rand(rng, 0.8, 1.6);
      p.spin.set(rand(rng, -2.4, 2.4), rand(rng, -1.8, 1.8), rand(rng, -2.2, 2.2));
    } else {
      // 大部分从树冠下方飘落，少量从空处
      if (treeRecords.length && rng() > 0.28) {
        const tree = treeRecords[Math.floor(rng() * treeRecords.length)];
        const a = rng() * Math.PI * 2;
        const r = Math.pow(rng(), 0.55) * tree.radius * 0.95;
        p.x = tree.canopyCenter.x + Math.cos(a) * r;
        p.z = tree.canopyCenter.z + Math.sin(a) * r;
        p.y = rand(rng, 3.2, 6.6);
      } else {
        p.x = rand(rng, bounds.x0, bounds.x1);
        p.z = rand(rng, bounds.z0, bounds.z1);
        p.y = rand(rng, 3.4, 6.4);
      }
      p.vy = rand(rng, 0.11, 0.22);
      p.swayAmp = rand(rng, 0.06, 0.22);
      p.swaySpeed = rand(rng, 0.35, 1.05);
      p.spin.set(rand(rng, -1.2, 1.2), rand(rng, -0.9, 0.9), rand(rng, -1.3, 1.3));
    }
    p.phase = rng() * Math.PI * 2;
    p.rot.set(rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2);
    p.scale = rand(rng, 0.7, 1.5);
  };

  for (let i = 0; i < COUNT; i++) {
    const p = {
      x: 0, y: 0, z: 0,
      vy: 0.15,
      phase: 0,
      swayAmp: 0.1,
      swaySpeed: 0.6,
      rot: new THREE.Euler(),
      spin: new THREE.Vector3(),
      scale: 1
    };
    spawn(p);
    p.y = rand(rng, 0.6, 6.4);
    falls.push(p);
    const c = new THREE.Color(pick(rng, palette));
    if (rng() > 0.86) c.set(0xf1e7f4);
    else if (rng() > 0.75) c.set(0xd9bad3);
    fallMesh.setColorAt(i, c);
    petalColors.push(c);
  }
  if (fallMesh.instanceColor) fallMesh.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();

  function update(dt, elapsed) {
    for (let i = 0; i < COUNT; i++) {
      const p = falls[i];
      p.vy = Math.min(p.vy + dt * 0.02, 0.3);
      p.y -= p.vy * dt;
      const sway = Math.sin(elapsed * p.swaySpeed + p.phase) * p.swayAmp;
      p.x += sway * dt;
      p.z += Math.cos(elapsed * p.swaySpeed * 0.8 + p.phase) * p.swayAmp * 0.7 * dt;
      p.rot.x += p.spin.x * dt;
      p.rot.y += p.spin.y * dt;
      p.rot.z += p.spin.z * dt;

      if (p.y < 0.11 || p.x < bounds.x0 - 1 || p.x > bounds.x1 + 1 || p.z < bounds.z0 - 1 || p.z > bounds.z1 + 1) {
        spawn(p);
      }

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.copy(p.rot);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      fallMesh.setMatrixAt(i, dummy.matrix);
    }
    fallMesh.instanceMatrix.needsUpdate = true;
  }

  function burst(center, radius, count = 90) {
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(rng() * COUNT);
      spawn(falls[idx], { center, radius });
    }
  }

  // 初始摆放一次
  update(0, 0);

  return {
    group,
    update,
    burst,
    fallenFlowers,
    fallenPetals,
    fallingMesh: fallMesh,
    fallingCount: COUNT
  };
}
