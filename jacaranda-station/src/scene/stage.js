import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAMERA } from '../config.js';
import { createEnvironmentTexture } from '../lib/textures.js';

/**
 * 模块 1：渲染器 / 相机 / 控制器 / 阴影 / PBR 环境基础
 */
export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xebe3df);
  scene.fog = new THREE.Fog(0xe8dfe2, 26, 62);

  const camera = new THREE.PerspectiveCamera(
    CAMERA.fov,
    window.innerWidth / window.innerHeight,
    0.1,
    160
  );
  camera.position.set(CAMERA.start.x, CAMERA.start.y, CAMERA.start.z);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(CAMERA.target.x, CAMERA.target.y, CAMERA.target.z);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.8;
  controls.panSpeed = 0.6;
  controls.screenSpacePanning = false;
  controls.minDistance = CAMERA.minDistance;
  controls.maxDistance = CAMERA.maxDistance;
  controls.minPolarAngle = CAMERA.minPolar;
  controls.maxPolarAngle = CAMERA.maxPolar;
  controls.autoRotate = false;
  controls.update();

  // ---- HDR 环境贴图：程序化柔和穹顶 ----
  const envSource = createEnvironmentTexture();
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(envSource);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.9;
  envSource.dispose();
  pmrem.dispose();

  // ---- 基础光照（模块 6 会扩展为三套可切换光照）----
  const sun = new THREE.DirectionalLight(0xfff0da, 2.05);
  sun.position.set(-6.2, 11.5, 7.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 11;
  sun.shadow.camera.bottom = -11;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 4;
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(0xe4ecfb, 0xbba994, 0.92);
  scene.add(hemi);

  const fill = new THREE.DirectionalLight(0xb9c9e8, 0.45);
  fill.position.set(8, 4.5, 10);
  scene.add(fill);

  const ambient = new THREE.AmbientLight(0xfff6ef, 0.08);
  scene.add(ambient);

  const updaters = new Set();
  const clock = new THREE.Clock();
  let shadowWarm = 0;

  function requestShadowRefresh(frames = 2) {
    shadowWarm = Math.max(shadowWarm, frames);
    renderer.shadowMap.needsUpdate = true;
  }
  requestShadowRefresh(3);

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (typeof stage.onResize === 'function') stage.onResize(w, h);
  }

  const stage = {
    renderer,
    scene,
    camera,
    controls,
    sun,
    hemi,
    fill,
    ambient,
    clock,
    updaters,
    addUpdater(fn) {
      updaters.add(fn);
      return () => updaters.delete(fn);
    },
    requestShadowRefresh,
    update(dt, elapsed) {
      controls.update();
      for (const fn of updaters) fn(dt, elapsed);
      if (shadowWarm > 0) {
        shadowWarm -= 1;
        renderer.shadowMap.needsUpdate = true;
      }
    },
    onResize: null,
    resize: onResize
  };

  window.addEventListener('resize', onResize);

  return stage;
}
