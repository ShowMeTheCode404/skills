import * as THREE from 'three';
import { createStage } from './scene/stage.js';
import { createMaterials } from './lib/materials.js';
import { createBase } from './scene/base.js';
import { createBus } from './scene/bus.js';
import { createShelter } from './scene/shelter.js';
import { createTrees } from './scene/trees.js';
import { createPetals } from './scene/petals.js';
import { createBackdrop } from './scene/backdrop.js';
import { createLighting } from './scene/lighting.js';
import { createPostFX } from './scene/postfx.js';
import { createTicket } from './scene/ticket.js';
import { createInteractions } from './interactions.js';

const canvas = document.getElementById('scene');
const stage = createStage(canvas);
const materials = createMaterials();

const base = createBase(materials);
stage.scene.add(base.group);

const bus = createBus(materials);
stage.scene.add(bus.group);

const shelter = createShelter(materials);
stage.scene.add(shelter.group);

const trees = createTrees(materials);
stage.scene.add(trees.group);

const backdrop = createBackdrop();
stage.scene.add(backdrop.group);

const lighting = createLighting(stage, materials, { bus, shelter });
stage.scene.add(lighting.group);
lighting.attachBackdrop(backdrop);

const postfx = createPostFX(stage);
lighting.attachBloom(postfx.bloomPass);
stage.onResize = (w, h) => postfx.setSize(w, h);

const petals = createPetals(trees.records);
stage.scene.add(petals.group);

const ticket = createTicket(materials, stage);
stage.scene.add(ticket.group);

const interactions = createInteractions({
  stage,
  materials,
  trees,
  shelter,
  ticket,
  petals,
  lighting,
  postfx
});

stage.addUpdater(lighting.update);
stage.addUpdater(petals.update);
stage.addUpdater(ticket.update);
stage.addUpdater(interactions.update);

// 阴影缓存：静态场景只在切换光照时刷新
stage.requestShadowRefresh(3);

const loader = document.getElementById('loader');
requestAnimationFrame(() => loader.classList.add('is-done'));

const params = new URLSearchParams(location.search);
const isStatic = params.has('static');

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(stage.clock.getDelta(), 0.05);
  const elapsed = stage.clock.elapsedTime;
  stage.update(dt, elapsed);
  postfx.render(elapsed);
}

if (isStatic) {
  const initialMode = params.get('mode');
  if (initialMode) {
    lighting.setPreset(initialMode);
    lighting.update(8, 0.4);
    document.querySelectorAll('.mode-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.mode === initialMode);
    });
    document.body.classList.toggle('is-night', initialMode === 'night');
  }
  stage.controls.update();
  if (params.has('nopost')) stage.renderer.render(stage.scene, stage.camera);
  else postfx.render(0.2);
  window.__READY__ = true;
} else {
  animate();
}

window.__STATION__ = {
  THREE,
  stage,
  materials,
  base,
  bus,
  shelter,
  trees,
  petals,
  lighting,
  postfx,
  ticket,
  interactions,
  backdrop
};
