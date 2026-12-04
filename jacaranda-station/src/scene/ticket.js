import * as THREE from 'three';
import { TICKET_POS, LAYOUT } from '../config.js';
import { roundedBox } from '../lib/geometry.js';
import { getFloraAssets } from './flora.js';
import { mulberry32, rand, pick } from '../lib/rng.js';

function makeFlapGeometry(w = 0.72, h = 0.27) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(0, -h);
  shape.lineTo(w / 2, 0);
  shape.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false });
  return geo;
}

/**
 * 模块 7：立体信封 + 纸质花票 + 可撕副券
 */
export function createTicket(materials, stage) {
  const group = new THREE.Group();
  group.name = 'ticket-stand';
  group.position.set(TICKET_POS.x, LAYOUT.sidewalkTop, TICKET_POS.z);

  const flora = getFloraAssets();
  const rng = mulberry32(606);

  /* ---------------- 木质小台 ---------------- */
  const pedestal = new THREE.Mesh(roundedBox(0.86, 0.55, 0.64, 0.04, 3), materials.board);
  pedestal.position.y = 0.275;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);
  const pedestalTop = new THREE.Mesh(roundedBox(0.9, 0.04, 0.68, 0.016, 2), materials.benchWood);
  pedestalTop.position.y = 0.57;
  pedestalTop.castShadow = true;
  group.add(pedestalTop);

  // 木台正面的小铜牌
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const sc = signCanvas.getContext('2d');
  const sg = sc.createLinearGradient(0, 0, 0, 128);
  sg.addColorStop(0, '#d9c08d');
  sg.addColorStop(1, '#b1905c');
  sc.fillStyle = sg;
  sc.fillRect(0, 0, 512, 128);
  sc.strokeStyle = 'rgba(72,52,28,0.6)';
  sc.lineWidth = 4;
  sc.strokeRect(8, 8, 496, 112);
  sc.fillStyle = 'rgba(60,44,26,0.85)';
  sc.font = '500 52px "Songti SC", "Noto Serif SC", serif';
  sc.textAlign = 'center';
  sc.textBaseline = 'middle';
  sc.fillText('领 取 花 票 · 4 月 26 日', 256, 68);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = 8;
  const plateMat = new THREE.MeshPhysicalMaterial({
    map: signTex,
    color: 0xffffff,
    metalness: 0.4,
    roughness: 0.38,
    envMapIntensity: 1.1
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.014), plateMat);
  plate.position.set(0, 0.34, 0.328);
  group.add(plate);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), materials.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.006;
  shadow.renderOrder = 2;
  group.add(shadow);

  /* ---------------- 信封 ---------------- */
  const envelope = new THREE.Group();
  envelope.position.set(0, 0.85, 0.02);
  envelope.rotation.x = -0.14;
  group.add(envelope);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.56, 0.035), materials.envelope);
  body.castShadow = true;
  body.receiveShadow = true;
  body.name = 'envelope-body';
  envelope.add(body);
  envelope.userData.body = body;

  // 正面斜折纹理
  const foldGeo = new THREE.BufferGeometry();
  const foldPts = [
    -0.41, -0.27, 0.019,
    0.41, -0.27, 0.019,
    0.0, 0.07, 0.019
  ];
  foldGeo.setAttribute('position', new THREE.Float32BufferAttribute(foldPts, 3));
  foldGeo.setIndex([0, 1, 2]);
  foldGeo.computeVertexNormals();
  const foldMat = materials.envelopeFlap.clone();
  foldMat.polygonOffset = true;
  foldMat.polygonOffsetFactor = -1;
  const fold = new THREE.Mesh(foldGeo, foldMat);
  envelope.add(fold);

  // 信封上沿的开口槽，让车票像真的从里面抽出
  const slotMat = materials.soil;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.016, 0.012), slotMat);
  slot.position.set(0, 0.272, 0.024);
  envelope.add(slot);
  const slotInner = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.006), slotMat);
  slotInner.position.set(0, 0.24, 0.014);
  envelope.add(slotInner);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.28, 0.019);
  envelope.add(flapPivot);
  const flap = new THREE.Mesh(makeFlapGeometry(0.84, 0.3), materials.envelopeFlap);
  flap.castShadow = true;
  flapPivot.add(flap);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.013, 12), materials.envelopeSeal);
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, -0.275, 0.026);
  flapPivot.add(seal);

  // 信封正面的手写标签
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512;
  labelCanvas.height = 320;
  const lc = labelCanvas.getContext('2d');
  const lg = lc.createLinearGradient(0, 0, 0, 320);
  lg.addColorStop(0, '#f4ecdd');
  lg.addColorStop(1, '#e9dcc7');
  lc.fillStyle = lg;
  lc.fillRect(0, 0, 512, 320);
  lc.strokeStyle = 'rgba(104,82,68,0.45)';
  lc.lineWidth = 3;
  lc.strokeRect(14, 14, 484, 292);
  lc.fillStyle = 'rgba(84,64,60,0.82)';
  lc.font = '500 44px "Songti SC", "Noto Serif SC", serif';
  lc.textAlign = 'center';
  lc.fillText('蓝花楹花季', 256, 118);
  lc.font = '500 34px "Songti SC", serif';
  lc.fillStyle = 'rgba(95,75,120,0.85)';
  lc.fillText('花 票 · 请 亲 启', 256, 176);
  lc.strokeStyle = 'rgba(139,113,170,0.65)';
  lc.lineWidth = 3;
  lc.strokeRect(196, 214, 120, 68);
  lc.fillStyle = 'rgba(139,113,170,0.7)';
  lc.font = '26px "Songti SC", serif';
  lc.fillText('春城', 256, 258);
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = 8;
  const labelMat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    color: 0xffffff,
    roughness: 0.88,
    envMapIntensity: 0.5
  });
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.35, 0.006), labelMat);
  label.position.set(0, -0.08, 0.02);
  envelope.add(label);

  /* ---------------- 车票 ---------------- */
  const ticketRoot = new THREE.Group();
  const finalY = 1.342;
  ticketRoot.position.set(0, 0.99, -0.08);
  ticketRoot.rotation.x = -0.82;
  ticketRoot.scale.setScalar(1.32);
  ticketRoot.visible = false;
  group.add(ticketRoot);

  const mainW = 0.6;
  const stubW = 0.22;
  const gap = 0.006;
  const hingeX = -(stubW + gap) / 2 + mainW / 2 + gap;

  const paperSide = materials.paper;
  const mainMats = [paperSide, paperSide, paperSide, paperSide, materials.ticket, paperSide];
  const main = new THREE.Mesh(new THREE.BoxGeometry(mainW, 0.36, 0.009), mainMats);
  main.position.x = -(stubW + gap) / 2;
  main.castShadow = true;
  ticketRoot.add(main);

  const stubPivot = new THREE.Group();
  stubPivot.position.x = hingeX;
  ticketRoot.add(stubPivot);

  const stubMats = [paperSide, paperSide, paperSide, paperSide, materials.stub, paperSide];
  const stubGeo = new THREE.BoxGeometry(stubW, 0.36, 0.009, 10, 1, 1);
  stubGeo.translate(stubW / 2, 0, 0);
  const stub = new THREE.Mesh(stubGeo, stubMats);
  stub.castShadow = true;
  stubPivot.add(stub);

  const stubBase = stubGeo.attributes.position.array.slice();

  // 车票落到票面的花瓣
  const petalCount = 14;
  const petalMesh = new THREE.InstancedMesh(flora.petalGeo, flora.petalMat, petalCount);
  petalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  petalMesh.frustumCulled = false;
  ticketRoot.add(petalMesh);
  const petalData = [];
  for (let i = 0; i < petalCount; i++) {
    const c = new THREE.Color(pick(rng, flora.palette));
    if (rng() > 0.7) c.set(0xf2e7f4);
    petalMesh.setColorAt(i, c);
    petalData.push({
      x: rand(rng, -0.38, 0.38),
      ty: rand(rng, -0.15, 0.15),
      delay: rand(rng, 0, 1.4),
      t: 0,
      landed: false,
      spin: rand(rng, 0, Math.PI * 2),
      scale: rand(rng, 0.42, 0.7)
    });
  }
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  petalMesh.visible = false;

  /* ---------------- 状态与动画 ---------------- */
  let state = 'idle'; // idle | opening | open | closing
  let t = 0;
  let tension = 0;
  let dragging = false;
  let isTorn = false;
  let petalsStarted = false;
  const falling = [];
  const dummy = new THREE.Object3D();
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);

  function setTicketTransform(progress) {
    const e = easeOut(Math.min(1, Math.max(0, progress)));
    ticketRoot.position.y = THREE.MathUtils.lerp(0.99, finalY, e);
    ticketRoot.position.z = THREE.MathUtils.lerp(-0.08, 0.055, e);
    ticketRoot.visible = progress > 0.02;
  }

  function applyStubBend() {
    if (isTorn) return;
    const pos = stubGeo.attributes.position;
    const n = pos.count;
    for (let i = 0; i < n; i++) {
      const x0 = stubBase[i * 3];
      const y0 = stubBase[i * 3 + 1];
      const z0 = stubBase[i * 3 + 2];
      const tn = THREE.MathUtils.clamp(x0 / stubW, 0, 1);
      const ang = tension * 0.75 * tn;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      pos.setXYZ(i, x0 * cos - z0 * sin, y0 - tension * 0.01 * tn, x0 * sin + z0 * cos);
    }
    pos.needsUpdate = true;
    stubGeo.computeVertexNormals();
    stubPivot.rotation.y = -tension * 0.5;
    stubPivot.rotation.z = -tension * 0.06;
  }

  function spawnTicketPetals() {
    if (petalsStarted) return;
    petalsStarted = true;
    petalMesh.visible = true;
    petalData.forEach((p) => {
      p.t = 0;
      p.landed = false;
    });
  }

  function open() {
    if (state === 'open' || state === 'opening') return;
    state = 'opening';
    t = 0;
    ticketRoot.visible = true;
  }

  function close() {
    if (state === 'idle' || state === 'closing') return;
    state = 'closing';
    t = 0;
  }

  function beginStubDrag() {
    if (state !== 'open' || isTorn) return false;
    dragging = true;
    tension = 0;
    return true;
  }

  function dragStub(dx) {
    if (!dragging) return;
    const resist = 1 - Math.min(0.85, tension) * 0.55;
    tension = THREE.MathUtils.clamp(tension + dx * 0.0075 * resist, 0, 1.12);
    applyStubBend();
  }

  function tearStub() {
    isTorn = true;
    dragging = false;
    stage.scene.attach(stubPivot);
    const vel = new THREE.Vector3(rand(rng, 0.9, 1.6), rand(rng, 1.0, 1.6), rand(rng, 0.2, 0.7));
    falling.push({
      obj: stubPivot,
      vel,
      spin: new THREE.Vector3(rand(rng, -3, 3), rand(rng, -2, 2), rand(rng, -3, 3)),
      landed: false
    });
    stubPivot.rotation.set(0, 0, 0);
  }

  function endStubDrag() {
    if (!dragging) return false;
    dragging = false;
    if (tension > 0.62) {
      tearStub();
      return true;
    }
    return false;
  }

  function update(dt, elapsed) {
    if (state === 'opening') {
      t += dt;
      const flapT = Math.min(1, t / 0.65);
      flapPivot.rotation.x = -2.35 * easeOut(flapT);
      const p = Math.min(1, Math.max(0, (t - 0.22) / 0.9));
      setTicketTransform(p);
      if (t > 1.25) {
        state = 'open';
        setTicketTransform(1);
        spawnTicketPetals();
      }
    } else if (state === 'closing') {
      t += dt;
      const p = 1 - Math.min(1, t / 0.75);
      setTicketTransform(p);
      flapPivot.rotation.x = -2.35 * easeOut(Math.max(0, 1 - t / 0.6));
      petalMesh.visible = false;
      if (t > 0.85) {
        state = 'idle';
        ticketRoot.visible = false;
        petalsStarted = false;
      }
    } else if (state === 'open') {
      setTicketTransform(1);
      flapPivot.rotation.x = -2.35;
      if (!dragging && tension > 0) {
        tension = Math.max(0, tension - dt * 2.6);
        applyStubBend();
      }
    }

    // 票面落花
    if (petalMesh.visible) {
      petalData.forEach((p, i) => {
        if (!p.landed) {
          p.t += dt;
          const local = (p.t - p.delay) / 1.5;
          if (local >= 1) p.landed = true;
          const pr = THREE.MathUtils.clamp(local, 0, 1);
          const e = easeOut(pr);
          dummy.position.set(
            p.x + Math.sin(elapsed * 1.2 + i) * 0.02 * (1 - e),
            THREE.MathUtils.lerp(0.32, p.ty, e),
            THREE.MathUtils.lerp(0.12, 0.012, e)
          );
          dummy.rotation.set(-Math.PI / 2 + (1 - e) * 0.6, p.spin + (1 - e) * 1.5, 0.1 * (1 - e));
          dummy.scale.setScalar(p.scale);
        } else {
          dummy.position.set(p.x, p.ty, 0.012);
          dummy.rotation.set(-Math.PI / 2, p.spin, 0);
          dummy.scale.setScalar(p.scale);
        }
        dummy.updateMatrix();
        petalMesh.setMatrixAt(i, dummy.matrix);
      });
      petalMesh.instanceMatrix.needsUpdate = true;
    }

    // 撕下后的副券飘落
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i];
      if (f.landed) continue;
      f.vel.y -= dt * 4.4;
      f.obj.position.addScaledVector(f.vel, dt);
      f.obj.rotation.x += f.spin.x * dt;
      f.obj.rotation.y += f.spin.y * dt;
      f.obj.rotation.z += f.spin.z * dt;
      if (f.obj.position.y < LAYOUT.sidewalkTop + 0.03) {
        f.obj.position.y = LAYOUT.sidewalkTop + 0.012;
        f.obj.rotation.set(-Math.PI / 2, f.obj.rotation.y, 0);
        f.landed = true;
      }
    }
  }

  return {
    group,
    envelopeMesh: body,
    stubMesh: stub,
    ticketRoot,
    open,
    close,
    update,
    beginStubDrag,
    dragStub,
    endStubDrag,
    get isOpen() {
      return state === 'open';
    },
    get state() {
      return state;
    },
    get isTorn() {
      return isTorn;
    },
    get tension() {
      return tension;
    },
    focus: {
      target: new THREE.Vector3(TICKET_POS.x, LAYOUT.sidewalkTop + 1.36, TICKET_POS.z + 0.04),
      camera: new THREE.Vector3(TICKET_POS.x + 0.48, LAYOUT.sidewalkTop + 2.12, TICKET_POS.z + 2.55)
    }
  };
}
