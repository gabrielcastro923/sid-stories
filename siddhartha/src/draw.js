const sky = '#f3e4cf';
const sand = '#e6d2ae';
const water = '#7e9eae';
const leaf = '#3e5644';
const leaf2 = '#5e7a55';
const trunk = '#6a4e36';
const robe = '#f4efe4';
const saffron = '#d06a32';
const ochre = '#c49255';

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function person(ctx, x, y, s, cloth, pose) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(70, 46, 24, 0.15)';
  ctx.beginPath();
  ctx.ellipse(0, 2, pose === 'sit' ? 18 : 12, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = cloth;
  ctx.beginPath();
  if (pose === 'sit') {
    ctx.ellipse(0, -7, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(9, -8);
    ctx.lineTo(-9, -8);
  } else if (pose === 'kneel') {
    ctx.moveTo(0, -32);
    ctx.lineTo(18, -1);
    ctx.lineTo(-7, -1);
  } else if (pose === 'walk') {
    ctx.moveTo(0, -34);
    ctx.lineTo(9, 0);
    ctx.lineTo(2, 0);
    ctx.lineTo(-1, -13);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-5, -14);
  } else {
    ctx.moveTo(0, -34);
    ctx.lineTo(11, 0);
    ctx.lineTo(-11, 0);
  }
  ctx.closePath();
  ctx.fill();

  const hy = pose === 'sit' ? -32 : pose === 'kneel' ? -34 : -40;
  ctx.fillStyle = '#241c18';
  ctx.beginPath();
  ctx.arc(0, hy, 7.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e4b48f';
  ctx.beginPath();
  ctx.arc(0, hy + 1.8, 5.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function tree(ctx, x, y, s, kind = 'sal') {
  ctx.fillStyle = trunk;
  ctx.fillRect(x - 4 * s, y - 36 * s, 8 * s, 36 * s);
  if (kind === 'fig') {
    ellipse(ctx, x, y - 52 * s, 48 * s, 26 * s, leaf);
    ellipse(ctx, x + 18 * s, y - 66 * s, 26 * s, 16 * s, leaf2);
    return;
  }
  poly(ctx, [x, y - 108 * s, x + 32 * s, y - 32 * s, x - 32 * s, y - 32 * s], kind === 'deep' ? '#2c4034' : leaf);
  poly(ctx, [x, y - 86 * s, x + 22 * s, y - 40 * s, x - 22 * s, y - 40 * s], leaf2);
}

function house(ctx, x, y, s) {
  rect(ctx, x, y - 48 * s, 70 * s, 48 * s, '#d2c0a0');
  poly(ctx, [x - 8 * s, y - 48 * s, x + 78 * s, y - 48 * s, x + 35 * s, y - 78 * s], '#8d7058');
  rect(ctx, x + 28 * s, y - 28 * s, 14 * s, 28 * s, '#5c4638');
}

const scenes = {
  house(ctx) {
    rect(ctx, 0, 0, 960, 420, sky);
    ellipse(ctx, 760, 78, 34, 34, '#f6d7a6');
    ellipse(ctx, 180, 250, 220, 36, '#ead6b6');
    rect(ctx, 0, 292, 960, 128, water);
    rect(ctx, 0, 292, 960, 18, '#d8c4a0');
    rect(ctx, 0, 248, 960, 52, sand);
    tree(ctx, 150, 268, 1.15, 'fig');
    house(ctx, 400, 268, 2.15);
    person(ctx, 498, 266, 2.15, robe, 'stand');
    tree(ctx, 820, 270, 0.85, 'sal');
  },

  evening(ctx) {
    rect(ctx, 0, 0, 960, 420, '#e7cbb0');
    rect(ctx, 620, 0, 340, 250, '#f0dcc4');
    ellipse(ctx, 390, 168, 250, 120, leaf);
    ellipse(ctx, 300, 150, 90, 48, '#31483c');
    rect(ctx, 372, 200, 16, 90, trunk);
    rect(ctx, 0, 268, 960, 152, '#c6a36e');
    person(ctx, 300, 300, 2.3, ochre, 'sit');
    person(ctx, 430, 304, 2.45, robe, 'sit');
    ellipse(ctx, 860, 70, 16, 16, '#f4e6cf');
  },

  leaving(ctx) {
    rect(ctx, 0, 0, 960, 420, '#f6ead8');
    ellipse(ctx, 140, 230, 120, 28, '#ead8bc');
    ellipse(ctx, 760, 226, 180, 26, '#ead8bc');
    house(ctx, 78, 214, 0.7);
    poly(ctx, [470, 214, 760, 420, 250, 420], '#dcc4a0');
    rect(ctx, 0, 214, 960, 8, '#e7d7c0');
    person(ctx, 430, 360, 2.7, robe, 'walk');
    person(ctx, 500, 372, 2.35, ochre, 'walk');
  },

  forest(ctx) {
    rect(ctx, 0, 0, 960, 420, '#d9d3c6');
    const greens = ['#24362c', '#2f4638', '#3a5244', '#31483c', '#4e6552'];
    const tops = [
      [40, 300, 150],
      [150, 250, 190],
      [250, 310, 160],
      [360, 230, 210],
      [500, 280, 170],
      [620, 240, 200],
      [740, 300, 150],
      [860, 260, 180],
    ];
    tops.forEach(([x, y, h], i) => {
      poly(ctx, [x, y, x + 90, y, x + 40, y - h], greens[i % greens.length]);
    });
    rect(ctx, 0, 300, 960, 120, '#5c4c3c');
    person(ctx, 360, 360, 2.2, ochre, 'stand');
    person(ctx, 470, 372, 2.5, '#a68455', 'sit');
    person(ctx, 590, 358, 2.1, ochre, 'stand');
  },

  buddha(ctx) {
    rect(ctx, 0, 0, 960, 420, '#e7f0ea');
    rect(ctx, 0, 268, 960, 152, '#d5d8c4');
    tree(ctx, 360, 248, 1.55, 'fig');
    person(ctx, 470, 322, 2.7, saffron, 'sit');
    person(ctx, 300, 336, 2.05, robe, 'kneel');
    person(ctx, 680, 328, 2.15, robe, 'stand');
  },

  parting(ctx) {
    rect(ctx, 0, 0, 960, 420, '#f3e6d0');
    rect(ctx, 0, 300, 960, 120, '#e4d2b2');
    tree(ctx, 180, 300, 1.2, 'fig');
    person(ctx, 210, 340, 2, robe, 'stand');
    poly(ctx, [300, 300, 470, 390, 250, 390], '#d8c4a4');
    person(ctx, 620, 360, 2.5, robe, 'walk');
  },

  garden(ctx) {
    rect(ctx, 0, 0, 960, 180, '#f6ead8');
    rect(ctx, 0, 150, 960, 70, '#e7d7c2');
    rect(ctx, 70, 168, 820, 18, '#cbb892');
    rect(ctx, 0, 210, 960, 210, '#d9c4a4');
    ellipse(ctx, 250, 168, 70, 46, '#e7b8b4');
    ellipse(ctx, 300, 150, 36, 24, '#f0d0c4');
    rect(ctx, 246, 168, 8, 50, trunk);
    rect(ctx, 620, 230, 90, 14, '#c4a882');
    ellipse(ctx, 500, 292, 16, 7, '#8d7058');
    person(ctx, 430, 300, 2.35, '#b56a6e', 'sit');
    person(ctx, 590, 304, 2.35, robe, 'sit');
  },

  merchant(ctx) {
    rect(ctx, 0, 0, 960, 420, '#f0ddc4');
    rect(ctx, 80, 150, 110, 130, '#c4a574');
    rect(ctx, 210, 110, 150, 170, '#b08968');
    poly(ctx, [200, 110, 370, 110, 285, 62], '#8d5a3c');
    rect(ctx, 400, 170, 90, 110, '#d2b48c');
    rect(ctx, 0, 280, 960, 140, '#e2cba6');
    for (let i = 0; i < 5; i += 1) {
      ellipse(ctx, 560 + i * 42, 300, 16, 20, i % 2 ? '#a86848' : '#c49255');
    }
    rect(ctx, 548, 286, 190, 8, '#8d7058');
    person(ctx, 500, 340, 2.6, '#8c4038', 'stand');
  },

  empty(ctx) {
    rect(ctx, 0, 0, 960, 420, '#d5e0e2');
    rect(ctx, 40, 200, 36, 48, '#b7aea4');
    rect(ctx, 84, 176, 50, 72, '#a79e94');
    rect(ctx, 142, 188, 28, 60, '#c4bbb2');
    rect(ctx, 0, 248, 960, 172, '#e4d7c4');
    tree(ctx, 620, 268, 1.45, 'fig');
    person(ctx, 560, 330, 2.4, robe, 'sit');
  },
};

export function paintArt(canvas, id) {
  const cssW = canvas.clientWidth;
  if (cssW < 2) return false;
  const cssH = Math.round((cssW * 420) / 960);
  canvas.style.height = `${cssH}px`;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bufW = Math.max(2, Math.round(cssW * dpr));
  const bufH = Math.max(2, Math.round(cssH * dpr));
  if (canvas.width !== bufW || canvas.height !== bufH) {
    canvas.width = bufW;
    canvas.height = bufH;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(bufW / 960, 0, 0, bufH / 420, 0, 0);
  ctx.clearRect(0, 0, 960, 420);
  (scenes[id] || scenes.house)(ctx);
  return true;
}
