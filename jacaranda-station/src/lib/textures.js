import * as THREE from 'three';
import { mulberry32 } from './rng.js';

function makeCanvas(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  return canvas;
}

function toTexture(canvas, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = aniso;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function paperNoise(ctx, w, h, rng, alpha = 0.05, count = 2600) {
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const v = rng() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rng()})`;
    ctx.fillRect(x, y, 1 + rng() * 2, 1 + rng() * 2);
  }
}

/* ------------------------------------------------------------------ */
/* 米灰色瓷砖人行道（颜色 + AO 两张图，AO 压暗砖缝）                   */
/* ------------------------------------------------------------------ */
export function createTileTextures() {
  const size = 512;
  const tiles = 4;
  const cell = size / tiles;
  const rng = mulberry32(7);
  const colorCanvas = makeCanvas(size, size, (ctx) => {
    ctx.fillStyle = '#b8aca0';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j < tiles; j++) {
        const tone = 208 + Math.floor(rng() * 18);
        ctx.fillStyle = `rgb(${tone},${tone - 6},${tone - 14})`;
        ctx.fillRect(i * cell + 2, j * cell + 2, cell - 4, cell - 4);
        // 砖面轻微水渍
        if (rng() > 0.55) {
          const gx = i * cell + cell * (0.2 + rng() * 0.6);
          const gy = j * cell + cell * (0.2 + rng() * 0.6);
          const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, cell * 0.38);
          g.addColorStop(0, 'rgba(120,108,96,0.10)');
          g.addColorStop(1, 'rgba(120,108,96,0)');
          ctx.fillStyle = g;
          ctx.fillRect(i * cell, j * cell, cell, cell);
        }
      }
    }
    for (let i = 0; i < 1500; i++) {
      const x = rng() * size;
      const y = rng() * size;
      ctx.fillStyle = `rgba(${90 + rng() * 90},${84 + rng() * 80},${76 + rng() * 70},${0.05 + rng() * 0.09})`;
      ctx.fillRect(x, y, 1 + rng() * 2.2, 1 + rng() * 2.2);
    }
    // 砖缝
    ctx.strokeStyle = 'rgba(126,114,102,0.75)';
    ctx.lineWidth = 2.6;
    for (let i = 0; i <= tiles; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(size, i * cell);
      ctx.stroke();
    }
  });

  const aoCanvas = makeCanvas(size, size, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    const rng2 = mulberry32(19);
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j < tiles; j++) {
        // 每块砖边缘轻微环境遮蔽
        const g = ctx.createLinearGradient(i * cell, j * cell, i * cell, (j + 1) * cell);
        g.addColorStop(0, 'rgba(70,70,70,0.30)');
        g.addColorStop(0.12, 'rgba(255,255,255,0)');
        g.addColorStop(0.88, 'rgba(255,255,255,0)');
        g.addColorStop(1, 'rgba(70,70,70,0.30)');
        ctx.fillStyle = g;
        ctx.fillRect(i * cell, j * cell, cell, cell);
      }
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(120,120,120,${rng2() * 0.12})`;
      ctx.fillRect(rng2() * size, rng2() * size, 2 + rng2() * 3, 2 + rng2() * 3);
    }
  });

  const map = toTexture(colorCanvas, { repeat: [5.8, 2.9] });
  const aoMap = toTexture(aoCanvas, { repeat: [5.8, 2.9], srgb: false });
  aoMap.channel = 0;
  return { map, aoMap };
}

/* ------------------------------------------------------------------ */
/* 灰褐色木质底座侧面                                                  */
/* ------------------------------------------------------------------ */
export function createWoodTexture() {
  const size = 512;
  const rng = mulberry32(31);
  const canvas = makeCanvas(size, size, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#7a6858');
    bg.addColorStop(0.5, '#6d5b4c');
    bg.addColorStop(1, '#5c4c3f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 120; i++) {
      const y = rng() * size;
      const amp = 2 + rng() * 8;
      const alpha = 0.04 + rng() * 0.12;
      ctx.strokeStyle = rng() > 0.45
        ? `rgba(58,45,35,${alpha})`
        : `rgba(170,150,128,${alpha * 0.8})`;
      ctx.lineWidth = 0.6 + rng() * 2.2;
      ctx.beginPath();
      for (let x = -10; x <= size + 10; x += 8) {
        const yy = y + Math.sin(x * 0.012 + i) * amp + Math.sin(x * 0.045 + i * 2.1) * amp * 0.3;
        if (x === -10) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const x = rng() * size;
      const y = rng() * size;
      ctx.strokeStyle = 'rgba(45,34,27,0.20)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + rng() * 12, 2 + rng() * 4, rng() * Math.PI, 0, Math.PI * 2);
      ctx.stroke();
    }
    paperNoise(ctx, size, size, rng, 0.05, 1600);
  });
  return toTexture(canvas, { repeat: [2.4, 1] });
}

/* ------------------------------------------------------------------ */
/* 深褐色树皮                                                          */
/* ------------------------------------------------------------------ */
export function createBarkTexture() {
  const w = 256;
  const h = 512;
  const rng = mulberry32(83);
  const canvas = makeCanvas(w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#4a3a2e');
    g.addColorStop(0.35, '#5b4637');
    g.addColorStop(0.65, '#4c3a2d');
    g.addColorStop(1, '#3f3027');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = rng() * w;
      const light = rng() > 0.5;
      ctx.strokeStyle = light ? `rgba(150,125,100,${0.08 + rng() * 0.18})` : `rgba(28,20,15,${0.12 + rng() * 0.28})`;
      ctx.lineWidth = 0.8 + rng() * 2.6;
      ctx.beginPath();
      for (let y = -10; y <= h + 10; y += 10) {
        const xx = x + Math.sin(y * 0.03 + i) * 3 + Math.sin(y * 0.011 + i * 2) * 4;
        if (y === -10) ctx.moveTo(xx, y);
        else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(30,21,16,${0.15 + rng() * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(rng() * w, rng() * h, 2 + rng() * 5, 5 + rng() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    paperNoise(ctx, w, h, rng, 0.06, 1400);
  });
  return toTexture(canvas, { repeat: [2.2, 1.2] });
}

/* ------------------------------------------------------------------ */
/* 深蓝灰色道路                                                        */
/* ------------------------------------------------------------------ */
export function createAsphaltTexture() {
  const size = 512;
  const rng = mulberry32(53);
  const canvas = makeCanvas(size, size, (ctx) => {
    ctx.fillStyle = '#3e434d';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 9000; i++) {
      const v = 40 + rng() * 70;
      ctx.fillStyle = `rgba(${v},${v + 4},${v + 12},${0.12 + rng() * 0.4})`;
      ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 2.4, 1 + rng() * 2.4);
    }
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = `rgba(24,28,35,${0.08 + rng() * 0.10})`;
      ctx.lineWidth = 3 + rng() * 7;
      ctx.beginPath();
      ctx.moveTo(rng() * size, 0);
      ctx.bezierCurveTo(rng() * size, size * 0.3, rng() * size, size * 0.7, rng() * size, size);
      ctx.stroke();
    }
  });
  return toTexture(canvas, { repeat: [4.5, 1.2] });
}

/* ------------------------------------------------------------------ */
/* 接触阴影贴片（柔和径向渐变）                                        */
/* ------------------------------------------------------------------ */
export function createContactShadowTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size, (ctx) => {
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, 'rgba(28,22,26,0.62)');
    g.addColorStop(0.42, 'rgba(28,22,26,0.30)');
    g.addColorStop(0.74, 'rgba(28,22,26,0.08)');
    g.addColorStop(1, 'rgba(28,22,26,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* 海报：三页手绘风插画                                                */
/* ------------------------------------------------------------------ */
function drawBlossom(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.5, r * 0.34, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = alpha * 0.9;
  ctx.fillStyle = '#f6e9c9';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTreeSilhouette(ctx, w, h, seed) {
  const rng = mulberry32(seed);
  const baseX = w * 0.3;
  const baseY = h * 0.9;
  ctx.strokeStyle = 'rgba(72,52,48,0.62)';
  ctx.lineCap = 'round';
  const branch = (x, y, len, ang, wid, depth) => {
    const nx = x + Math.cos(ang) * len;
    const ny = y + Math.sin(ang) * len;
    ctx.lineWidth = wid;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + nx) / 2 + (rng() - 0.5) * 18, (y + ny) / 2, nx, ny);
    ctx.stroke();
    if (depth <= 0) {
      for (let k = 0; k < 7; k++) {
        drawBlossom(
          ctx,
          nx + (rng() - 0.5) * 66,
          ny + (rng() - 0.5) * 48,
          8 + rng() * 11,
          rng() > 0.3 ? '#8865bc' : '#ac94d4',
          0.62 + rng() * 0.34
        );
      }
      return;
    }
    branch(nx, ny, len * 0.68, ang - 0.32 - rng() * 0.4, wid * 0.62, depth - 1);
    branch(nx, ny, len * 0.72, ang + 0.28 + rng() * 0.35, wid * 0.6, depth - 1);
    if (rng() > 0.55) branch(nx, ny, len * 0.55, ang + 0.02, wid * 0.5, depth - 1);
  };
  branch(baseX, baseY, h * 0.26, -Math.PI / 2 + 0.08, 11, 3);
}

function posterBase(ctx, w, h, top, bottom, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const rng = mulberry32(seed);
  paperNoise(ctx, w, h, rng, 0.055, 4200);
}

function verticalText(ctx, text, x, y, size, color, gap = 1.16) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `500 ${size}px "Songti SC", "Noto Serif SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], x, y + i * size * gap);
  }
  ctx.restore();
}

export function createPosterTextures() {
  const w = 620;
  const h = 860;

  const page1 = makeCanvas(w, h, (ctx) => {
    posterBase(ctx, w, h, '#ede0cd', '#e0cfcb', 5);
    // 淡紫水彩雾团
    const rng = mulberry32(77);
    for (let i = 0; i < 7; i++) {
      const cx = rng() * w;
      const cy = h * (0.2 + rng() * 0.5);
      const rad = 90 + rng() * 150;
      const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, rad);
      g.addColorStop(0, 'rgba(163,138,201,0.20)');
      g.addColorStop(1, 'rgba(163,138,201,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    drawTreeSilhouette(ctx, w, h, 12);
    ctx.strokeStyle = 'rgba(110,89,130,0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    verticalText(ctx, '蓝花楹', w - 112, 150, 66, '#47305c', 1.08);
    verticalText(ctx, '花季限定', w - 58, 168, 22, 'rgba(71,48,92,0.8)', 1.5);
    ctx.fillStyle = 'rgba(72,56,72,0.66)';
    ctx.font = '500 14px "Songti SC", serif';
    ctx.letterSpacing = '6px';
    ctx.fillText('KUNMING  ·  SPRING  2026', 44, h - 58);
    ctx.font = '11px "Songti SC", serif';
    ctx.fillStyle = 'rgba(72,56,72,0.45)';
    ctx.fillText('JACARANDA  SEASON  /  STATION  POSTER  No.01', 44, h - 38);
  });

  const page2 = makeCanvas(w, h, (ctx) => {
    posterBase(ctx, w, h, '#e8dfee', '#d4c7e2', 9);
    // 淡金日轮
    const g = ctx.createRadialGradient(w * 0.72, h * 0.26, 10, w * 0.72, h * 0.26, 200);
    g.addColorStop(0, 'rgba(238,214,177,0.85)');
    g.addColorStop(1, 'rgba(238,214,177,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 双层巴士剪影
    ctx.fillStyle = 'rgba(126,109,163,0.85)';
    ctx.beginPath();
    ctx.roundRect(86, 470, 420, 170, 26);
    ctx.fill();
    ctx.fillStyle = 'rgba(234,226,242,0.9)';
    for (let i = 0; i < 4; i++) ctx.roundRect(112 + i * 92, 500, 62, 44, 10), ctx.fill();
    for (let i = 0; i < 4; i++) ctx.roundRect(112 + i * 92, 566, 62, 30, 8), ctx.fill();
    ctx.fillStyle = 'rgba(74,59,88,0.85)';
    ctx.beginPath();
    ctx.arc(166, 652, 30, 0, Math.PI * 2);
    ctx.arc(426, 652, 30, 0, Math.PI * 2);
    ctx.fill();
    drawBlossom(ctx, 150, 430, 26, '#a98fd0', 0.9);
    drawBlossom(ctx, 452, 410, 20, '#c5b2e3', 0.9);
    verticalText(ctx, '春城慢车', w - 110, 150, 52, '#48325f', 1.12);
    ctx.fillStyle = 'rgba(88,67,113,0.66)';
    ctx.font = '500 13px "Songti SC", serif';
    ctx.fillText('SLOW  LINE  TO  SPRING', 86, 760);
    ctx.font = '11px "Songti SC", serif';
    ctx.fillStyle = 'rgba(88,67,113,0.45)';
    ctx.fillText('STATION  POSTER  No.02', 86, 788);
  });

  const page3 = makeCanvas(w, h, (ctx) => {
    posterBase(ctx, w, h, '#ebe1db', '#dcd0d5', 13);
    const rng = mulberry32(101);
    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = rng() * h * 0.82;
      const r = 4 + rng() * 10;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rng() * Math.PI * 2);
      ctx.fillStyle = rng() > 0.35 ? 'rgba(135,104,182,0.8)' : 'rgba(188,162,216,0.8)';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.55, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(109,88,128,0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(28, 28, w - 56, h - 56, 4);
    ctx.stroke();
    verticalText(ctx, '花落站台', w - 92, 190, 58, '#47305c', 1.1);
    verticalText(ctx, '四月二十六日 · 晴', w - 160, 470, 17, 'rgba(71,48,92,0.75)', 1.9);
    ctx.fillStyle = 'rgba(72,56,72,0.5)';
    ctx.font = '500 11px "Songti SC", serif';
    ctx.fillText('BLOSSOM  FALLS  WHERE  THE  TRAIN  WAITS', 44, h - 52);
  });

  const mk = (canvas) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  return [mk(page1), mk(page2), mk(page3)];
}

/* ------------------------------------------------------------------ */
/* 车票 / 副券                                                         */
/* ------------------------------------------------------------------ */
export function createTicketTextures() {
  const w = 900;
  const h = 400;

  const ticket = makeCanvas(w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f6efe3');
    g.addColorStop(0.6, '#efe5d6');
    g.addColorStop(1, '#e8ddce');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(5);
    paperNoise(ctx, w, h, rng, 0.05, 2600);

    // 紫色细边框
    ctx.strokeStyle = 'rgba(120,97,150,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(120,97,150,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // 左侧花枝
    ctx.save();
    ctx.translate(120, h * 0.78);
    ctx.strokeStyle = 'rgba(84,64,62,0.66)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.bezierCurveTo(18, -40, 50, -100, 96, -138);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(46, -52);
    ctx.bezierCurveTo(86, -80, 120, -70, 150, -96);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      drawBlossom(
        ctx,
        26 + rng() * 150,
        -150 + rng() * 130,
        8 + rng() * 12,
        rng() > 0.25 ? '#9d82c8' : '#c8b4e4',
        0.8
      );
    }
    ctx.restore();

    ctx.fillStyle = '#4d3a58';
    ctx.font = '600 46px "Songti SC", serif';
    ctx.fillText('蓝花楹花季·乘车票', 250, 96);
    ctx.font = '500 15px "Songti SC", serif';
    ctx.fillStyle = 'rgba(77,58,88,0.72)';
    ctx.fillText('JACARANDA  SEASON  ·  KUNMING  STATION', 252, 130);

    ctx.fillStyle = 'rgba(77,58,88,0.9)';
    ctx.font = '600 25px "Songti SC", serif';
    ctx.fillText('观光层 · 壹等座', 252, 196);
    ctx.font = '500 18px "Songti SC", serif';
    ctx.fillStyle = 'rgba(77,58,88,0.72)';
    ctx.fillText('车次  KM-0426      站台  春城 3 号', 252, 238);
    ctx.fillText('日期  2026.04.26      发车  15:20', 252, 272);
    ctx.fillText('票价  一枚春天', 252, 306);

    ctx.fillStyle = 'rgba(77,58,88,0.42)';
    ctx.font = '12px "Songti SC", serif';
    ctx.fillText('仅限当日 · 撕下副券后作废 · 请保留这份慢', 252, 352);

    // 编号
    ctx.save();
    ctx.translate(w - 56, h - 40);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(120,97,150,0.55)';
    ctx.font = '500 14px "Songti SC", serif';
    ctx.fillText('NO. KM-0426', 0, 0);
    ctx.restore();
  });

  const stub = makeCanvas(260, 400, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 260, 400);
    g.addColorStop(0, '#efe6d8');
    g.addColorStop(1, '#e4d8c8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 260, 400);
    const rng = mulberry32(23);
    paperNoise(ctx, 260, 400, rng, 0.05, 900);

    // 撕口虚线
    ctx.strokeStyle = 'rgba(120,97,150,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(14, 8);
    ctx.lineTo(14, 392);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(77,58,88,0.8)';
    ctx.font = '600 20px "Songti SC", serif';
    ctx.fillText('副券', 78, 62);
    ctx.font = '500 11px "Songti SC", serif';
    ctx.fillStyle = 'rgba(77,58,88,0.55)';
    ctx.fillText('STUB · KM-0426', 66, 86);

    ctx.save();
    ctx.translate(128, 224);
    ctx.strokeStyle = 'rgba(120,97,150,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    drawBlossom(ctx, 0, 0, 26, 'rgba(139,113,180,0.85)');
    ctx.restore();

    ctx.fillStyle = 'rgba(77,58,88,0.55)';
    ctx.font = '10px "Songti SC", serif';
    ctx.fillText('凭此券领取春天一份', 58, 340);
    ctx.fillText('NO. 0426', 96, 366);
  });

  const mk = (canvas) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  return { ticket: mk(ticket), stub: mk(stub) };
}

/* ------------------------------------------------------------------ */
/* HDR 环境：手绘渐变穹顶（暖灰白 + 淡紫）                              */
/* ------------------------------------------------------------------ */
export function createEnvironmentTexture() {
  const w = 1024;
  const h = 512;
  const canvas = makeCanvas(w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f4efe9');
    g.addColorStop(0.32, '#f3ecec');
    g.addColorStop(0.58, '#e4dce8');
    g.addColorStop(0.78, '#cfc5d2');
    g.addColorStop(1, '#b6a9b2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 柔和天光
    const sun = ctx.createRadialGradient(w * 0.3, h * 0.22, 10, w * 0.3, h * 0.22, 260);
    sun.addColorStop(0, 'rgba(255,252,240,0.95)');
    sun.addColorStop(0.35, 'rgba(255,244,226,0.5)');
    sun.addColorStop(1, 'rgba(255,244,226,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h * 0.7);

    const glow = ctx.createRadialGradient(w * 0.75, h * 0.42, 20, w * 0.75, h * 0.42, 300);
    glow.addColorStop(0, 'rgba(214,199,231,0.55)');
    glow.addColorStop(1, 'rgba(214,199,231,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
