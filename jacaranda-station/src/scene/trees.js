import * as THREE from 'three';
import { TREE_SPOTS, LAYOUT } from '../config.js';
import { taperedTubeGeometry, merge, normalizeForMerge } from '../lib/geometry.js';
import { getFloraAssets } from './flora.js';
import { mulberry32, rand, pick } from '../lib/rng.js';

/**
 * 模块 4：蓝花楹树系统
 * 主干 → 粗枝 → 细枝 → 末端花枝 的分级枝干几何，
 * 花朵全部通过 InstancedMesh 实例化，树冠互相交织并保留透光缝隙。
 */
export function createTrees(materials) {
  const flora = getFloraAssets();
  const group = new THREE.Group();
  group.name = 'jacaranda-trees';

  const flowerMats = [];
  const flowerCols = [];
  const leafMats = [];
  const leafCols = [];
  const records = [];
  const proxies = [];

  const up = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  const addFlowerInstance = (pos, dir, scale, color, darkness = 1) => {
    tmp.position.copy(pos);
    tmp.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    tmp.rotateY(rand(recordsRng, 0, Math.PI * 2));
    tmp.scale.setScalar(scale);
    tmp.updateMatrix();
    flowerMats.push(tmp.matrix.clone());
    tmpColor.copy(color).multiplyScalar(darkness);
    flowerCols.push(tmpColor.clone());
  };

  // 当前树使用的随机源（每次建树时替换）
  let recordsRng = mulberry32(1);

  TREE_SPOTS.forEach((spot, treeIndex) => {
    const rng = mulberry32(spot.seed * 7919 + 13);
    recordsRng = rng;
    const treeGroup = new THREE.Group();
    treeGroup.name = `tree-${treeIndex}`;
    const origin = new THREE.Vector3(spot.x, LAYOUT.sidewalkTop - 0.025, spot.z);
    treeGroup.position.copy(origin);

    const branchGeos = [];
    const anchors = [];

    const baseDir = new THREE.Vector3(spot.lean * 0.32, 1, rand(rng, -0.08, 0.08)).normalize();
    const trunkLen = spot.h * 0.4;
    const trunkRadius = 0.2 * spot.girth;

    const grow = (start, dir, length, radius, level, parentAngle) => {
      const pts = [start.clone()];
      let cur = start.clone();
      const d = dir.clone().normalize();
      const segs = level === 0 ? 5 : 3;
      const bend = level === 0 ? 0.045 : level === 1 ? 0.11 : 0.17;
      for (let i = 1; i <= segs; i++) {
        const t = i / segs;
        d.x += rand(rng, -bend, bend);
        d.z += rand(rng, -bend, bend);
        d.y += level === 0 ? 0.02 : rand(rng, -0.035, 0.03);
        d.normalize();
        cur = cur.clone().addScaledVector(d, (length / segs) * (level === 0 ? 1 : 0.92 + rng() * 0.16));
        pts.push(cur.clone());
      }

      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
      const radial = level === 0 ? 8 : 5;
      const tubular = level === 0 ? 10 : level === 1 ? 6 : 4;
      branchGeos.push(
        normalizeForMerge(
          taperedTubeGeometry(
            curve,
            tubular,
            radial,
            radius,
            radius * (level === 0 ? 0.5 : 0.32),
            1.15
          )
        )
      );

      if (level >= 3) {
        anchors.push({ pos: cur.clone(), dir: d.clone(), level, rng });
        return;
      }

      const children = level === 0 ? 4 : level === 1 ? 3 : 2 + (rng() > 0.35 ? 1 : 0);
      const azimuthBase = level === 0 ? rng() * Math.PI * 2 : parentAngle + rand(rng, -0.5, 0.5);

      for (let i = 0; i < children; i++) {
        const az = azimuthBase + (i / children) * Math.PI * 2 + rand(rng, -0.45, 0.45);
        const side = new THREE.Vector3(Math.cos(az), 0, Math.sin(az));
        let spread;
        let lift;
        if (level === 0) {
          // 第一根主枝尽量向上生长，其余向外舒展
          const central = i === 0;
          spread = central ? rand(rng, 0.12, 0.28) : rand(rng, 0.62, 0.95);
          lift = central ? 0.24 : 0.1;
        } else if (level === 1) {
          spread = rand(rng, 0.42, 0.78);
          lift = rand(rng, 0.02, 0.13);
        } else {
          spread = rand(rng, 0.38, 0.7);
          lift = rand(rng, -0.06, 0.08);
        }
        const childDir = d.clone().addScaledVector(side, spread);
        childDir.y += lift;
        childDir.normalize();
        const childLen = length * rand(rng, 0.58, 0.78);
        grow(cur.clone(), childDir, childLen, radius * rand(rng, 0.42, 0.56), level + 1, az);
      }

      // 部分二级枝末端也留出零散花枝
      if (level === 2 && rng() > 0.35) {
        anchors.push({ pos: cur.clone(), dir: d.clone(), level: 2, rng });
      }
    };

    grow(new THREE.Vector3(0, 0, 0), baseDir, trunkLen, trunkRadius, 0, 0);

    // 树根（贴地抓牢树池，不悬浮）
    const rootCount = 5;
    for (let i = 0; i < rootCount; i++) {
      const az = (i / rootCount) * Math.PI * 2 + rand(rng, -0.4, 0.4);
      const len = rand(rng, 0.28, 0.46);
      const start = new THREE.Vector3(0, 0.06, 0);
      const curve = new THREE.CatmullRomCurve3([
        start,
        new THREE.Vector3(Math.cos(az) * len * 0.35, 0.02, Math.sin(az) * len * 0.35),
        new THREE.Vector3(Math.cos(az) * len * 0.8, -0.01, Math.sin(az) * len * 0.8),
        new THREE.Vector3(Math.cos(az) * len, -0.015, Math.sin(az) * len)
      ]);
      branchGeos.push(
        normalizeForMerge(taperedTubeGeometry(curve, 4, 5, trunkRadius * 0.42, trunkRadius * 0.1, 1))
      );
    }

    const trunkMesh = new THREE.Mesh(merge(branchGeos), materials.bark);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    treeGroup.add(trunkMesh);

    // 树下柔和接触遮蔽
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.6), materials.canopyShade);
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(rand(rng, -0.15, 0.15), 0.006, rand(rng, -0.15, 0.15));
    shade.renderOrder = 2;
    treeGroup.add(shade);

    /* ---------------- 花朵实例 ---------------- */
    let bareTwigs = 0;
    anchors.forEach((anchor, ai) => {
      // 保留裸露枝段与不规则空隙
      if (rng() < 0.11) {
        bareTwigs++;
        return;
      }
      // 零星单花
      if (rng() > 0.62) {
        const singleN = rng() > 0.55 ? 2 : 1;
        for (let s = 0; s < singleN; s++) {
          const p = anchor.pos.clone().add(
            new THREE.Vector3(rand(rng, -0.22, 0.22), rand(rng, -0.22, 0.02), rand(rng, -0.22, 0.22))
          );
          const dir = new THREE.Vector3(
            rand(rng, -0.8, 0.8),
            rand(rng, -0.7, 0.2),
            rand(rng, -0.8, 0.8)
          ).normalize();
          const c = new THREE.Color(pick(rng, flora.palette));
          c.offsetHSL(0, rand(rng, -0.03, 0.03), rand(rng, -0.04, 0.03));
          addFlowerInstance(p.add(origin), dir, rand(rng, 0.75, 1.05), c, rand(rng, 0.86, 1.0));
        }
      }

      const clusterCount = 2 + (rng() > 0.32 ? 1 : 0) + (rng() > 0.72 ? 1 : 0);
      for (let c = 0; c < clusterCount; c++) {
        const hang = rng() > 0.34;
        const start = anchor.pos.clone().add(
          new THREE.Vector3(rand(rng, -0.16, 0.16), rand(rng, -0.1, 0.05), rand(rng, -0.16, 0.16))
        );
        const len = hang ? rand(rng, 0.16, 0.58) : rand(rng, 0.06, 0.18);
        const outward = new THREE.Vector3(rand(rng, -1, 1), 0, rand(rng, -1, 1)).normalize().multiplyScalar(rand(rng, 0.04, 0.2));
        const curve = new THREE.CatmullRomCurve3([
          start,
          start.clone().add(new THREE.Vector3(outward.x * 0.4, -len * 0.35, outward.z * 0.4)),
          start.clone().add(new THREE.Vector3(outward.x * 0.85, -len * 0.75, outward.z * 0.85)),
          start.clone().add(new THREE.Vector3(outward.x * 1.1, -len, outward.z * 1.1))
        ]);

        const n = 5 + Math.floor(rng() * 9);
        const clusterScale = rand(rng, 1.0, 1.42);
        for (let i = 0; i < n; i++) {
          const t = n === 1 ? 0.6 : Math.min(0.98, (i / (n - 1)) * 0.9 + 0.06);
          const p = curve.getPointAt(t).add(
            new THREE.Vector3(rand(rng, -0.035, 0.035), rand(rng, -0.03, 0.03), rand(rng, -0.035, 0.035))
          );
          const dir = new THREE.Vector3(
            rand(rng, -0.55, 0.55) + outward.x * 1.2,
            hang ? rand(rng, -0.85, -0.25) : rand(rng, 0.1, 0.75),
            rand(rng, -0.55, 0.55) + outward.z * 1.2
          ).normalize();
          const color = new THREE.Color(pick(rng, flora.palette));
          color.offsetHSL(rand(rng, -0.015, 0.015), rand(rng, -0.06, 0.04), rand(rng, -0.07, 0.03));
          const darkness = rng() > 0.68 ? rand(rng, 0.72, 0.86) : rand(rng, 0.95, 1.04);
          addFlowerInstance(
            p.clone().add(origin),
            dir,
            rand(rng, 0.88, 1.35) * clusterScale * (0.9 + spot.girth * 0.1),
            color,
            darkness
          );
        }

        // 少量绿叶穿插在花簇间
        if (rng() > 0.5) {
          const leafN = 1 + (rng() > 0.65 ? 1 : 0);
          for (let l = 0; l < leafN; l++) {
            const p = start.clone().add(
              new THREE.Vector3(rand(rng, -0.12, 0.12), rand(rng, -0.08, 0.02), rand(rng, -0.12, 0.12))
            );
            const dir = new THREE.Vector3(rand(rng, -0.8, 0.8), rand(rng, -0.5, 0.25), rand(rng, -0.8, 0.8)).normalize();
            tmp.position.copy(p).add(origin);
            tmp.quaternion.setFromUnitVectors(up, dir);
            tmp.rotateY(rand(rng, 0, Math.PI * 2));
            tmp.scale.set(rand(rng, 0.7, 1.0), rand(rng, 0.9, 1.25), rand(rng, 0.7, 1.0));
            tmp.updateMatrix();
            leafMats.push(tmp.matrix.clone());
            leafCols.push(new THREE.Color().setHSL(0.27 + rng() * 0.05, 0.25 + rng() * 0.1, 0.22 + rng() * 0.1));
          }
        }
      }
    });

    // 记录树冠中心与喷射范围
    const centers = anchors.map((a) => a.pos.clone().add(origin));
    const canopyCenter = centers.reduce((acc, p) => acc.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, centers.length));
    let maxR = 0;
    centers.forEach((p) => {
      maxR = Math.max(maxR, p.distanceTo(canopyCenter));
    });
    records.push({
      index: treeIndex,
      spot,
      origin,
      group: treeGroup,
      canopyCenter,
      radius: Math.max(1.4, maxR * 1.02),
      height: spot.h,
      anchors: centers.length,
      bareTwigs
    });

    // 隐形树冠点击代理（不渲染，仅参与射线拾取）
    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    proxy.position.copy(canopyCenter);
    proxy.scale.set(Math.max(1.8, maxR * 1.05), Math.max(1.2, maxR * 0.62), Math.max(1.8, maxR * 1.05));
    proxy.visible = false;
    proxy.userData.treeIndex = treeIndex;
    proxy.userData.isCanopy = true;
    group.add(treeGroup);
    group.add(proxy);
    proxies.push(proxy);
  });

  // 所有树共享一个 InstancedMesh（实例化花朵）
  const flowerMesh = new THREE.InstancedMesh(flora.flowerGeo, flora.flowerMat, flowerMats.length);
  flowerMats.forEach((m, i) => {
    flowerMesh.setMatrixAt(i, m);
    flowerMesh.setColorAt(i, flowerCols[i]);
  });
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.castShadow = false;
  flowerMesh.receiveShadow = false;
  flowerMesh.frustumCulled = false;
  group.add(flowerMesh);

  const leafMesh = new THREE.InstancedMesh(flora.leafGeo, flora.leafMat, leafMats.length);
  leafMats.forEach((m, i) => {
    leafMesh.setMatrixAt(i, m);
    leafMesh.setColorAt(i, leafCols[i]);
  });
  leafMesh.instanceMatrix.needsUpdate = true;
  if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  leafMesh.frustumCulled = false;
  group.add(leafMesh);

  return {
    group,
    records,
    proxies,
    flowerMesh,
    leafMesh,
    flowerCount: flowerMats.length,
    leafCount: leafMats.length
  };
}
