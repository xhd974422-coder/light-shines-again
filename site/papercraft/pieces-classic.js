// DSH 物理学史典藏馆 · 七卷长片 · 第 1–3 卷古典物理纸艺构件库与全局配色
import * as P2 from 'papercraft/lib/paperkit-2d.js';

export const PAL = {
  // 羊皮纸星图底版（明亮克制，凸显各卷建筑与装置）
  ground: '#ddd2ba',
  washA: '#d2c4a6',
  washB: '#e6dcc6',
  washCool: '#c6c4b4',
  path: '#f1e7d2',
  plaza: '#e4d8be',
  orchard: '#b5bc94',
  industrialGround: '#cfc3ae',
  cosmicFloor: '#c5c7ce',

  // 古典至现代建筑与科学仪器主色族
  celestial: '#2c4268',      // 星图群青蓝
  celestialDeep: '#1d2d4a',
  brass: '#cf9d44',          // 黄铜金
  brassLight: '#edd18a',
  terracotta: '#ba5a3c',     // 托斯卡纳暖陶红
  terracottaDeep: '#8c3d26',
  brick: '#a64d36',          // 工业红砖
  slate: '#4f5d6b',          // 石板灰蓝（厂房屋顶、精密仪器）
  marble: '#e7dcc8',         // 暖大理石
  stone: '#bfb198',          // 暖灰石材
  verdigris: '#4b847a',      // 古铜绿
  verdigrisLight: '#7ab0a4',

  // 植物与木料（哑光纸感）
  cypress: '#4d6a46',
  olive: '#768c57',
  appleLeaf: '#5f7e48',
  meadow: '#8c9c64',
  wood: '#8b5736',
  woodDark: '#5b361f',

  // 线稿、窗光与现代物理光色（纸本体仍哑光，仅 P.glow 处发光）
  ink: '#2d1e15',
  cream: '#f7eedc',
  windowGlow: '#ffc966',
  prismCyan: '#7ec0c8',
  prismRed: '#cc543e',
  prismGold: '#e3ac42',
  prismGreen: '#599474',
  prismBlue: '#3b649c',
  quantumTeal: '#4c9aa8',
  quantumViolet: '#6b5b95',
  higgsGold: '#f2c864',
};

const D = P2.draw2;

export function drawArchedWindow(P, cx, cy, w, h, { lit = true, frame = PAL.woodDark, pane = PAL.windowGlow } = {}) {
  const r = w * 0.5;
  P.layer((g) => {
    g.fillStyle = frame;
    g.beginPath();
    g.moveTo(cx - r, cy); g.lineTo(cx - r, cy + h - r);
    g.arc(cx, cy + h - r, r, Math.PI, 0, true);
    g.lineTo(cx + r, cy); g.closePath(); g.fill();
  }, frame, { depth: 0.5, lip: 0.6, shadow: 0.65 });

  const iw = w * 0.72, ih = h * 0.78, ir = iw * 0.5;
  const paneCol = lit ? pane : '#766a5c';
  P.layer((g) => {
    g.fillStyle = paneCol;
    g.beginPath();
    g.moveTo(cx - ir, cy + h * 0.1); g.lineTo(cx - ir, cy + h - r);
    g.arc(cx, cy + h - r, ir, Math.PI, 0, true);
    g.lineTo(cx + ir, cy + h * 0.1); g.closePath(); g.fill();
    if (lit) {
      g.fillStyle = '#fff3ca';
      g.fillRect(cx - ir * 0.58, cy + h * 0.25, iw * 0.58, ih * 0.44);
    }
  }, paneCol, { depth: 0.25, lip: 0.3, shadow: 0.25 });

  P.draw((g) => {
    g.fillStyle = frame;
    g.fillRect(cx - w * 0.055, cy + h * 0.08, w * 0.11, h * 0.85);
    g.fillRect(cx - ir, cy + h * 0.45, iw, w * 0.09);
    g.fillStyle = PAL.cream;
    g.fillRect(cx - r * 1.15, cy - h * 0.05, w * 1.15, h * 0.08);
  });

  if (lit) {
    P.glow((gc) => {
      gc.beginPath();
      gc.moveTo(cx - ir, cy + h * 0.1); gc.lineTo(cx - ir, cy + h - r);
      gc.arc(cx, cy + h - r, ir, Math.PI, 0, true);
      gc.lineTo(cx + ir, cy + h * 0.1); gc.closePath(); gc.fill();
    });
  }
}

// ===========================================================================
// 第一卷《天地归一》：观星堡、墙象限仪、浑仪、比萨斜塔、斜面、苹果树、三棱镜
// ===========================================================================
export function paintObservatoryWall(variant = 0) {
  return (P) => {
    const { box } = P;
    const baseCol = variant % 2 === 0 ? PAL.marble : P2.shade(PAL.marble, -0.06);
    P.gradient(P2.shade(baseCol, 0.09), P2.shade(baseCol, -0.1), 0.35);
    P.felt(0.5);
    P.marks('brick', { color: P2.shade(PAL.stone, -0.32), alpha: 0.45, size: 0.11 });
    P.layer((g) => {
      g.fillStyle = P2.shade(PAL.stone, -0.14);
      g.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.16);
      g.fillStyle = PAL.celestial;
      g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.15, box.w + 0.2, box.h * 0.12);
    }, PAL.celestial, { depth: 0.65, lip: 0.85, rim: 0.35 });
    P.layer((g) => {
      g.fillStyle = PAL.brass;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.arc(box.x0 + box.w * (0.16 + i * 0.226), box.y1 - box.h * 0.09, box.w * 0.045, 0, Math.PI * 2); g.fill();
      }
      g.fillRect(box.x0 - 0.05, box.y1 - box.h * 0.17, box.w + 0.1, box.h * 0.03);
    }, PAL.brass, { depth: 0.45, lip: 0.8 });

    const cx = (box.x0 + box.x1) * 0.5;
    if (variant === 0) {
      const dw = box.w * 0.46, dh = box.h * 0.44;
      P.layer((g) => {
        g.fillStyle = PAL.woodDark;
        g.beginPath(); g.moveTo(cx - dw / 2, box.y0); g.lineTo(cx - dw / 2, box.y0 + dh * 0.65);
        g.arc(cx, box.y0 + dh * 0.65, dw / 2, Math.PI, 0, true);
        g.lineTo(cx + dw / 2, box.y0); g.closePath(); g.fill();
      }, PAL.woodDark, { depth: 0.65, lip: 0.75 });
      drawArchedWindow(P, cx, box.y0 + box.h * 0.61, box.w * 0.28, box.h * 0.18, { lit: true });
    } else {
      drawArchedWindow(P, cx, box.y0 + box.h * 0.34, box.w * 0.36, box.h * 0.34, { lit: variant % 3 !== 2 });
    }
    P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 8 });
  };
}

export function paintObservatoryRoof(P) {
  const { box } = P;
  P.gradient(P2.shade(PAL.stone, 0.08), P2.shade(PAL.stone, -0.14), 0.3);
  P.felt(0.5);
  const cx = (box.x0 + box.x1) * 0.5, cy = (box.y0 + box.y1) * 0.5, rad = Math.min(box.w, box.h) * 0.42;
  P.layer((g) => { g.fillStyle = PAL.celestial; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill(); }, PAL.celestial, { depth: 0.55 });
  P.layer((g) => {
    g.strokeStyle = PAL.brass; g.lineWidth = rad * 0.1;
    g.beginPath(); g.arc(cx, cy, rad * 0.72, 0, Math.PI * 2); g.stroke();
  }, PAL.brass, { depth: 0.4 });
}

export function paintCopperDome(P) {
  const { box } = P;
  P.gradient(PAL.verdigrisLight, P2.shade(PAL.verdigris, -0.22), 0.4);
  P.felt(0.55);
  P.layer((g) => {
    g.fillStyle = P2.shade(PAL.verdigris, -0.24);
    for (let i = 1; i <= 4; i++) g.fillRect(box.x0 + (box.w * i) / 5 - box.w * 0.024, box.y0, box.w * 0.048, box.h);
    g.fillStyle = PAL.brass;
    g.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.14);
  }, PAL.brass, { depth: 0.55, lip: 0.85, rim: 0.35 });
  P.innerShade(PAL.celestialDeep, { alpha: 0.3, blurPx: 8 });
}

export function makeMuralQuadrant() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -1.5, 0, 3.0, 0.5, 0.08);
    D.rect(g, -1.35, 0.4, 0.4, 3.05, 0.08);
    g.beginPath(); g.moveTo(-1.15, 3.3); g.arc(-1.15, 3.3, 2.5, -Math.PI / 2, 0, false); g.closePath(); g.fill();
    D.ell(g, -1.15, 3.3, 0.42, 0.42);
  }, { w: 3.3, h: 3.9, name: 'quadrant' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(PAL.celestial, 0.12), PAL.celestialDeep, 0.35);
    P.felt(0.45);
    P.layer((g) => { g.fillStyle = PAL.marble; g.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.15); }, PAL.marble, { depth: 0.65 });
    const ox = box.x0 + box.w * 0.17, oy = box.y0 + box.h * 0.85, R = box.w * 0.74;
    P.layer((g) => {
      g.strokeStyle = PAL.brass; g.lineWidth = box.w * 0.13;
      g.beginPath(); g.arc(ox, oy, R * 0.92, -Math.PI * 0.52, 0.04); g.stroke();
      g.strokeStyle = PAL.brassLight; g.lineWidth = box.w * 0.09;
      g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(-0.62) * R * 1.02, oy + Math.sin(-0.62) * R * 1.02); g.stroke();
      g.fillStyle = PAL.terracotta; g.beginPath(); g.arc(ox, oy, box.w * 0.11, 0, Math.PI * 2); g.fill();
    }, PAL.brass, { depth: 0.7, lip: 0.95 });
    P.innerShade(PAL.ink, { alpha: 0.32, blurPx: 6 });
  };
  return [pts, paint];
}

export function makeArmillarySphere(scale = 1) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.6 * scale, 0, 1.2 * scale, 0.42 * scale, 0.08 * scale);
    D.rect(g, -0.22 * scale, 0.35 * scale, 0.44 * scale, 0.8 * scale, 0.06 * scale);
    D.ell(g, 0, 2.15 * scale, 1.12 * scale, 1.12 * scale);
  }, { w: 2.4 * scale, h: 3.4 * scale, name: 'armillary' });
  const paint = (P) => {
    const { box } = P;
    const cx = (box.x0 + box.x1) * 0.5, cy = box.y0 + box.h * 0.62, R = box.w * 0.46;
    P.gradient(PAL.celestial, PAL.celestialDeep, 0.3);
    P.felt(0.45);
    P.layer((g) => { g.fillStyle = PAL.marble; g.fillRect(box.x0, box.y0, box.w, box.h * 0.28); }, PAL.marble, { depth: 0.55 });
    P.layer((g) => {
      g.strokeStyle = PAL.brass; g.lineWidth = R * 0.22;
      g.beginPath(); g.arc(cx, cy, R * 0.84, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = PAL.brassLight; g.lineWidth = R * 0.14;
      g.beginPath(); g.ellipse(cx, cy, R * 0.8, R * 0.32, 0.42, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(cx, cy, R * 0.34, R * 0.8, -0.35, 0, Math.PI * 2); g.stroke();
      g.fillStyle = PAL.windowGlow; g.beginPath(); g.arc(cx, cy, R * 0.22, 0, Math.PI * 2); g.fill();
    }, PAL.brass, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => { gc.beginPath(); gc.arc(cx, cy, R * 0.2, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}

export function paintPisaWall(idx = 0) {
  return (P) => {
    const { box } = P;
    const base = idx % 2 === 0 ? PAL.marble : P2.shade(PAL.marble, -0.05);
    P.gradient(P2.shade(base, 0.1), P2.shade(base, -0.12), 0.3);
    P.felt(0.5);
    const fh = box.h / 4;
    for (let f = 0; f < 4; f++) {
      const fy = box.y0 + f * fh;
      P.layer((g) => {
        g.fillStyle = P2.shade(PAL.cream, -0.06);
        g.fillRect(box.x0 - 0.1, fy + fh * 0.78, box.w + 0.2, fh * 0.18);
        g.fillStyle = P2.shade(PAL.stone, -0.45);
        const aw = box.w * 0.34, ah = fh * 0.56;
        for (const ox of [box.x0 + box.w * 0.28, box.x0 + box.w * 0.72]) {
          g.beginPath(); g.moveTo(ox - aw / 2, fy + fh * 0.12); g.lineTo(ox - aw / 2, fy + fh * 0.12 + ah * 0.6);
          g.arc(ox, fy + fh * 0.12 + ah * 0.6, aw / 2, Math.PI, 0, true);
          g.lineTo(ox + aw / 2, fy + fh * 0.12); g.closePath(); g.fill();
        }
      }, PAL.stone, { depth: 0.45, lip: 0.7 });
    }
    P.layer((g) => { g.fillStyle = PAL.terracotta; g.fillRect(box.x0 - 0.05, box.y0, box.w + 0.1, box.h * 0.06); }, PAL.terracotta, { depth: 0.35 });
    P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 8 });
  };
}

export function makeInclinedPlane() {
  const pts = P2.fromDrawing((g) => {
    D.poly(g, [[-2.9, 0], [2.9, 0], [2.9, 0.68], [-2.35, 2.42], [-2.9, 2.42]]);
    D.rect(g, -2.9, 0, 0.85, 2.6, 0.08);
    D.rect(g, 2.05, 0, 0.85, 0.9, 0.08);
  }, { w: 6.0, h: 2.75, name: 'inclined-plane' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(PAL.wood, 0.14), P2.shade(PAL.wood, -0.18), 0.3);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = P2.shade(PAL.woodDark, -0.15);
      for (const [ax, ah, aw] of [[-1.2, 1.08, 0.6], [0.22, 0.8, 0.5], [1.45, 0.48, 0.38]]) {
        g.beginPath(); g.moveTo(ax - aw, box.y0); g.lineTo(ax - aw, box.y0 + ah * 0.55);
        g.arc(ax, box.y0 + ah * 0.55, aw, Math.PI, 0, true); g.lineTo(ax + aw, box.y0); g.closePath(); g.fill();
      }
    }, PAL.woodDark, { depth: 0.5 });
    P.layer((g) => {
      g.strokeStyle = PAL.brassLight; g.lineWidth = 0.26;
      g.beginPath(); g.moveTo(-2.5, 2.34); g.lineTo(2.7, 0.62); g.stroke();
    }, PAL.brass, { depth: 0.55, lip: 0.85 });
    P.innerShade(PAL.ink, { alpha: 0.32, blurPx: 7 });
  };
  return [pts, paint];
}

export function makeAppleTree(rnd, scale = 1) {
  const h = 7.8 * scale, w = 6.4 * scale;
  const raw = P2.shape.radial(rnd, {
    cx: 0, cy: h * 0.62, rx: w * 0.48, ry: h * 0.38, lobes: 9, depth: 0.14,
    stalk: { w: w * 0.28, h: h * 0.36, flare: 1.35 },
  });
  const pts = P2.roughen(raw, rnd, { amp: 0.05 * scale, step: 0.16 * scale }).map(([x, y]) => [x, y < 0.08 * scale ? 0 : y]);
  const paint = (P) => {
    const { box, r } = P;
    const cx = (box.x0 + box.x1) * 0.5;
    P.gradient(P2.shade(PAL.appleLeaf, 0.16), P2.shade(PAL.appleLeaf, -0.18), 0.4);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = PAL.wood;
      g.beginPath(); g.moveTo(cx - box.w * 0.16, box.y0); g.lineTo(cx - box.w * 0.1, box.y0 + box.h * 0.36);
      g.lineTo(cx + box.w * 0.1, box.y0 + box.h * 0.36); g.lineTo(cx + box.w * 0.16, box.y0); g.closePath(); g.fill();
      P2.fillLimb(g, cx, box.y0 + box.h * 0.3, cx - box.w * 0.15, box.y0 + box.h * 0.48, cx - box.w * 0.27, box.y0 + box.h * 0.65, box.w * 0.075, box.w * 0.025);
      P2.fillLimb(g, cx, box.y0 + box.h * 0.32, cx + box.w * 0.16, box.y0 + box.h * 0.5, cx + box.w * 0.28, box.y0 + box.h * 0.64, box.w * 0.075, box.w * 0.024);
    }, PAL.wood, { depth: 0.65 });
    P.layer((g) => {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + r() * 0.25, rad = (0.14 + 0.32 * Math.sqrt(r())) * box.w;
        g.fillStyle = i % 3 === 0 ? P2.shade(PAL.olive, 0.22) : (i % 3 === 1 ? PAL.meadow : P2.shade(PAL.cypress, 0.1));
        P2.fillLeaf(g, cx + Math.cos(a) * rad * 1.06, box.y0 + box.h * 0.62 + Math.sin(a) * rad * 0.8, box.w * 0.14, a, 0.42);
      }
    }, PAL.olive, { depth: 0.5, lip: 0.8 });
    P.layer((g) => {
      for (const [ux, uy] of [[-0.24, 0.58], [-0.07, 0.78], [0.16, 0.74], [0.27, 0.55], [-0.15, 0.46], [0.06, 0.54], [0.22, 0.42], [-0.28, 0.69]]) {
        const ax = cx + ux * box.w, ay = box.y0 + uy * box.h, ar = box.w * 0.058;
        g.fillStyle = PAL.prismRed; g.beginPath(); g.arc(ax, ay, ar, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#f8b996'; g.beginPath(); g.arc(ax - ar * 0.28, ay + ar * 0.25, ar * 0.32, 0, Math.PI * 2); g.fill();
      }
    }, PAL.prismRed, { depth: 0.6, lip: 0.95 });
    P.innerShade(PAL.ink, { alpha: 0.3, blurPx: 8 });
  };
  return [pts, paint];
}

export function makePrismDesk() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.4, 0, 4.8, 1.0, 0.08);
    D.poly(g, [[-0.1, 1.5], [2.35, 2.45], [2.52, 0.92], [-0.1, 1.08]]);
    D.poly(g, [[-1.0, 0.95], [0.22, 0.95], [-0.38, 2.22]]);
    D.poly(g, [[-2.35, 1.82], [-0.62, 1.48], [-0.62, 1.22], [-2.35, 1.48]]);
  }, { w: 5.2, h: 2.7, name: 'prism-desk' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(PAL.wood, 0.1), PAL.woodDark, 0.3);
    P.felt(0.45);
    const bands = [[PAL.prismRed, 2.4, 2.08], [PAL.prismGold, 2.09, 1.78], [PAL.prismGreen, 1.79, 1.48], [PAL.prismCyan, 1.49, 1.22], [PAL.prismBlue, 1.23, 0.95]];
    for (const [col, yt, yb] of bands) {
      P.layer((g) => {
        g.fillStyle = col;
        g.beginPath(); g.moveTo(-0.14, 1.12 + (yt - 0.95) * 0.28); g.lineTo(2.44, yt); g.lineTo(2.5, yb); g.lineTo(-0.14, 1.02 + (yb - 0.95) * 0.28); g.closePath(); g.fill();
      }, col, { depth: 0.45, lip: 0.8 });
    }
    P.layer((g) => {
      g.fillStyle = PAL.cream;
      g.beginPath(); g.moveTo(-2.35, 1.8); g.lineTo(-0.6, 1.46); g.lineTo(-0.6, 1.24); g.lineTo(-2.35, 1.5); g.closePath(); g.fill();
    }, PAL.cream, { depth: 0.4 });
    P.layer((g) => {
      g.fillStyle = '#d7ecee'; g.beginPath(); g.moveTo(-0.98, 0.98); g.lineTo(0.2, 0.98); g.lineTo(-0.38, 2.18); g.closePath(); g.fill();
      g.fillStyle = PAL.prismCyan; g.beginPath(); g.moveTo(-0.38, 2.18); g.lineTo(0.2, 0.98); g.lineTo(-0.2, 0.98); g.closePath(); g.fill();
    }, PAL.prismCyan, { depth: 0.7, lip: 0.95 });
    P.glow((gc) => { gc.beginPath(); gc.moveTo(-0.88, 1.06); gc.lineTo(0.08, 1.06); gc.lineTo(-0.38, 2.02); gc.closePath(); gc.fill(); });
  };
  return [pts, paint];
}

// ===========================================================================
// 第二卷《火与秩序》：工业红砖厂房 + 瓦特蒸汽机与旋转飞轮 + 焦耳装置 + 玻尔兹曼熵碑
// ===========================================================================
export function paintFactoryFront(P) {
  const { box } = P;
  P.gradient(P2.shade(PAL.brick, 0.12), P2.shade(PAL.brick, -0.18), 0.35);
  P.felt(0.55);
  P.marks('brick', { color: P2.shade(PAL.brick, -0.45), alpha: 0.55, size: 0.095 });
  // 底部灰石基座与工业黑铁横梁
  P.layer((g) => {
    g.fillStyle = PAL.slate;
    g.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.16);
    g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.14, box.w + 0.2, box.h * 0.1);
  }, PAL.slate, { depth: 0.6, lip: 0.75 });
  // 三扇温暖工业拱窗（燃煤锅炉暖橙光）
  for (const fx of [0.2, 0.5, 0.8]) {
    drawArchedWindow(P, box.x0 + box.w * fx, box.y0 + box.h * 0.26, box.w * 0.2, box.h * 0.44, { lit: true, frame: PAL.slate, pane: '#ffba52' });
  }
  P.innerShade(PAL.ink, { alpha: 0.32, blurPx: 8 });
}

export function paintFactoryGable(P) {
  const { box } = P;
  P.gradient(P2.shade(PAL.brick, 0.08), P2.shade(PAL.brick, -0.2), 0.35);
  P.felt(0.55);
  P.marks('brick', { color: P2.shade(PAL.brick, -0.45), alpha: 0.5, size: 0.1 });
  const cx = (box.x0 + box.x1) * 0.5;
  drawArchedWindow(P, cx, box.y0 + box.h * 0.24, box.w * 0.28, box.h * 0.3, { lit: true, frame: PAL.slate, pane: '#ffba52' });
  // 山墙圆形黄铜气压表徽章
  P.layer((g) => {
    g.fillStyle = PAL.brass; g.beginPath(); g.arc(cx, box.y0 + box.h * 0.7, box.w * 0.14, 0, Math.PI * 2); g.fill();
    g.fillStyle = PAL.cream; g.beginPath(); g.arc(cx, box.y0 + box.h * 0.7, box.w * 0.09, 0, Math.PI * 2); g.fill();
  }, PAL.brass, { depth: 0.5, lip: 0.85 });
  P.innerShade(PAL.ink, { alpha: 0.32, blurPx: 8 });
}

export function paintSlateRoof(P) {
  const { box } = P;
  P.gradient(P2.shade(PAL.slate, 0.14), P2.shade(PAL.slate, -0.22), 0.35);
  P.felt(0.55);
  P2.scallopTiles(P, box, { color: PAL.slate, rows: 6 });
  P.layer((g) => {
    g.fillStyle = PAL.brass;
    g.fillRect(box.x0, box.y1 - box.h * 0.09, box.w, box.h * 0.09);
  }, PAL.brass, { depth: 0.4 });
  P.innerShade(PAL.ink, { alpha: 0.3, blurPx: 8 });
}

// 瓦特蒸汽机锅炉主体（横置铜铁蒸汽缸 + 平衡摇臂 + 压力表）
export function makeSteamBoiler() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.5, 0, 5.0, 1.05, 0.1);
    D.rect(g, -2.2, 0.9, 2.8, 1.75, 0.35); // 锅炉圆筒
    D.rect(g, 0.45, 0.9, 1.75, 2.35, 0.12); // 立式气缸
    D.rect(g, -1.6, 2.4, 0.72, 1.35, 0.1); // 排汽短管
    D.rect(g, -1.9, 3.05, 3.9, 0.48, 0.1); // 顶部瓦特大摇臂
  }, { w: 5.4, h: 3.85, name: 'steam-boiler' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(PAL.slate, 0.1), P2.shade(PAL.slate, -0.24), 0.35);
    P.felt(0.5);
    // 红砖底座
    P.layer((g) => {
      g.fillStyle = PAL.brick;
      g.fillRect(box.x0, box.y0, box.w, box.h * 0.28);
    }, PAL.brick, { depth: 0.6, lip: 0.8 });
    // 黄铜锅炉箍带、炉火口与大摇臂
    P.layer((g) => {
      g.fillStyle = PAL.brass;
      g.fillRect(-2.1, 1.15, 0.32, 1.35);
      g.fillRect(-0.85, 1.15, 0.32, 1.35);
      g.fillRect(-1.85, 3.08, 3.8, 0.42);
      g.fillStyle = PAL.terracotta;
      g.fillRect(0.62, 1.15, 1.4, 1.8);
      // 锅炉暖红炉火口
      g.fillStyle = '#ff9838';
      g.beginPath(); g.arc(-1.45, 1.65, 0.42, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffe58f';
      g.beginPath(); g.arc(-1.45, 1.65, 0.22, 0, Math.PI * 2); g.fill();
    }, PAL.brass, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => { gc.beginPath(); gc.arc(-1.45, 1.65, 0.36, 0, Math.PI * 2); gc.fill(); });
    P.innerShade(PAL.ink, { alpha: 0.35, blurPx: 7 });
  };
  return [pts, paint];
}

// 瓦特巨型旋转黄铜飞轮（圆盘居中于原点，供 onStep 连续旋转！）
export function makeBrassFlywheel(radius = 2.05) {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = radius * (1 + (i % 2 === 0 ? 0.045 : -0.02));
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const paint = (P) => {
    P.gradient(PAL.celestialDeep, PAL.ink, 0.3);
    // 外圈粗黄铜轮缘 + 6 根厚轮辐 + 中心轴帽
    P.layer((g) => {
      g.strokeStyle = PAL.brass; g.lineWidth = radius * 0.26;
      g.beginPath(); g.arc(0, 0, radius * 0.82, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = PAL.brassLight; g.lineWidth = radius * 0.14;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * radius * 0.78, Math.sin(a) * radius * 0.78); g.stroke();
      }
      g.fillStyle = PAL.terracotta;
      g.beginPath(); g.arc(0, 0, radius * 0.26, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.brassLight;
      g.beginPath(); g.arc(0, 0, radius * 0.12, 0, Math.PI * 2); g.fill();
    }, PAL.brass, { depth: 0.7, lip: 1.0 });
    P.marks('rivet', { color: PAL.cream, alpha: 0.7, size: 0.06 });
  };
  return [pts, paint];
}

// 焦耳热功当量搅拌装置（木门架 + 中央铜桶 + 两侧重锤）
export function makeJouleApparatus() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.0, 0, 4.0, 0.45, 0.08);
    D.rect(g, -1.8, 0.35, 0.48, 2.75, 0.08);
    D.rect(g, 1.32, 0.35, 0.48, 2.75, 0.08);
    D.rect(g, -1.95, 2.75, 3.9, 0.45, 0.08);
    D.rect(g, -0.82, 0.35, 1.64, 1.6, 0.14); // 铜量热桶
    D.rect(g, -0.22, 1.8, 0.44, 1.1, 0.06);  // 搅拌主轴
  }, { w: 4.2, h: 3.3, name: 'joule' });
  const paint = (P) => {
    P.gradient(PAL.wood, PAL.woodDark, 0.3);
    P.felt(0.45);
    P.layer((g) => {
      g.fillStyle = PAL.brass;
      g.fillRect(-0.78, 0.42, 1.56, 1.48);
      g.fillStyle = PAL.terracotta;
      g.fillRect(-0.78, 0.85, 1.56, 0.36);
      // 两侧重锤
      g.fillStyle = PAL.slate;
      g.fillRect(-1.72, 1.05, 0.42, 0.72);
      g.fillRect(1.3, 1.35, 0.42, 0.72);
      // 顶部滑轮
      g.fillStyle = PAL.brassLight;
      g.beginPath(); g.arc(-1.5, 2.95, 0.25, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(1.5, 2.95, 0.25, 0, Math.PI * 2); g.fill();
    }, PAL.brass, { depth: 0.6, lip: 0.9 });
    P.innerShade(PAL.ink, { alpha: 0.3, blurPx: 6 });
  };
  return [pts, paint];
}

// 玻尔兹曼熵增纪念碑（S = k log W 与时间之箭沙漏）
export function makeEntropyMonument() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -1.55, 0, 3.1, 0.55, 0.08);
    D.rect(g, -1.2, 0.45, 2.4, 2.65, 0.14);
    D.ell(g, 0, 3.05, 1.15, 0.75);
  }, { w: 3.3, h: 3.9, name: 'boltzmann' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(PAL.marble, P2.shade(PAL.stone, -0.16), 0.3);
    P.felt(0.55);
    // 顶部深群青铭牌与黄铜沙漏
    P.layer((g) => {
      g.fillStyle = PAL.celestial;
      g.fillRect(-0.92, 1.82, 1.84, 0.95);
      // 沙漏双三角
      g.fillStyle = PAL.brass;
      g.beginPath(); g.moveTo(-0.45, 1.55); g.lineTo(0.45, 1.55); g.lineTo(0, 1.12); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-0.45, 0.68); g.lineTo(0.45, 0.68); g.lineTo(0, 1.12); g.closePath(); g.fill();
    }, PAL.brass, { depth: 0.6, lip: 0.85 });
    P.parts((g, ink) => {
      g.fillStyle = ink(PAL.brassLight, 'print');
      g.font = 'bold 0.42px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('S=k·lnW', 0, 2.18);
    });
    P.innerShade(PAL.ink, { alpha: 0.3, blurPx: 7 });
  };
  return [pts, paint];
}

// ===========================================================================
// 第三卷《无形之网》：皇家研究院 + 法拉第电磁铁环与磁感线 + 麦克斯韦电磁波 + 雷电风筝塔
// ===========================================================================
export function paintRoyalInstFront(P) {
  const { box } = P;
  P.gradient(P2.shade(PAL.marble, 0.08), P2.shade(PAL.stone, -0.08), 0.3);
  P.felt(0.5);
  P.marks('brick', { color: P2.shade(PAL.stone, -0.28), alpha: 0.4, size: 0.1 });
  // 维多利亚式 4 根古典石柱与深群青檐口
  P.layer((g) => {
    g.fillStyle = PAL.celestial;
    g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.16, box.w + 0.2, box.h * 0.14);
    g.fillStyle = PAL.cream;
    for (const fx of [0.1, 0.36, 0.64, 0.9]) {
      g.fillRect(box.x0 + box.w * fx - box.w * 0.045, box.y0, box.w * 0.09, box.h * 0.86);
    }
  }, PAL.cream, { depth: 0.65, lip: 0.9 });
  for (const fx of [0.23, 0.5, 0.77]) {
    drawArchedWindow(P, box.x0 + box.w * fx, box.y0 + box.h * 0.24, box.w * 0.16, box.h * 0.48, { lit: true, frame: PAL.celestial, pane: '#ffd478' });
  }
  P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 8 });
}

export function paintRoyalInstGable(P) {
  const { box } = P;
  P.gradient(PAL.marble, P2.shade(PAL.stone, -0.12), 0.35);
  P.felt(0.5);
  const cx = (box.x0 + box.x1) * 0.5;
  drawArchedWindow(P, cx, box.y0 + box.h * 0.22, box.w * 0.28, box.h * 0.34, { lit: true, frame: PAL.celestial });
  P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 8 });
}

export function paintCopperRoof(P) {
  const { box } = P;
  P.gradient(PAL.verdigrisLight, P2.shade(PAL.verdigris, -0.22), 0.35);
  P.felt(0.5);
  P2.scallopTiles(P, box, { color: PAL.verdigris, rows: 6 });
  P.innerShade(PAL.celestialDeep, { alpha: 0.28, blurPx: 8 });
}

// 法拉第电磁感应巨型铁环 + 对称纸艺磁感线环
export function makeFaradayCoil() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.3, 0, 4.6, 0.62, 0.1);
    D.ell(g, 0, 2.45, 2.25, 1.95);
  }, { w: 4.9, h: 4.55, name: 'faraday-coil' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(PAL.celestialDeep, '#152038', 0.35);
    P.felt(0.45);
    // 木底座
    P.layer((g) => { g.fillStyle = PAL.wood; g.fillRect(box.x0, box.y0, box.w, 0.68); }, PAL.wood, { depth: 0.6 });
    // 外圈发光磁感线纸弧（青蓝 + 暖金）
    P.layer((g) => {
      g.strokeStyle = PAL.prismCyan; g.lineWidth = 0.2;
      g.beginPath(); g.ellipse(0, 2.45, 1.98, 1.68, 0, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = PAL.brass; g.lineWidth = 0.44;
      g.beginPath(); g.arc(0, 2.45, 1.22, 0, Math.PI * 2); g.stroke();
      // 左右两组缠绕铜线圈块
      g.fillStyle = PAL.terracotta;
      g.fillRect(-1.55, 1.85, 0.65, 1.2);
      g.fillStyle = PAL.brassLight;
      g.fillRect(0.9, 1.85, 0.65, 1.2);
    }, PAL.brass, { depth: 0.75, lip: 1.0 });
    P.glow((gc) => {
      gc.lineWidth = 0.16;
      gc.beginPath(); gc.ellipse(0, 2.45, 1.98, 1.68, 0, 0, Math.PI * 2); gc.stroke();
      gc.beginPath(); gc.arc(0, 2.45, 0.42, 0, Math.PI * 2); gc.fill();
    });
  };
  return [pts, paint];
}

// 麦克斯韦正交电磁波立体纸浪（交叉双面：红电场波 + 蓝磁场波）
export function makeMaxwellWave(isMagnetic = false) {
  const w = 5.6, h = 3.2;
  const pts = [[-w / 2, 0], [w / 2, 0]];
  for (let i = 24; i >= 0; i--) {
    const u = i / 24, x = -w / 2 + u * w;
    const wave = Math.abs(Math.sin(u * Math.PI * 2));
    pts.push([x, 0.75 + wave * 2.25]);
  }
  const lead = isMagnetic ? PAL.prismBlue : PAL.prismRed;
  const sub = isMagnetic ? PAL.prismCyan : PAL.prismGold;
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(lead, 0.15), P2.shade(lead, -0.2), 0.35);
    P.felt(0.45);
    P.layer((g) => {
      g.fillStyle = PAL.woodDark;
      g.fillRect(box.x0, box.y0, box.w, 0.55);
      // 波峰内的电场/磁场矢量箭头条
      g.fillStyle = sub;
      for (let i = 1; i < 8; i++) {
        const x = box.x0 + (box.w * i) / 8;
        const hh = 0.4 + Math.abs(Math.sin((i / 8) * Math.PI * 2)) * 1.9;
        g.fillRect(x - 0.12, 0.62, 0.24, hh);
      }
    }, sub, { depth: 0.6, lip: 0.9 });
    P.glow((gc) => {
      gc.lineWidth = 0.22;
      gc.beginPath();
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, x = -w / 2 + u * w, y = 0.75 + Math.abs(Math.sin(u * Math.PI * 2)) * 2.1;
        if (i === 0) gc.moveTo(x, y); else gc.lineTo(x, y);
      }
      gc.stroke();
    });
  };
  return [pts, paint];
}

// 富兰克林雷电风筝小塔
export function makeLightningKite() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -1.1, 0, 2.2, 1.5, 0.1);
    D.rect(g, -0.26, 1.3, 0.52, 2.1, 0.06);
    D.poly(g, [[0, 4.9], [1.15, 3.85], [0, 2.85], [-1.15, 3.85]]); // 菱形纸风筝
  }, { w: 2.6, h: 5.1, name: 'kite-tower' });
  const paint = (P) => {
    P.gradient(PAL.marble, P2.shade(PAL.stone, -0.15), 0.3);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = PAL.terracotta;
      g.beginPath(); g.moveTo(0, 4.82); g.lineTo(1.08, 3.85); g.lineTo(0, 2.92); g.lineTo(-1.08, 3.85); g.closePath(); g.fill();
      g.fillStyle = PAL.brassLight;
      g.fillRect(-0.1, 2.95, 0.2, 1.85);
      g.fillRect(-0.98, 3.76, 1.96, 0.18);
    }, PAL.terracotta, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => {
      gc.beginPath(); gc.arc(0, 3.85, 0.28, 0, Math.PI * 2); gc.fill();
    });
  };
  return [pts, paint];
}

// ===========================================================================
// 通用生态、树丛、矮墙、灯柱、远景叠山与立标（支持 H.printed 共享材质极速构建）
// ===========================================================================
export function makeCypress(rnd, scale = 1) {
  const h = (7.0 + rnd() * 2.0) * scale, w = h * (0.28 + rnd() * 0.05);
  const pts = [[-w * 0.16, 0], [w * 0.16, 0]];
  for (let i = 1; i < 16; i++) {
    const t = i / 16, y = h * (0.14 + 0.86 * t), env = Math.sin(Math.pow(t, 0.72) * Math.PI) * (1 - 0.18 * t);
    pts.push([w * 0.5 * env * (1 + 0.1 * Math.sin(t * 20 + 1)), y]);
  }
  pts.push([0, h]);
  for (let i = 15; i >= 1; i--) {
    const t = i / 16, y = h * (0.14 + 0.86 * t), env = Math.sin(Math.pow(t, 0.72) * Math.PI) * (1 - 0.18 * t);
    pts.push([-w * 0.5 * env * (1 + 0.1 * Math.sin(t * 20 + 2.6)), y]);
  }
  const col = rnd() < 0.5 ? PAL.cypress : P2.shade(PAL.cypress, -0.09);
  const paint = (P) => {
    const { box, r } = P; const cx = (box.x0 + box.x1) * 0.5;
    P.gradient(P2.shade(col, 0.15), P2.shade(col, -0.2), 0.35);
    P.felt(0.5);
    P.layer((g) => { g.fillStyle = PAL.woodDark; g.fillRect(cx - box.w * 0.2, box.y0, box.w * 0.4, box.h * 0.16); }, PAL.woodDark, { depth: 0.4 });
    for (let k = 0; k < 4; k++) {
      const yy = box.y0 + box.h * (0.22 + k * 0.17), ww = box.w * (0.42 - k * 0.05);
      const cc = k % 2 === 0 ? P2.shade(col, 0.14) : PAL.olive;
      P.layer((g) => { g.fillStyle = cc; g.beginPath(); g.ellipse(cx + (r() - 0.5) * box.w * 0.07, yy, ww, box.h * 0.1, 0, 0, Math.PI * 2); g.fill(); }, cc, { depth: 0.45, lip: 0.8 });
    }
    P.innerShade(PAL.ink, { alpha: 0.32, blurPx: 7 });
  };
  return [P2.roughen(pts, rnd, { amp: 0.03 * scale, step: 0.16 * scale }), paint];
}

export function makeOliveTree(rnd, scale = 1) {
  const h = (5.8 + rnd() * 1.4) * scale, w = h * 0.85;
  const raw = P2.shape.radial(rnd, { cx: 0, cy: h * 0.62, rx: w * 0.47, ry: h * 0.35, lobes: 7, depth: 0.16, stalk: { w: w * 0.26, h: h * 0.36, flare: 1.35 } });
  const baseCol = rnd() < 0.5 ? PAL.olive : P2.mix(PAL.olive, PAL.verdigris, 0.28);
  const paint = (P) => {
    const { box, r } = P; const cx = (box.x0 + box.x1) * 0.5;
    P.gradient(P2.shade(baseCol, 0.16), P2.shade(baseCol, -0.18), 0.4);
    P.felt(0.5);
    P.layer((g) => { g.fillStyle = PAL.wood; g.fillRect(cx - box.w * 0.11, box.y0, box.w * 0.22, box.h * 0.4); }, PAL.wood, { depth: 0.5 });
    P.layer((g) => {
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * Math.PI * 2 + r() * 0.4, rad = (0.12 + 0.3 * Math.sqrt(r())) * box.w;
        g.fillStyle = i % 3 === 0 ? PAL.cream : (i % 2 === 0 ? P2.shade(baseCol, 0.24) : PAL.brass);
        P2.fillLeaf(g, cx + Math.cos(a) * rad, box.y0 + box.h * 0.63 + Math.sin(a) * rad * 0.72, box.w * 0.14, a, 0.36);
      }
    }, PAL.cream, { depth: 0.45, lip: 0.8 });
    P.innerShade(PAL.ink, { alpha: 0.3, blurPx: 8 });
  };
  return [P2.roughen(raw, rnd).map(([x, y]) => [x, y < 0.08 * scale ? 0 : y]), paint];
}

export function makeLanternPost(scale = 1) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.4 * scale, 0, 0.8 * scale, 0.36 * scale, 0.08 * scale);
    D.rect(g, -0.18 * scale, 0.3 * scale, 0.36 * scale, 2.45 * scale, 0.05 * scale);
    D.rect(g, -0.44 * scale, 2.65 * scale, 0.88 * scale, 0.8 * scale, 0.1 * scale);
    D.poly(g, [[-0.58 * scale, 3.35 * scale], [0, 3.9 * scale], [0.58 * scale, 3.35 * scale]]);
  }, { w: 1.35 * scale, h: 4.0 * scale, name: 'lantern' });
  const paint = (P) => {
    const { box } = P; const cx = (box.x0 + box.x1) * 0.5;
    P.gradient(PAL.celestial, PAL.ink, 0.3);
    P.layer((g) => {
      g.fillStyle = PAL.brass; g.fillRect(cx - box.w * 0.22, box.y0 + box.h * 0.68, box.w * 0.44, box.h * 0.18);
      g.fillStyle = PAL.windowGlow; g.fillRect(cx - box.w * 0.16, box.y0 + box.h * 0.71, box.w * 0.32, box.h * 0.13);
    }, PAL.windowGlow, { depth: 0.45, lip: 0.85 });
    P.glow((gc) => { gc.fillRect(cx - box.w * 0.18, box.y0 + box.h * 0.7, box.w * 0.36, box.h * 0.15); });
  };
  return [pts, paint];
}

export function makeBush(rnd, w = 4.6, col = PAL.olive) {
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.5, lobes: 7, depth: 0.18 }), rnd);
  const paint = (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.18), 0.35);
    P.felt(0.5);
    P.layer((g) => {
      for (let i = 0; i < 10; i++) {
        g.fillStyle = i % 2 === 0 ? P2.shade(col, 0.22) : PAL.meadow;
        P2.fillLeaf(g, box.x0 + box.w * (0.14 + r() * 0.72), box.y0 + box.h * (0.22 + r() * 0.58), box.w * 0.13, (r() - 0.5) * 2.4, 0.42);
      }
    }, col, { depth: 0.45, lip: 0.8 });
    P.layer((g) => {
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 3 === 0 ? PAL.brassLight : PAL.cream;
        g.beginPath(); g.arc(box.x0 + box.w * (0.18 + r() * 0.64), box.y0 + box.h * (0.34 + r() * 0.42), box.w * 0.036, 0, Math.PI * 2); g.fill();
      }
    }, PAL.cream, { depth: 0.35 });
    P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 6 });
  };
  return [pts, paint];
}

export function makeLowWall(rnd, w = 5.0, h = 1.6, topCol = PAL.terracotta) {
  const pts = P2.roughen([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h * 1.03], [-w / 2, h * 0.96]], rnd, { amp: 0.04, step: 0.24 });
  const paint = (P) => {
    const { box } = P;
    P.gradient(PAL.marble, P2.shade(PAL.stone, -0.14), 0.3);
    P.felt(0.5);
    P.marks('brick', { color: P2.shade(PAL.stone, -0.34), alpha: 0.48, size: 0.18 });
    P.layer((g) => { g.fillStyle = topCol; g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.22, box.w + 0.2, box.h * 0.22); }, topCol, { depth: 0.45 });
    P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 6 });
  };
  return [pts, paint];
}

export function makeRock(rnd, w = 3.2) {
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.54, lobes: 4, depth: 0.12 }), rnd);
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(PAL.stone, 0.14), P2.shade(PAL.stone, -0.18), 0.4);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = P2.shade(PAL.stone, -0.22);
      g.beginPath(); g.moveTo(box.x0 + box.w * 0.48, box.y1); g.lineTo(box.x1, box.y0); g.lineTo(box.x0 + box.w * 0.36, box.y0); g.closePath(); g.fill();
    }, P2.shade(PAL.stone, -0.22), { depth: 0.55 });
  };
  return [pts, paint];
}

export function makeBookStack(rnd, scale = 1) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -1.2 * scale, 0, 2.4 * scale, 0.65 * scale, 0.08 * scale);
    D.rect(g, -1.0 * scale, 0.6 * scale, 2.1 * scale, 0.62 * scale, 0.08 * scale);
    D.rect(g, -0.9 * scale, 1.15 * scale, 1.8 * scale, 0.58 * scale, 0.08 * scale);
  }, { w: 2.5 * scale, h: 2.0 * scale, name: 'books' });
  const paint = (P) => {
    const { box } = P; P.fill(PAL.cream); P.felt(0.45);
    for (const [y0, hh, col] of [[0, 0.36, PAL.celestial], [0.33, 0.34, PAL.terracotta], [0.65, 0.34, PAL.verdigris]]) {
      P.layer((g) => {
        g.fillStyle = col; g.fillRect(box.x0, box.y0 + box.h * y0, box.w, box.h * hh);
        g.fillStyle = PAL.cream; g.fillRect(box.x0 + box.w * 0.15, box.y0 + box.h * (y0 + 0.08), box.w * 0.7, box.h * hh * 0.44);
      }, col, { depth: 0.5 });
    }
  };
  return [pts, paint];
}

export function makeHillLayer(rnd, w, h, col) {
  const pts = P2.roughen(P2.shape.hill(rnd, { w, h, bumps: 3 }), rnd, { amp: 0.06, step: 0.25 });
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.16), 0.35);
    P.felt(0.5);
    P.layer((g) => { g.fillStyle = P2.mix(col, PAL.cream, 0.45); g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.22, box.w + 0.2, box.h * 0.24); }, PAL.cream, { depth: 0.45 });
    P.innerShade(PAL.ink, { alpha: 0.24, blurPx: 8 });
  };
  return [pts, paint];
}

export function makePlanetDisc(radius, baseCol, accentCol, { pin = false } = {}) {
  const pts = [];
  if (pin) {
    const stemH = radius * 1.15;
    pts.push([-radius * 0.42, 0], [radius * 0.42, 0], [radius * 0.22, stemH * 0.6], [radius * 0.22, stemH]);
    for (let i = -3; i <= 15; i++) {
      const a = (i / 18) * Math.PI * 2;
      pts.push([Math.cos(a) * radius, stemH + radius * 0.85 + Math.sin(a) * radius]);
    }
    pts.push([-radius * 0.22, stemH], [-radius * 0.22, stemH * 0.6]);
  } else {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      pts.push([Math.cos(a) * radius, radius + Math.sin(a) * radius]);
    }
  }
  const paint = (P) => {
    const { box } = P;
    const cx = (box.x0 + box.x1) * 0.5, cy = pin ? (box.y1 - radius) : ((box.y0 + box.y1) * 0.5);
    P.gradient(P2.shade(baseCol, 0.18), P2.shade(baseCol, -0.18), 0.4);
    if (pin) {
      P.layer((g) => { g.fillStyle = PAL.brass; g.fillRect(box.x0, box.y0, box.w, radius * 1.15); }, PAL.brass, { depth: 0.4 });
      P.layer((g) => { g.fillStyle = baseCol; g.beginPath(); g.arc(cx, cy, radius * 0.96, 0, Math.PI * 2); g.fill(); }, baseCol, { depth: 0.45 });
    }
    P.layer((g) => { g.fillStyle = accentCol; g.beginPath(); g.arc(cx - radius * 0.2, cy + radius * 0.2, radius * 0.36, 0, Math.PI * 2); g.fill(); }, accentCol, { depth: 0.4 });
    P.glow((gc) => { gc.beginPath(); gc.arc(cx, cy, radius * 0.52, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}
