import * as THREE from 'three';
import { CAMERA, TICKET_POS, LAYOUT } from './config.js';

const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/**
 * 模块 7：全部交互
 * - 点击树冠 → 花瓣雨
 * - 点击海报 → 镜头推近 / 暂停轮播 / 手动翻页
 * - 领取花票 → 信封开启、车票抽出、副券拖拽撕取
 */
export function createInteractions({
  stage,
  materials,
  trees,
  shelter,
  ticket,
  petals,
  lighting,
  postfx
}) {
  const { camera, controls, renderer, scene } = stage;
  const canvas = renderer.domElement;

  const modeButtons = [...document.querySelectorAll('.mode-btn')];
  const btnTicket = document.getElementById('btn-ticket');
  const btnReset = document.getElementById('btn-reset');
  const hint = document.getElementById('hint');
  const posterPanel = document.getElementById('poster-panel');
  const posterIndex = document.getElementById('poster-index');
  const posterPrev = document.getElementById('poster-prev');
  const posterNext = document.getElementById('poster-next');
  const posterClose = document.getElementById('poster-close');
  const ticketPanel = document.getElementById('ticket-panel');
  const ticketTip = document.getElementById('ticket-tip');
  const ticketClose = document.getElementById('ticket-close');
  const toastEl = document.getElementById('toast');

  const defaultView = {
    pos: new THREE.Vector3(CAMERA.start.x, CAMERA.start.y, CAMERA.start.z),
    target: new THREE.Vector3(CAMERA.target.x, CAMERA.target.y, CAMERA.target.z)
  };
  let focus = null; // null | 'poster' | 'ticket'
  let tween = null;
  let posterPage = 0;
  let flip = 1;
  let toastTimer = 0;

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const posterWorld = new THREE.Vector3();

  /* ---------------- 通用工具 ---------------- */
  function showToast(msg, duration = 2.4) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), duration * 1000);
  }

  function setModeUI(name) {
    modeButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === name));
    document.body.classList.toggle('is-night', name === 'night');
  }

  function tweenCamera(pos, target, dur = 1.35, onDone) {
    tween = {
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos: pos.clone(),
      toTarget: target.clone(),
      t: 0,
      dur,
      onDone
    };
    controls.enabled = false;
  }

  function goHome() {
    tweenCamera(defaultView.pos, defaultView.target, 1.4, () => {
      controls.enabled = true;
    });
  }

  function setRayFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
  }

  /* ---------------- 海报 ---------------- */
  function applyPosterPage(idx) {
    posterPage = (idx + shelter.posterPages.length) % shelter.posterPages.length;
    shelter.posterMaterial.map = shelter.posterPages[posterPage];
    shelter.posterMaterial.needsUpdate = true;
    posterIndex.textContent = `${String(posterPage + 1).padStart(2, '0')} / ${String(
      shelter.posterPages.length
    ).padStart(2, '0')}`;
    flip = 0;
  }

  function focusPoster() {
    if (tween) return;
    focus = 'poster';
    lighting.pause();
    controls.enabled = false;
    document.body.classList.add('is-focus');
    shelter.posterMesh.getWorldPosition(posterWorld);
    posterPanel.classList.remove('is-hidden');
    hint.classList.add('is-faded');
    applyPosterPage(0);
    // 海报面前方略微偏右的近距离视角
    const camPos = posterWorld.clone().add(new THREE.Vector3(0.42, 0.06, 3.7));
    const target = posterWorld.clone().add(new THREE.Vector3(0, 0.02, 0));
    tweenCamera(camPos, target, 1.5, () => {
      // 保持控制禁用，等待用户返回
    });
  }

  function closePoster() {
    if (tween) return;
    posterPanel.classList.add('is-hidden');
    focus = null;
    document.body.classList.remove('is-focus');
    lighting.resume();
    goHome();
    setTimeout(() => hint.classList.remove('is-faded'), 1800);
  }

  /* ---------------- 车票 ---------------- */
  function focusTicket() {
    if (tween) return;
    focus = 'ticket';
    lighting.pause();
    controls.enabled = false;
    document.body.classList.add('is-focus');
    posterPanel.classList.add('is-hidden');
    ticketPanel.classList.remove('is-hidden');
    hint.classList.add('is-faded');
    ticket.open();
    tweenCamera(ticket.focus.camera, ticket.focus.target, 1.5, () => {});
  }

  function closeTicket() {
    if (tween) return;
    ticket.close();
    ticketPanel.classList.add('is-hidden');
    focus = null;
    document.body.classList.remove('is-focus');
    lighting.resume();
    goHome();
    setTimeout(() => hint.classList.remove('is-faded'), 1800);
  }

  /* ---------------- 点击检测 ---------------- */
  let down = null;
  let stubDrag = null;

  function hitTest(e, objects) {
    setRayFromEvent(e);
    return raycaster.intersectObjects(objects, false);
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, time: performance.now(), moved: 0 };

    if (focus === 'ticket' && ticket.isOpen && !ticket.isTorn) {
      const hits = hitTest(e, [ticket.stubMesh]);
      if (hits.length) {
        if (ticket.beginStubDrag()) {
          stubDrag = { lastX: e.clientX };
          canvas.setPointerCapture(e.pointerId);
          e.preventDefault();
        }
      }
    }
  }

  function onPointerMove(e) {
    if (down) {
      down.moved = Math.max(down.moved, Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y));
    }
    if (stubDrag) {
      const dx = e.clientX - stubDrag.lastX;
      stubDrag.lastX = e.clientX;
      ticket.dragStub(dx);
      return;
    }
    if (focus || tween) return;
    // hover 光标
    if (e.pointerType === 'mouse') {
      const hits = hitTest(e, [...trees.proxies, shelter.posterMesh, ticket.envelopeMesh]);
      canvas.style.cursor = hits.length ? 'pointer' : 'grab';
    }
  }

  function onPointerUp(e) {
    if (stubDrag) {
      const torn = ticket.endStubDrag();
      stubDrag = null;
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (torn) {
        ticketTip.textContent = '副券已撕下。带着这一小片春天，去坐那班慢车吧。';
        showToast('副券已撕下 · 春天收好了');
        petals.burst(new THREE.Vector3(TICKET_POS.x, LAYOUT.sidewalkTop + 1.2, TICKET_POS.z), 0.5, 26);
      }
      down = null;
      return;
    }
    if (!down) return;
    const isClick = down.moved < 7 && performance.now() - down.time < 650;
    down = null;
    if (!isClick || tween) return;

    if (focus === 'poster' || focus === 'ticket') return;

    const hits = hitTest(e, [...trees.proxies, shelter.posterMesh, ticket.envelopeMesh]);
    if (!hits.length) return;
    const hit = hits[0];

    if (hit.object.userData.isCanopy) {
      const rec = trees.records[hit.object.userData.treeIndex];
      if (rec) {
        petals.burst(rec.canopyCenter, rec.radius * 0.95, 110);
        showToast('花枝轻颤，落下一场紫雨', 1.8);
      }
    } else if (hit.object === shelter.posterMesh) {
      focusPoster();
    } else if (hit.object === ticket.envelopeMesh) {
      focusTicket();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', () => {
    stubDrag = null;
    down = null;
  });

  /* ---------------- UI 按钮 ---------------- */
  modeButtons.forEach((b) => {
    b.addEventListener('click', () => {
      lighting.setPreset(b.dataset.mode);
      setModeUI(b.dataset.mode);
    });
  });
  lighting.setAutoSwitchHandler((name) => {
    if (focus) return;
    setModeUI(name);
  });

  btnTicket.addEventListener('click', () => {
    if (focus === 'ticket') return;
    if (focus === 'poster') return;
    focusTicket();
  });
  btnReset.addEventListener('click', () => {
    if (focus === 'poster') closePoster();
    else if (focus === 'ticket') closeTicket();
    else if (!tween) goHome();
  });
  posterPrev.addEventListener('click', () => applyPosterPage(posterPage - 1));
  posterNext.addEventListener('click', () => applyPosterPage(posterPage + 1));
  posterClose.addEventListener('click', closePoster);
  ticketClose.addEventListener('click', closeTicket);

  // 键盘返回
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (focus === 'poster') closePoster();
      else if (focus === 'ticket') closeTicket();
    }
  });

  setTimeout(() => hint.classList.add('is-faded'), 9000);

  /* ---------------- 每帧 ---------------- */
  function update(dt) {
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.dur);
      const e = easeInOut(tween.t);
      camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, e);
      camera.lookAt(controls.target);
      if (tween.t >= 1) {
        const done = tween.onDone;
        tween = null;
        if (done) done();
      }
    }

    if (flip < 1) {
      flip = Math.min(1, flip + dt * 4.5);
      const s = 1 + Math.sin(Math.PI * flip) * 0.025;
      shelter.posterMesh.scale.set(s, s, 1);
    }
  }

  return {
    update,
    focusPoster,
    focusTicket,
    showToast
  };
}
