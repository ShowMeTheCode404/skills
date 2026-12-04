import * as THREE from 'three';
import { mulberry32, rand } from '../lib/rng.js';

/**
 * 模块 6：纸景背景
 * 暖灰白 / 淡紫纱幕穹顶 + 低对比纸片远山 + 少量城市剪影
 */
export function createBackdrop() {
  const group = new THREE.Group();
  group.name = 'backdrop';

  const uniforms = {
    uTop: { value: new THREE.Color(0xf6f1ea) },
    uBottom: { value: new THREE.Color(0xd9cfda) },
    uHorizon: { value: new THREE.Color(0xeee5e6) },
    uTime: { value: 0 }
  };

  const domeMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uBottom;
      uniform vec3 uHorizon;
      uniform float uTime;
      varying vec3 vWorld;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      void main() {
        vec3 dir = normalize(vWorld);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uBottom, uTop, smoothstep(0.42, 0.95, h));
        float glow = smoothstep(0.55, 0.42, h) * smoothstep(0.18, 0.42, h);
        col = mix(col, uHorizon, glow * 0.55);
        // 极轻的纸张纤维颗粒
        float g = hash(floor(dir.xz * 520.0) + floor(uTime * 2.0));
        col += (g - 0.5) * 0.012;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 40, 20), domeMat);
  dome.renderOrder = -100;
  dome.frustumCulled = false;
  group.add(dome);

  const hillDefs = [
    { z: -27, base: -1.2, amp: 2.6, seed: 3, color: 0xb7aac0 },
    { z: -22, base: -1.4, amp: 2.0, seed: 11, color: 0xa79ab2 },
    { z: -17, base: -1.8, amp: 1.45, seed: 23, color: 0x988ba5 }
  ];

  const hillMats = [];
  hillDefs.forEach((def) => {
    const rng = mulberry32(def.seed);
    const shape = new THREE.Shape();
    const x0 = -42;
    const x1 = 42;
    shape.moveTo(x0, -4);
    const steps = 56;
    let lastY = def.base;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const wave =
        Math.sin(t * Math.PI * 3.1 + def.seed) * 0.5 +
        Math.sin(t * Math.PI * 7.7 + def.seed * 2.3) * 0.28 +
        (rng() - 0.5) * 0.22;
      lastY = def.base + def.amp * (1.0 + wave * 0.5);
      shape.lineTo(x, lastY);
    }
    shape.lineTo(x1, -4);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.5,
      bevelEnabled: false,
      curveSegments: 1
    });
    const mat = new THREE.MeshPhysicalMaterial({
      color: def.color,
      roughness: 1,
      metalness: 0,
      envMapIntensity: 0.25,
      flatShading: true
    });
    const hill = new THREE.Mesh(geo, mat);
    hill.position.z = def.z;
    hill.receiveShadow = false;
    hill.castShadow = false;
    hill.renderOrder = -50;
    group.add(hill);
    hillMats.push(mat);
  });

  // 少量城市剪影
  const rng = mulberry32(71);
  const cityMat = new THREE.MeshPhysicalMaterial({
    color: 0xb0a4b5,
    roughness: 0.98,
    metalness: 0,
    envMapIntensity: 0.2
  });
  const cityParts = [];
  for (let i = 0; i < 11; i++) {
    const w = rand(rng, 0.45, 1.0);
    const d = rand(rng, 0.35, 0.7);
    const h = rand(rng, 0.5, 1.35);
    const x = rand(rng, -17, 17);
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate(x, -1.0 + h / 2, rand(rng, -18.2, -16.4));
    cityParts.push(geo);
  }
  const cityGroup = new THREE.Group();
  cityParts.forEach((g) => {
    const b = new THREE.Mesh(g, cityMat);
    cityGroup.add(b);
  });
  cityGroup.renderOrder = -40;
  group.add(cityGroup);

  return {
    group,
    uniforms,
    hillMats,
    cityMat,
    dome
  };
}
