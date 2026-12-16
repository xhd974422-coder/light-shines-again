// DSH 物理学史典藏馆 · 3D 纸艺小读者（零穿模纸偶） + 26 回专属立体书驿站构件
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { PAL } from './pieces-classic.js';

const D = P2.draw2;

// ===========================================================================
// 1. 专属 3D 纸艺小读者（“星海漫步者”）：群青星图学院外套 + 陶红贝雷帽 + 手稿卷轴包 + 发光小星灯
//    严格采用正面 + 侧面 T 型分层结构，任意姿态 0 穿模（通过 __papercraft.clips() 校验）
// ===========================================================================
export function createReaderHero(H) {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;
  const T = 0.05, GAP = 0.032, SIDE = 0.012;

  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({
    x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y),
  }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      if (ok(a)) out.push(a);
      if (ok(a) !== ok(b)) {
        const t = (v - a[k]) / (b[k] - a[k]);
        out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]);
      }
    });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(0.5); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };

  const coat = PAL.celestial, coatSide = '#213352', collar = PAL.cream, hat = PAL.terracotta;
  const trousers = '#3d332c', skin = '#f3dcc0', hair = '#4a3020', gold = PAL.brassLight;
  const Z = { hat: 0.16, face: 0.08, coat: 0, legs: -0.16 };

  // 躯干：群青学院外套（暖金星徽双排扣 + 奶白学院翻领）
  const coatFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(coat); D.rect(gg, -0.39, 0, 0.78, 1.28, 0.22);
    gg.fillStyle = ink(collar); D.poly(gg, [[-0.28, 1.28], [0.28, 1.28], [0.11, 1.05], [-0.11, 1.05]]);
    gg.fillStyle = ink(PAL.terracotta, 'print'); D.rect(gg, -0.38, 0.58, 0.76, 0.07);
    gg.fillStyle = ink(gold, 'print');
    for (const y of [0.92, 0.72, 0.42]) { D.ell(gg, -0.09, y, 0.036, 0.036); D.ell(gg, 0.09, y, 0.036, 0.036); }
  }, { w: 0.86, h: 1.32, name: 'coat' });
  const coatY = 0.78, jx = ext(coatFront), coatTop = coatY + jx.y1;
  card(coatFront, 801, { y: coatY, z: Z.coat, back: plain(P2.shade(coat, -0.06)), name: 'coat' });

  const coatSidePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(coatSide); D.rect(gg, -0.24, 0, 0.48, 1.24, 0.18);
    gg.fillStyle = ink(PAL.brass, 'print'); D.rect(gg, -0.22, 0.56, 0.44, 0.06);
  }, { w: 0.55, h: 1.3, name: 'coat side' });
  const TORSO = 0.32;
  const coatSideZ = behind(coatSidePiece, Z.coat), coatBack = Z.coat - T / 2 - GAP - TORSO;
  card(coatSidePiece, 802, { y: 0.8, z: coatSideZ, ry: PROFILE, name: 'coat side', cut: band(coatSidePiece[0], coatBack - coatSideZ, 9, 0) });

  // 双腿（独立髋关节铰链，行走时自然摆动绝不穿模）
  const legFront = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(trousers); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05);
    gg.fillStyle = ink('#5c341d'); D.rect(gg, -0.12, 0, 0.24, 0.22, 0.07);
  }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(trousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05);
    gg.fillStyle = ink('#5c341d'); D.rect(gg, -0.1, 0, 0.3, 0.22, 0.08);
  }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 810 + i, { y: -0.97, parent: hip, name: `leg ${i}` });
    card(side, 820 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });

  // 头部：温润笑脸 + 深栗短发
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.32, 0.52, 0.64, 0.14, 0.06);
    gg.fillStyle = ink('#22150c', 'print'); D.ell(gg, -0.12, 0.35, 0.042, 0.052); D.ell(gg, 0.12, 0.35, 0.042, 0.052);
    gg.fillStyle = ink('#d9846a', 'print'); D.ell(gg, -0.2, 0.25, 0.045, 0.025); D.ell(gg, 0.2, 0.25, 0.045, 0.025);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.07, 0.17, 0.14, 0.032, 0.015);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 804, { y: 1.88, z: Z.face, back: plain(hair), name: 'face' });

  const hatY = 2.42, headY = 1.86;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink(hair); D.ell(gg, -0.12, 0.44, 0.25, 0.33);
    gg.fillStyle = ink('#22150c', 'print'); D.ell(gg, 0.22, 0.35, 0.032, 0.045);
  }, { w: 0.75, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face), headBack = headSideZ + ext(headSide).x0;
  card(headSide, 805, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side', cut: band(headSide[0], coatTop + GAP - headY, hatY - GAP - headY) });

  // 暖陶红古典学者贝雷帽（带金色星徽小顶钮）
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.ell(gg, 0, 0.22, 0.42, 0.22);
    gg.fillStyle = ink(PAL.celestialDeep); D.rect(gg, -0.34, 0, 0.68, 0.11, 0.04);
    gg.fillStyle = ink(gold); D.ell(gg, 0, 0.44, 0.09, 0.08);
  }, { w: 0.88, h: 0.56, name: 'beret' });
  card(hatPiece(hat), 806, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(P2.shade(hat, -0.07));
  card(hatSide, 807, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });

  // 双臂 + 右手提一盏暖金发光小星灯！
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09);
    gg.fillStyle = ink(collar); D.rect(gg, -0.1, 0.12, 0.2, 0.09, 0.04);
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.09, 0.08);
  }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(coat, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.98, Z.coat); body.add(sh);
    const side = armArt(coatSide, `arm ${i} side`);
    card(armArt(coat, `arm ${i}`), 830 + i, { y: -0.8, parent: sh, name: `arm ${i}` });
    card(side, 840 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
    return sh;
  });

  // 右手提着的小黄铜星灯（夜晚微微发亮）
  const lantern = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(PAL.brass); D.rect(gg, -0.16, 0, 0.32, 0.44, 0.06);
    gg.fillStyle = ink(PAL.windowGlow); D.rect(gg, -0.1, 0.09, 0.2, 0.25, 0.04);
    gg.fillStyle = ink(PAL.woodDark); D.rect(gg, -0.19, 0.42, 0.38, 0.08, 0.03);
  }, { w: 0.46, h: 0.56, name: 'hand-lantern' });
  const lanternCard = card(lantern, 850, { y: -0.8 - GAP - ext(lantern).y1, ry: PROFILE, parent: arms[1], name: 'hand-lantern' });
  H.glowing(lanternCard);

  // 背后典藏书囊（斜插着一卷羊皮纸星图手稿！）
  const satchel = (side) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(PAL.cream);
    D.rect(gg, side ? -0.14 : -0.24, 0.72, side ? 0.28 : 0.48, 0.32, 0.08); // 露出的羊皮纸卷轴
    gg.fillStyle = ink(side ? '#7c4c2a' : '#8f5832');
    D.rect(gg, side ? -0.2 : -0.32, 0, side ? 0.4 : 0.64, 0.82, 0.1);
    gg.fillStyle = ink(PAL.brass, 'print');
    D.rect(gg, side ? -0.18 : -0.26, 0.48, side ? 0.36 : 0.52, 0.08, 0.03);
  }, { w: 0.72, h: 1.15, name: 'satchel' });
  const satSide = satchel(true), ss = ext(satSide), satY = 0.96, DEPTH = 0.24;
  const satSideZ = coatBack - GAP - ss.x1, satZ = satSideZ + ss.x1 - DEPTH - GAP - T / 2;
  card(satSide, 861, { x: T + SIDE, y: satY, z: satSideZ, ry: PROFILE, name: 'satchel side', cut: band(satSide[0], ss.x1 - DEPTH, 9, 0) });
  card(satchel(false), 860, { y: satY, z: Math.min(satZ, headBack - T / 2 - GAP), name: 'satchel' });

  // 按行走距离驱动步态（绝不滑步！）
  const legLen = 0.97 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => {
    const u = (ph / Math.PI) % 2, A = gait * R;
    if (u >= 1) return A * (3 - 2 * u);
    const e = u * u * (3 - 2 * u);
    return A * (2 * e - 1);
  };
  g.userData.stride = (walked, gait) => {
    const ph = (walked / stepLen) * Math.PI;
    const l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.72; arms[1].rotation.x = l1 * 0.72 * 0.35;
    body.position.y = Math.abs(Math.sin(ph)) * 0.055 * gait;
  };
  return g;
}

// ===========================================================================
// 2. 每回门前专属“立体书编号路牌”（清晰标出 序幕 / 第1回 … 第25回）
// ===========================================================================
export function makeChapterBookSign(label, accentCol = PAL.terracotta) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.35, 0, 0.7, 0.95, 0.06);
    // 顶部一本展开的手工立体小书轮廓
    D.poly(g, [[-1.55, 0.85], [0, 0.7], [1.55, 0.85], [1.65, 2.25], [0, 2.08], [-1.65, 2.25]]);
  }, { w: 3.5, h: 2.4, name: 'chapter-sign' });
  const paint = (P) => {
    P.gradient(PAL.wood, PAL.woodDark, 0.3);
    P.felt(0.45);
    P.layer((g) => {
      g.fillStyle = accentCol;
      g.beginPath();
      g.moveTo(-1.52, 0.88); g.lineTo(0, 0.72); g.lineTo(1.52, 0.88);
      g.lineTo(1.6, 2.2); g.lineTo(0, 2.04); g.lineTo(-1.6, 2.2); g.closePath(); g.fill();
      g.fillStyle = PAL.cream;
      g.beginPath();
      g.moveTo(-1.38, 1.0); g.lineTo(-0.04, 0.88); g.lineTo(-0.04, 2.0); g.lineTo(-1.44, 2.1); g.closePath(); g.fill();
      g.beginPath();
      g.moveTo(0.04, 0.88); g.lineTo(1.38, 1.0); g.lineTo(1.44, 2.1); g.lineTo(0.04, 2.0); g.closePath(); g.fill();
    }, PAL.cream, { depth: 0.55, lip: 0.9 });
    P.parts((g, ink) => {
      g.fillStyle = ink(PAL.ink, 'print');
      g.font = 'bold 0.56px "Songti SC", "Noto Serif SC", Georgia, serif';
      g.textAlign = 'center';
      g.fillText(label, 0, 1.32);
    });
    // 仅微亮下沿书页金边，确保星夜模式下编号文字依然锐利清晰
    P.glow((gc) => { gc.fillRect(-1.35, 0.92, 2.7, 0.14); });
  };
  return [pts, paint];
}

// ===========================================================================
// 3. 补全 26 回独立专属手工科学装置（每一回都有独特主角！）
// ===========================================================================

// 00 序幕：米利都古希腊星柱与观星枯井
export function makeGreekWell() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.2, 0, 4.4, 1.15, 0.1);
    D.rect(g, -1.9, 1.05, 0.72, 2.8, 0.08);
    D.rect(g, 1.18, 1.05, 0.72, 2.8, 0.08);
    D.poly(g, [[-2.35, 3.7], [0, 4.75], [2.35, 3.7]]);
  }, { w: 4.9, h: 4.9, name: 'greek-temple' });
  const paint = (P) => {
    P.gradient(PAL.marble, P2.shade(PAL.stone, -0.15), 0.35);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = PAL.celestial;
      g.beginPath(); g.moveTo(-2.1, 3.78); g.lineTo(0, 4.62); g.lineTo(2.1, 3.78); g.closePath(); g.fill();
      g.fillStyle = PAL.brassLight;
      g.beginPath(); g.arc(0, 4.08, 0.32, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.terracotta;
      g.fillRect(-2.2, 0.85, 4.4, 0.25);
    }, PAL.celestial, { depth: 0.6, lip: 0.85 });
    P.glow((gc) => { gc.beginPath(); gc.arc(0, 4.08, 0.28, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}

// 05 第5回：拉格朗日与哈密顿“最小作用量”路径拱桥
export function makeActionBridge() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.8, 0, 1.1, 2.1, 0.1);
    D.rect(g, 1.7, 0, 1.1, 2.1, 0.1);
    g.beginPath();
    g.moveTo(-2.8, 1.85); g.quadraticCurveTo(0, 3.65, 2.8, 1.85);
    g.lineTo(2.8, 1.05); g.quadraticCurveTo(0, 2.6, -2.8, 1.05); g.closePath(); g.fill();
  }, { w: 5.8, h: 3.5, name: 'action-bridge' });
  const paint = (P) => {
    P.gradient(PAL.marble, P2.shade(PAL.stone, -0.16), 0.3);
    P.felt(0.5);
    P.layer((g) => {
      g.strokeStyle = PAL.brass; g.lineWidth = 0.26;
      g.beginPath(); g.moveTo(-2.5, 1.6); g.quadraticCurveTo(0, 3.25, 2.5, 1.6); g.stroke();
      g.strokeStyle = PAL.celestial; g.lineWidth = 0.14;
      g.beginPath(); g.moveTo(-2.5, 1.25); g.quadraticCurveTo(0, 2.65, 2.5, 1.25); g.stroke();
    }, PAL.brass, { depth: 0.6, lip: 0.9 });
  };
  return [pts, paint];
}

// 08 第8回：时间之箭与热寂沙漏拱门
export function makeTimeArrowGate() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.1, 0, 4.2, 0.55, 0.08);
    D.rect(g, -1.85, 0.45, 0.6, 3.1, 0.08);
    D.rect(g, 1.25, 0.45, 0.6, 3.1, 0.08);
    D.rect(g, -2.15, 3.3, 4.3, 0.6, 0.1);
    D.poly(g, [[-0.9, 3.25], [0.9, 3.25], [0, 1.9], [0.9, 0.65], [-0.9, 0.65], [0, 1.9]]);
  }, { w: 4.5, h: 4.05, name: 'time-arrow' });
  const paint = (P) => {
    P.gradient(PAL.slate, PAL.celestialDeep, 0.35);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = PAL.brass;
      g.beginPath(); g.moveTo(-0.82, 3.18); g.lineTo(0.82, 3.18); g.lineTo(0, 1.9); g.closePath(); g.fill();
      g.fillStyle = PAL.terracotta;
      g.beginPath(); g.moveTo(-0.82, 0.72); g.lineTo(0.82, 0.72); g.lineTo(0, 1.9); g.closePath(); g.fill();
      g.fillStyle = PAL.brassLight;
      g.fillRect(-1.8, 3.42, 3.6, 0.25);
    }, PAL.brass, { depth: 0.65, lip: 0.9 });
    P.glow((gc) => { gc.beginPath(); gc.arc(0, 1.9, 0.32, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}

// 10 第10回：菲涅耳与泊松亮斑光学屏
export function makeAragoScreen() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.1, 0, 4.2, 0.55, 0.08);
    D.ell(g, 0, 2.2, 1.85, 1.85);
  }, { w: 4.4, h: 4.15, name: 'arago-spot' });
  const paint = (P) => {
    P.gradient(PAL.celestialDeep, '#12182b', 0.35);
    P.layer((g) => { g.fillStyle = PAL.wood; g.fillRect(-2.1, 0, 4.2, 0.58); }, PAL.wood, { depth: 0.5 });
    P.layer((g) => {
      g.strokeStyle = PAL.prismCyan; g.lineWidth = 0.16;
      for (const r of [1.55, 1.2, 0.85]) { g.beginPath(); g.arc(0, 2.2, r, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#141724'; g.beginPath(); g.arc(0, 2.2, 0.62, 0, Math.PI * 2); g.fill();
      // 正中心传奇的“泊松白亮斑”！
      g.fillStyle = '#fff9df'; g.beginPath(); g.arc(0, 2.2, 0.22, 0, Math.PI * 2); g.fill();
    }, PAL.prismCyan, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => { gc.beginPath(); gc.arc(0, 2.2, 0.26, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}

// 17 第17回：普朗克黑体辐射熔炉与量子阶梯
export function makePlanckFurnace() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.0, 0, 4.0, 2.4, 0.12);
    D.ell(g, 0, 2.4, 1.85, 1.35);
  }, { w: 4.2, h: 3.9, name: 'planck-furnace' });
  const paint = (P) => {
    P.gradient(PAL.brick, P2.shade(PAL.brick, -0.25), 0.35);
    P.felt(0.5);
    P.marks('brick', { color: PAL.ink, alpha: 0.45, size: 0.12 });
    P.layer((g) => {
      g.fillStyle = PAL.slate; g.beginPath(); g.arc(0, 1.55, 0.95, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff9d3b'; g.beginPath(); g.arc(0, 1.55, 0.68, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(0, 1.55, 0.36, 0, Math.PI * 2); g.fill();
      // 顶部离散量子能量阶梯
      g.fillStyle = PAL.brassLight;
      for (let i = 0; i < 4; i++) g.fillRect(-1.1 + i * 0.56, 2.55 + i * 0.24, 0.44, 0.2);
    }, PAL.brassLight, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => { gc.beginPath(); gc.arc(0, 1.55, 0.62, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}

// 19 第19回：群星闪耀时 · 量子驻波与矩阵屏
export function makeWavePacketPavilion() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.3, 0, 4.6, 0.55, 0.08);
    D.rect(g, -2.15, 0.45, 4.3, 2.85, 0.16);
  }, { w: 4.8, h: 3.45, name: 'wavepacket' });
  const paint = (P) => {
    P.gradient(PAL.celestialDeep, '#181a38', 0.35);
    P.layer((g) => { g.fillStyle = PAL.marble; g.fillRect(-2.3, 0, 4.6, 0.58); }, PAL.marble, { depth: 0.5 });
    P.layer((g) => {
      g.strokeStyle = PAL.prismCyan; g.lineWidth = 0.2;
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, x = -1.85 + u * 3.7;
        const env = Math.sin(u * Math.PI), y = 1.85 + Math.sin(u * Math.PI * 5) * 0.95 * env;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      g.strokeStyle = '#b49ef0'; g.lineWidth = 0.14;
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, x = -1.85 + u * 3.7;
        const env = Math.sin(u * Math.PI), y = 1.85 + Math.cos(u * Math.PI * 5) * 0.82 * env;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }, PAL.prismCyan, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => {
      gc.lineWidth = 0.16;
      gc.beginPath();
      for (let i = 0; i <= 20; i++) {
        const u = i / 20, x = -1.8 + u * 3.6, y = 1.85 + Math.sin(u * Math.PI * 5) * 0.9 * Math.sin(u * Math.PI);
        if (i === 0) gc.moveTo(x, y); else gc.lineTo(x, y);
      }
      gc.stroke();
    });
  };
  return [pts, paint];
}

// 21 第21回：希格斯场“墨西哥帽”势能与诺特对称星雕
export function makeHiggsHat() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.3, 0, 4.6, 0.55, 0.08);
    // 墨西哥帽势能剖面剪影
    D.poly(g, [[-2.1, 0.5], [-2.0, 2.75], [-1.15, 1.35], [0, 2.45], [1.15, 1.35], [2.0, 2.75], [2.1, 0.5]]);
  }, { w: 4.8, h: 3.1, name: 'higgs-hat' });
  const paint = (P) => {
    P.gradient(PAL.quantumViolet, PAL.celestialDeep, 0.35);
    P.layer((g) => { g.fillStyle = PAL.marble; g.fillRect(-2.3, 0, 4.6, 0.58); }, PAL.marble, { depth: 0.5 });
    P.layer((g) => {
      g.strokeStyle = PAL.higgsGold; g.lineWidth = 0.22;
      g.beginPath(); g.moveTo(-1.92, 2.62); g.quadraticCurveTo(-1.15, 1.15, 0, 2.35); g.quadraticCurveTo(1.15, 1.15, 1.92, 2.62); g.stroke();
      // 滚落到势阱谷底的希格斯玻色子金球！
      g.fillStyle = '#fff0b2'; g.beginPath(); g.arc(1.12, 1.62, 0.3, 0, Math.PI * 2); g.fill();
    }, PAL.higgsGold, { depth: 0.7, lip: 1.0 });
    P.glow((gc) => { gc.beginPath(); gc.arc(1.12, 1.62, 0.32, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}

// 23 第23回：3K 宇宙微波背景号角天线（贝尔实验室创世余晖）
export function makeHornAntenna() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -1.9, 0, 3.8, 0.75, 0.1);
    D.poly(g, [[-1.55, 0.65], [1.55, 0.65], [1.85, 3.35], [-0.55, 2.85]]);
    D.ell(g, 0.75, 2.95, 1.15, 0.68);
  }, { w: 4.1, h: 3.8, name: 'horn-antenna' });
  const paint = (P) => {
    P.gradient('#c8d2dc', '#7d8a9a', 0.35);
    P.felt(0.45);
    P.layer((g) => {
      g.fillStyle = PAL.celestial; g.fillRect(-1.9, 0, 3.8, 0.78);
      g.fillStyle = PAL.higgsGold; g.beginPath(); g.ellipse(0.75, 2.95, 0.85, 0.45, 0.15, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.prismCyan; g.beginPath(); g.ellipse(0.75, 2.95, 0.48, 0.24, 0.15, 0, Math.PI * 2); g.fill();
    }, PAL.higgsGold, { depth: 0.6, lip: 0.9 });
    P.glow((gc) => { gc.beginPath(); gc.ellipse(0.75, 2.95, 0.55, 0.28, 0.15, 0, Math.PI * 2); gc.fill(); });
  };
  return [pts, paint];
}

// 24 第24回：LIGO 引力波双臂激光干涉站
export function makeLigoStation() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.6, 0, 5.2, 0.65, 0.08);
    D.rect(g, -0.75, 0.55, 1.5, 1.65, 0.12);
    D.rect(g, -2.55, 0.6, 5.1, 0.52, 0.08);
    D.ell(g, 0, 2.45, 1.15, 0.62);
  }, { w: 5.4, h: 3.2, name: 'ligo' });
  const paint = (P) => {
    P.gradient(PAL.marble, PAL.slate, 0.35);
    P.layer((g) => {
      g.fillStyle = PAL.prismCyan; g.fillRect(-2.45, 0.76, 4.9, 0.2);
      g.strokeStyle = PAL.higgsGold; g.lineWidth = 0.15;
      g.beginPath(); g.ellipse(0, 2.45, 0.95, 0.44, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(0, 2.45, 0.52, 0.24, 0, 0, Math.PI * 2); g.stroke();
    }, PAL.prismCyan, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => {
      gc.fillRect(-2.4, 0.78, 4.8, 0.16);
      gc.lineWidth = 0.15; gc.beginPath(); gc.ellipse(0, 2.45, 0.85, 0.38, 0, 0, Math.PI * 2); gc.stroke();
    });
  };
  return [pts, paint];
}
