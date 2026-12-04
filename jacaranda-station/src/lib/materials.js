import * as THREE from 'three';
import {
  createTileTextures,
  createWoodTexture,
  createAsphaltTexture,
  createBarkTexture,
  createContactShadowTexture,
  createPosterTextures,
  createTicketTextures
} from './textures.js';

function pbr(params) {
  return new THREE.MeshPhysicalMaterial({
    roughness: 0.75,
    metalness: 0.0,
    envMapIntensity: 0.9,
    ...params
  });
}

/**
 * 全场景共享材质表：所有构件都从这里取材质，避免重复创建。
 * 全部为 MeshPhysicalMaterial（PBR），不使用 MeshBasicMaterial。
 */
export function createMaterials() {
  const tiles = createTileTextures();
  const woodMap = createWoodTexture();
  const asphaltMap = createAsphaltTexture();
  const barkMap = createBarkTexture();
  const contactMap = createContactShadowTexture();
  const posterPages = createPosterTextures();
  const ticketTextures = createTicketTextures();

  const poster = pbr({
    map: posterPages[0],
    color: 0xcfc4b7,
    roughness: 0.78,
    clearcoat: 0.04,
    clearcoatRoughness: 0.6,
    envMapIntensity: 0.45
  });

  const glass = pbr({
    color: 0x8ea4b8,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.8,
    emissive: new THREE.Color(0xffb96a),
    emissiveIntensity: 0
  });

  const mats = {
    wood: pbr({
      map: woodMap,
      color: 0x9d8672,
      roughness: 0.8,
      clearcoat: 0.08,
      clearcoatRoughness: 0.8
    }),
    bark: pbr({
      map: barkMap,
      color: 0x9d8874,
      roughness: 0.93,
      envMapIntensity: 0.45
    }),
    canopyShade: pbr({
      map: contactMap,
      color: 0x241d20,
      transparent: true,
      opacity: 0.4,
      roughness: 1,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    }),
    tile: pbr({
      map: tiles.map,
      aoMap: tiles.aoMap,
      aoMapIntensity: 0.62,
      color: 0xc2b8ae,
      roughness: 0.9,
      envMapIntensity: 0.55
    }),
    asphalt: pbr({
      map: asphaltMap,
      color: 0xa8adb8,
      roughness: 0.96,
      envMapIntensity: 0.55
    }),
    curb: pbr({ color: 0xb9b0a4, roughness: 0.86, envMapIntensity: 0.6 }),
    curbJoint: pbr({ color: 0x9a9187, roughness: 0.9 }),
    metalDark: pbr({ color: 0x35322f, metalness: 0.72, roughness: 0.42, envMapIntensity: 1.1 }),
    metalSoft: pbr({ color: 0x585450, metalness: 0.55, roughness: 0.5, envMapIntensity: 1.0 }),
    brass: pbr({ color: 0xc4a97a, metalness: 0.82, roughness: 0.32, envMapIntensity: 1.3 }),
    cream: pbr({ color: 0xebe1d3, roughness: 0.56, clearcoat: 0.14, clearcoatRoughness: 0.6 }),
    creamDark: pbr({ color: 0xd8ccbc, roughness: 0.66 }),
    lavenderPaint: pbr({ color: 0x9a83bf, roughness: 0.44, clearcoat: 0.4, clearcoatRoughness: 0.32, envMapIntensity: 1.0 }),
    lavenderDeep: pbr({ color: 0x7e69a2, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    seat: pbr({ color: 0x7a6b8d, roughness: 0.86 }),
    seatLight: pbr({ color: 0xa193b3, roughness: 0.84 }),
    interior: pbr({ color: 0x5f5650, roughness: 0.85 }),
    tire: pbr({ color: 0x1c1b1c, roughness: 0.95, envMapIntensity: 0.35 }),
    rim: pbr({ color: 0xd6cfc0, metalness: 0.55, roughness: 0.36 }),
    glass,
    glassClear: pbr({
      color: 0xaec3cf,
      roughness: 0.04,
      metalness: 0.05,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
      envMapIntensity: 2.0
    }),
    headlight: pbr({
      color: 0xfff2cf,
      roughness: 0.2,
      metalness: 0.2,
      emissive: new THREE.Color(0xffd89b),
      emissiveIntensity: 0.3
    }),
    benchWood: pbr({ color: 0x997559, roughness: 0.72, clearcoat: 0.12 }),
    benchMetal: pbr({ color: 0x4c4742, metalness: 0.6, roughness: 0.44 }),
    soil: pbr({ color: 0x3b2e26, roughness: 1 }),
    grate: pbr({ color: 0x3f3a33, metalness: 0.6, roughness: 0.5 }),
    grateHi: pbr({ color: 0x5d564b, metalness: 0.55, roughness: 0.48 }),
    poster,
    adPanel: pbr({ color: 0x9387a4, roughness: 0.72, clearcoat: 0.08 }),
    posterFrame: pbr({ color: 0x8f8579, metalness: 0.45, roughness: 0.45 }),
    paper: pbr({ color: 0xf1e7d8, roughness: 0.94 }),
    paperShadow: pbr({ color: 0xdfd2c2, roughness: 0.94 }),
    magazineA: pbr({ color: 0xc7b2d9, roughness: 0.8 }),
    magazineB: pbr({ color: 0xe2d3b8, roughness: 0.8 }),
    magazineC: pbr({ color: 0x9fb6b3, roughness: 0.8 }),
    contactShadow: pbr({
      map: contactMap,
      color: 0x241d20,
      transparent: true,
      opacity: 0.72,
      roughness: 1,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    }),
    lampGlass: pbr({
      color: 0xffd9a0,
      roughness: 0.18,
      metalness: 0.1,
      emissive: new THREE.Color(0xffb45c),
      emissiveIntensity: 0.15
    }),
    warmLightStrip: pbr({
      color: 0xffe2b8,
      roughness: 0.4,
      emissive: new THREE.Color(0xffb35e),
      emissiveIntensity: 0
    }),
    ticket: pbr({
      map: ticketTextures.ticket,
      roughness: 0.86,
      clearcoat: 0.05,
      envMapIntensity: 0.5
    }),
    stub: pbr({
      map: ticketTextures.stub,
      roughness: 0.86,
      clearcoat: 0.05,
      envMapIntensity: 0.5
    }),
    envelope: pbr({ color: 0xe9ddc9, roughness: 0.9 }),
    envelopeFlap: pbr({ color: 0xdfd1ba, roughness: 0.92 }),
    envelopeSeal: pbr({ color: 0x8d76b8, roughness: 0.45, metalness: 0.15 }),
    board: pbr({ color: 0x6c5a49, roughness: 0.8 })
  };

  mats._posterPages = posterPages;
  mats._ticketTextures = ticketTextures;
  mats._contactTexture = contactMap;
  return mats;
}
