import * as THREE from 'three';
import { LAYOUT } from '../config.js';
import { MODE_ORDER } from '../config.js';

const PRESETS = {
  day: {
    sunIntensity: 2.4,
    sunColor: 0xffefd6,
    sunPos: [-6.2, 11.5, 7.4],
    hemiIntensity: 0.78,
    hemiSky: 0xdde8fb,
    hemiGround: 0xb5a28d,
    fillIntensity: 0.4,
    fillColor: 0xb9c9e8,
    exposure: 0.98,
    envIntensity: 0.8,
    fogColor: 0xe8dfe2,
    fogNear: 32,
    fogFar: 88,
    domeTop: 0xefe8e0,
    domeBottom: 0xc4b6cd,
    domeHorizon: 0xe7d8db,
    hills: [0xa294ad, 0x93859f, 0x857790],
    city: 0x998da5,
    bloom: 0.07,
    busInterior: 0,
    shelterLight: 0,
    lampIntensity: 0,
    glassEmissive: 0.0,
    stripEmissive: 0.0,
    headlight: 0.25,
    dapple: 0
  },
  dusk: {
    sunIntensity: 1.75,
    sunColor: 0xffb27c,
    sunPos: [-9.6, 6.2, 5.4],
    hemiIntensity: 0.95,
    hemiSky: 0xffcfc0,
    hemiGround: 0xb98f80,
    fillIntensity: 0.6,
    fillColor: 0xffc0a8,
    exposure: 1.0,
    envIntensity: 0.75,
    fogColor: 0xf0d2c9,
    fogNear: 28,
    fogFar: 80,
    domeTop: 0xf2cfba,
    domeBottom: 0xa98fb8,
    domeHorizon: 0xeab9a7,
    hills: [0xc9a0a4, 0xb78b9c, 0xa67e90],
    city: 0xac8690,
    bloom: 0.14,
    busInterior: 1.4,
    shelterLight: 0.9,
    lampIntensity: 3.0,
    glassEmissive: 0.14,
    stripEmissive: 1.2,
    headlight: 0.45,
    dapple: 2
  },
  night: {
    sunIntensity: 0.5,
    sunColor: 0x9fb0ea,
    sunPos: [-8.0, 9.5, -4.0],
    hemiIntensity: 0.55,
    hemiSky: 0x6478b6,
    hemiGround: 0x2c2743,
    fillIntensity: 0.3,
    fillColor: 0x7f8fd6,
    exposure: 1.12,
    envIntensity: 0.45,
    fogColor: 0x3a3457,
    fogNear: 24,
    fogFar: 70,
    domeTop: 0x242440,
    domeBottom: 0x5e5078,
    domeHorizon: 0x4c4067,
    hills: [0x3a3659, 0x322e4d, 0x2a2643],
    city: 0x272540,
    bloom: 0.5,
    busInterior: 5.0,
    shelterLight: 2.6,
    lampIntensity: 16,
    glassEmissive: 0.32,
    stripEmissive: 2.4,
    headlight: 0.85,
    dapple: 16
  }
};

function makeLamp(materials, x, z, flip = false) {
  const g = new THREE.Group();
  g.position.set(x, LAYOUT.sidewalkTop, z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 12), materials.metalSoft);
  base.position.y = 0.05;
  base.castShadow = true;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 3.05, 9), materials.metalSoft);
  pole.position.y = 1.575;
  pole.castShadow = true;
  g.add(pole);
  // 细长弯臂
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.05, 0),
    new THREE.Vector3(0, 3.28, flip ? -0.18 : 0.18),
    new THREE.Vector3(0, 3.34, flip ? -0.42 : 0.42)
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.026, 6, false), materials.metalSoft);
  arm.castShadow = true;
  g.add(arm);
  const headY = 3.26;
  const headZ = flip ? -0.46 : 0.46;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.07, 10), materials.metalSoft);
  cap.position.set(0, headY + 0.06, headZ);
  g.add(cap);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.2, 10), materials.lampGlass);
  lantern.position.set(0, headY - 0.055, headZ);
  g.add(lantern);

  const light = new THREE.PointLight(0xffb45c, 0, 7.5, 2);
  light.position.set(0, headY - 0.08, headZ);
  g.add(light);
  return { group: g, light, lantern };
}

/**
 * 模块 6：晴日 / 晚霞 / 花夜三套光照，平滑过渡
 */
export function createLighting(stage, materials, refs) {
  const group = new THREE.Group();
  group.name = 'lighting-rigs';

  const lampA = makeLamp(materials, -1.95, -1.65, false);
  const lampB = makeLamp(materials, 5.45, -2.15, true);
  group.add(lampA.group, lampB.group);

  // 树冠缝隙里透下的含蓄暖光
  const dappleA = new THREE.SpotLight(0xffc178, 0, 9, 0.7, 0.95, 2);
  dappleA.position.set(-1.6, 4.9, -2.4);
  dappleA.target.position.set(-2.2, 0, -0.6);
  group.add(dappleA, dappleA.target);
  const dappleB = new THREE.SpotLight(0xffc178, 0, 9, 0.65, 0.95, 2);
  dappleB.position.set(3.9, 4.6, -1.6);
  dappleB.target.position.set(4.6, 0, 0.6);
  group.add(dappleB, dappleB.target);

  const current = {
    sunIntensity: PRESETS.day.sunIntensity,
    sunColor: new THREE.Color(PRESETS.day.sunColor),
    sunPos: new THREE.Vector3(...PRESETS.day.sunPos),
    hemiIntensity: PRESETS.day.hemiIntensity,
    hemiSky: new THREE.Color(PRESETS.day.hemiSky),
    hemiGround: new THREE.Color(PRESETS.day.hemiGround),
    fillIntensity: PRESETS.day.fillIntensity,
    fillColor: new THREE.Color(PRESETS.day.fillColor),
    exposure: PRESETS.day.exposure,
    envIntensity: PRESETS.day.envIntensity,
    fogColor: new THREE.Color(PRESETS.day.fogColor),
    fogNear: PRESETS.day.fogNear,
    fogFar: PRESETS.day.fogFar,
    domeTop: new THREE.Color(PRESETS.day.domeTop),
    domeBottom: new THREE.Color(PRESETS.day.domeBottom),
    domeHorizon: new THREE.Color(PRESETS.day.domeHorizon),
    hills: PRESETS.day.hills.map((h) => new THREE.Color(h)),
    city: new THREE.Color(PRESETS.day.city),
    bloom: PRESETS.day.bloom,
    busInterior: 0,
    shelterLight: 0,
    lampIntensity: 0,
    glassEmissive: 0,
    stripEmissive: 0,
    headlight: 0.25,
    dapple: 0
  };

  const target = {
    ...PRESETS.day,
    sunColor: new THREE.Color(PRESETS.day.sunColor),
    sunPos: new THREE.Vector3(...PRESETS.day.sunPos),
    hemiSky: new THREE.Color(PRESETS.day.hemiSky),
    hemiGround: new THREE.Color(PRESETS.day.hemiGround),
    fillColor: new THREE.Color(PRESETS.day.fillColor),
    fogColor: new THREE.Color(PRESETS.day.fogColor),
    domeTop: new THREE.Color(PRESETS.day.domeTop),
    domeBottom: new THREE.Color(PRESETS.day.domeBottom),
    domeHorizon: new THREE.Color(PRESETS.day.domeHorizon),
    hills: PRESETS.day.hills.map((h) => new THREE.Color(h)),
    city: new THREE.Color(PRESETS.day.city)
  };

  let mode = 'day';
  let autoTimer = 0;
  let autoPaused = false;
  let blend = 0; // 0 settled → 1 just switched
  const AUTO_INTERVAL = 18;

  function setPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    mode = name;
    target.sunIntensity = p.sunIntensity;
    target.sunColor.set(p.sunColor);
    target.sunPos.set(...p.sunPos);
    target.hemiIntensity = p.hemiIntensity;
    target.hemiSky.set(p.hemiSky);
    target.hemiGround.set(p.hemiGround);
    target.fillIntensity = p.fillIntensity;
    target.fillColor.set(p.fillColor);
    target.exposure = p.exposure;
    target.envIntensity = p.envIntensity;
    target.fogColor.set(p.fogColor);
    target.fogNear = p.fogNear;
    target.fogFar = p.fogFar;
    target.domeTop.set(p.domeTop);
    target.domeBottom.set(p.domeBottom);
    target.domeHorizon.set(p.domeHorizon);
    p.hills.forEach((h, i) => target.hills[i].set(h));
    target.city.set(p.city);
    target.bloom = p.bloom;
    target.busInterior = p.busInterior;
    target.shelterLight = p.shelterLight;
    target.lampIntensity = p.lampIntensity;
    target.glassEmissive = p.glassEmissive;
    target.stripEmissive = p.stripEmissive;
    target.headlight = p.headlight;
    target.dapple = p.dapple;
    blend = 1;
    autoTimer = 0;
  }

  let bloomPass = null;
  function attachBloom(pass) {
    bloomPass = pass;
  }

  let backdropUniforms = null;
  let hillMats = null;
  let cityMat = null;
  function attachBackdrop(backdrop) {
    backdropUniforms = backdrop.uniforms;
    hillMats = backdrop.hillMats;
    cityMat = backdrop.cityMat;
  }

  const smooth = (dt) => 1 - Math.exp(-dt * 2.2);

  function update(dt, elapsed) {
    blend = Math.max(0, blend - dt * 0.6);
    const k = smooth(dt);

    current.sunIntensity += (target.sunIntensity - current.sunIntensity) * k;
    current.sunColor.lerp(target.sunColor, k);
    current.sunPos.lerp(target.sunPos, k);
    current.hemiIntensity += (target.hemiIntensity - current.hemiIntensity) * k;
    current.hemiSky.lerp(target.hemiSky, k);
    current.hemiGround.lerp(target.hemiGround, k);
    current.fillIntensity += (target.fillIntensity - current.fillIntensity) * k;
    current.fillColor.lerp(target.fillColor, k);
    current.exposure += (target.exposure - current.exposure) * k;
    current.envIntensity += (target.envIntensity - current.envIntensity) * k;
    current.fogColor.lerp(target.fogColor, k);
    current.fogNear += (target.fogNear - current.fogNear) * k;
    current.fogFar += (target.fogFar - current.fogFar) * k;
    current.domeTop.lerp(target.domeTop, k);
    current.domeBottom.lerp(target.domeBottom, k);
    current.domeHorizon.lerp(target.domeHorizon, k);
    current.hills.forEach((c, i) => c.lerp(target.hills[i], k));
    current.city.lerp(target.city, k);
    current.bloom += (target.bloom - current.bloom) * k;
    current.busInterior += (target.busInterior - current.busInterior) * k;
    current.shelterLight += (target.shelterLight - current.shelterLight) * k;
    current.lampIntensity += (target.lampIntensity - current.lampIntensity) * k;
    current.glassEmissive += (target.glassEmissive - current.glassEmissive) * k;
    current.stripEmissive += (target.stripEmissive - current.stripEmissive) * k;
    current.headlight += (target.headlight - current.headlight) * k;
    current.dapple += (target.dapple - current.dapple) * k;

    stage.sun.intensity = current.sunIntensity;
    stage.sun.color.copy(current.sunColor);
    stage.sun.position.copy(current.sunPos);
    stage.hemi.intensity = current.hemiIntensity;
    stage.hemi.color.copy(current.hemiSky);
    stage.hemi.groundColor.copy(current.hemiGround);
    stage.fill.intensity = current.fillIntensity;
    stage.fill.color.copy(current.fillColor);
    stage.renderer.toneMappingExposure = current.exposure;
    stage.scene.environmentIntensity = current.envIntensity;
    stage.scene.fog.color.copy(current.fogColor);
    stage.scene.fog.near = current.fogNear;
    stage.scene.fog.far = current.fogFar;

    if (backdropUniforms) {
      backdropUniforms.uTop.value.copy(current.domeTop);
      backdropUniforms.uBottom.value.copy(current.domeBottom);
      backdropUniforms.uHorizon.value.copy(current.domeHorizon);
      backdropUniforms.uTime.value = elapsed;
    }
    if (hillMats) hillMats.forEach((m, i) => m.color.copy(current.hills[i]));
    if (cityMat) cityMat.color.copy(current.city);

    if (bloomPass) bloomPass.strength = current.bloom;

    if (refs.bus) {
      refs.bus.interiorLight.intensity = current.busInterior;
      materials.glass.emissiveIntensity = current.glassEmissive;
      materials.warmLightStrip.emissiveIntensity = current.stripEmissive;
      materials.headlight.emissiveIntensity = current.headlight;
    }
    if (refs.shelter) refs.shelter.shelterLight.intensity = current.shelterLight;
    lampA.light.intensity = current.lampIntensity;
    lampB.light.intensity = current.lampIntensity;
    materials.lampGlass.emissiveIntensity = 0.15 + current.lampIntensity * 0.16;
    dappleA.intensity = current.dapple;
    dappleB.intensity = current.dapple;

    if (blend > 0.05) {
      stage.requestShadowRefresh(2);
    }

    // 环境轮播
    if (!autoPaused) {
      autoTimer += dt;
      if (autoTimer > AUTO_INTERVAL) {
        const idx = MODE_ORDER.indexOf(mode);
        const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length];
        setPreset(next);
        if (typeof onAutoSwitch === 'function') onAutoSwitch(next);
      }
    }
  }

  let onAutoSwitch = null;
  function setAutoSwitchHandler(fn) {
    onAutoSwitch = fn;
  }

  return {
    group,
    current,
    setPreset,
    attachBloom,
    attachBackdrop,
    setAutoSwitchHandler,
    update,
    get mode() {
      return mode;
    },
    pause() {
      autoPaused = true;
    },
    resume() {
      autoPaused = false;
      autoTimer = 0;
    },
    get paused() {
      return autoPaused;
    }
  };
}
