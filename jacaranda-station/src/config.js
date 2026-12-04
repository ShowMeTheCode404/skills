// 沙盘核心尺度（单位：米，但整体是微缩模型尺度）
export const BASE = {
  width: 14,
  depth: 8.4,
  height: 0.72,
  radius: 0.13
};

export const LAYOUT = {
  // 人行道（米灰色瓷砖）顶面
  sidewalkTop: 0.1,
  sidewalkZFrom: -4.2,
  sidewalkZTo: 2.7,
  // 深蓝灰道路（仅窄窄一条）
  roadTop: 0.06,
  roadZFrom: 2.74,
  roadZTo: 4.14,
  curbZ: 2.72,
  curbTop: 0.185,
  curbHeight: 0.17,
  curbWidth: 0.2
};

export const CAMERA = {
  fov: 31,
  start: { x: 9.0, y: 8.8, z: 18.8 },
  target: { x: 0.35, y: 1.35, z: -0.05 },
  minDistance: 7.5,
  maxDistance: 30,
  minPolar: 0.32,
  maxPolar: 1.47
};

export const TREE_SPOTS = [
  { x: -6.35, z: 1.95, h: 4.9, lean: 0.55, seed: 11, girth: 1.0 },
  { x: -3.05, z: -2.95, h: 5.75, lean: 0.4, seed: 27, girth: 1.06 },
  { x: 0.55, z: -3.25, h: 6.05, lean: 0.05, seed: 43, girth: 1.12 },
  { x: 3.95, z: -2.55, h: 5.35, lean: -0.45, seed: 58, girth: 1.02 },
  { x: 6.1, z: -0.5, h: 4.55, lean: -0.6, seed: 73, girth: 0.94 },
  { x: -6.35, z: -2.65, h: 3.9, lean: 0.2, seed: 91, girth: 0.8 }
];

export const BUS_POS = { x: 4.35, z: 3.42 };
export const SHELTER_POS = { x: -4.1, z: 0.45 };
export const TICKET_POS = { x: 0.15, z: 2.2 };

export const MODE_ORDER = ['day', 'dusk', 'night'];
