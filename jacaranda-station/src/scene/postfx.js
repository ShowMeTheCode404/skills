import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const FinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.66 },
    uGrain: { value: 0.02 },
    uSat: { value: 1.06 },
    uWarm: { value: new THREE.Color(0xfff4e8) },
    uWarmStrength: { value: 0.04 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uSat;
    uniform vec3 uWarm;
    uniform float uWarmStrength;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(443.897, 441.423));
      p += dot(p, p.yx + 19.19);
      return fract((p.x + p.y) * p.x);
    }

    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(lum), col, uSat);
      col *= mix(vec3(1.0), uWarm, uWarmStrength);

      float dist = distance(vUv, vec2(0.5, 0.48));
      float vig = smoothstep(0.92, 0.34, dist);
      col *= mix(1.0, 0.72 + 0.28 * vig, uVignette);

      // 纸张颗粒
      float n = hash(vUv * vec2(1310.0, 840.0) + fract(uTime * 0.12) * 31.0) - 0.5;
      col += n * uGrain;

      gl_FragColor = vec4(col, 1.0);
    }
  `
};

export function createPostFX(stage) {
  const { renderer, scene, camera } = stage;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());

  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType,
    samples: 4
  });

  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(window.innerWidth, window.innerHeight);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.08,
    0.42,
    0.95
  );
  composer.addPass(bloomPass);

  const finishPass = new ShaderPass(FinishShader);
  composer.addPass(finishPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  function render(elapsed) {
    finishPass.uniforms.uTime.value = elapsed || 0;
    composer.render();
  }

  function setSize(w, h) {
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
  }

  return { composer, bloomPass, finishPass, render, setSize };
}
