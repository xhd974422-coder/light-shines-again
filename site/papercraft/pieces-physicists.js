// DSH 物理学史典藏馆 · 第一期（序幕 + 第一卷）6 位 3D 手工纸艺物理学家 NPC
// 采用与小读者同源的 T 型正面/侧面分层卡纸工艺，零穿模，配专属历史服饰、标志道具、转向动画与头顶剧情气泡
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { PAL } from './pieces-classic.js';

const D = P2.draw2;

export const PHYSICIST_SPECS = [
  {
    id: '00',
    key: 'thales',
    name: '泰勒斯',
    enName: 'Thales of Miletus',
    title: '米利都的观星哲人',
    era: '约前 624 — 前 546',
    pos: [-45.0, 18.8],
    yaw: 0.55,
    palette: {
      robe: '#ede3cf', robeSide: '#d7c9ae', sash: '#3e6288', trim: '#c79642',
      skin: '#edd0b0', hair: '#ded8cc', beard: '#e7e2d7', accent: '#3e6288',
    },
    headgear: 'laurel',   // 古希腊橄榄叶金环
    prop: 'starScroll',   // 手持米利都星空羊皮卷
    beardStyle: 'long',
  },
  {
    id: '01',
    key: 'tycho',
    name: '第谷·布拉赫',
    enName: 'Tycho Brahe',
    title: '戴黄金鼻子的观星贵族',
    era: '1546 — 1601',
    pos: [-27.2, 16.9],
    yaw: 0.48,
    palette: {
      robe: '#7d2624', robeSide: '#5b1a18', sash: '#d9a94e', trim: '#f2e6cf',
      skin: '#f0d4b8', hair: '#8c552e', beard: '#8c552e', accent: '#d9a94e',
    },
    headgear: 'ruffCap',  // 丹麦贵族羽毛软帽 + 白色拉夫领
    prop: 'sextant',      // 黄铜六分仪
    beardStyle: 'walrus', // 标志性长胡 + 闪亮金属假鼻子
    goldNose: true,
  },
  {
    id: '02',
    key: 'kepler',
    name: '约翰内斯·开普勒',
    enName: 'Johannes Kepler',
    title: '死磕八角分的天空立法者',
    era: '1571 — 1630',
    pos: [-9.6, 19.4],
    yaw: 0.52,
    palette: {
      robe: '#2f3542', robeSide: '#20252f', sash: '#c48f3d', trim: '#f4ecdc',
      skin: '#f1d6bb', hair: '#5c3c24', beard: '#5c3c24', accent: '#ba5a3c',
    },
    headgear: 'ruff',     // 文艺复兴折褶白领
    prop: 'compass',      // 黄铜椭圆圆规 + 火星草稿
    beardStyle: 'pointed',
  },
  {
    id: '03',
    key: 'galileo',
    name: '伽利略·伽利莱',
    enName: 'Galileo Galilei',
    title: '磨镜望天的常识爆破手',
    era: '1564 — 1642',
    pos: [8.8, 17.3],
    yaw: 0.55,
    palette: {
      robe: '#4b3042', robeSide: '#35202e', sash: '#b57b3a', trim: '#efe4cf',
      skin: '#efd1b4', hair: '#b8b2a8', beard: '#c8c2b8', accent: '#c9883a',
    },
    headgear: 'scholar',  // 帕多瓦大学教授圆顶软帽
    prop: 'telescope',    // 20倍单筒望远镜
    beardStyle: 'full',
  },
  {
    id: '04',
    key: 'newton',
    name: '艾萨克·牛顿',
    enName: 'Isaac Newton',
    title: '给天地立法的孤高巨匠',
    era: '1643 — 1727',
    pos: [26.6, 18.8],
    yaw: 0.45,
    palette: {
      robe: '#23385c', robeSide: '#182742', sash: '#8b2f2a', trim: '#f6eedc',
      skin: '#f3d9bf', hair: '#ebe5d8', beard: null, accent: '#cf9d44',
    },
    headgear: 'wig',      // 十七世纪雪白卷长假发
    prop: 'applePrism',   // 红苹果 + 折射三棱镜
    beardStyle: 'none',
  },
  {
    id: '05',
    key: 'lagrange',
    name: '约瑟夫·拉格朗日',
    enName: 'Joseph-Louis Lagrange',
    title: '写下无图奇书的力学诗人',
    era: '1736 — 1813',
    pos: [42.5, 11.4],
    yaw: 0.42,
    palette: {
      robe: '#2f5e58', robeSide: '#20423e', sash: '#d6a44b', trim: '#f7f0e0',
      skin: '#f3dac0', hair: '#e8e2d5', beard: null, accent: '#d6a44b',
    },
    headgear: 'powderWig', // 十八世纪束发银白假发
    prop: 'book',          // 无插图纯公式《分析力学》
    beardStyle: 'none',
  },
];

// 生成精美的纸艺人物立绘、头顶气泡与 3D 零穿模玩偶
export function createPhysicistNPC(H, spec, idx = 0) {
  const { THREE } = H;
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  const pal = spec.palette;
  const T = 0.05;
  const GAP = 0.032;
  const PROFILE = -Math.PI / 2;
  const seedBase = 1600 + idx * 47;

  const plain = (c) => (P) => {
    P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.10), 0.5);
    P.felt(0.5);
    P.innerShade(P2.shade(c, -0.45), { alpha: 0.25, blurPx: 8 });
  };

  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, rz = 0, parent = body, back = 'mirror', name = '' } = {}) => {
    const m = makeCard(pts, {
      paint, paper: H.paper, thickness: T, edgeWidth: 0.038, pxPerUnit: 64, seed, back, folds: [],
    });
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.rotation.z = rz;
    m.name = name;
    parent.add(m);
    return m;
  };

  // 1. 长袍躯干（正面 + 侧面）
  const robeFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(pal.robe);
    D.poly(gg, [[-0.46, 0], [0.46, 0], [0.36, 1.54], [-0.36, 1.54]]);
    // 装饰斜披肩 / 袍带
    gg.fillStyle = ink(pal.sash, 'print');
    if (spec.key === 'thales') {
      D.poly(gg, [[-0.36, 1.48], [-0.08, 1.52], [0.42, 0.35], [0.16, 0.22]]);
    } else {
      D.rect(gg, -0.37, 0.88, 0.74, 0.09);
      gg.fillStyle = ink(pal.trim, 'print');
      D.poly(gg, [[-0.24, 1.54], [0.24, 1.54], [0.08, 1.22], [-0.08, 1.22]]);
    }
    // 底部金边 / 扣饰
    gg.fillStyle = ink(pal.trim, 'print');
    D.rect(gg, -0.44, 0.06, 0.88, 0.06);
    if (spec.headgear === 'ruff' || spec.headgear === 'ruffCap') {
      gg.fillStyle = ink('#f8f2e4');
      D.ell(gg, 0, 1.52, 0.34, 0.11);
    }
    // 衣襟双排铜扣
    if (spec.key === 'newton' || spec.key === 'lagrange' || spec.key === 'tycho') {
      gg.fillStyle = ink(PAL.brassLight, 'print');
      for (const y of [1.14, 0.94, 0.72, 0.50]) {
        D.ell(gg, -0.09, y, 0.032, 0.032);
        D.ell(gg, 0.09, y, 0.032, 0.032);
      }
    }
  }, { w: 1.0, h: 1.62, name: `${spec.key}-robe` });
  card(robeFront, seedBase + 1, { y: 0.26, z: 0, back: plain(pal.robeSide), name: 'robe-front' });

  const robeSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(pal.robeSide);
    D.poly(gg, [[-0.26, 0], [0.26, 0], [0.20, 1.50], [-0.20, 1.50]]);
    gg.fillStyle = ink(pal.trim, 'print');
    D.rect(gg, -0.24, 0.06, 0.48, 0.05);
  }, { w: 0.6, h: 1.56, name: `${spec.key}-robe-side` });
  card(robeSide, seedBase + 2, { y: 0.26, z: -0.26, ry: PROFILE, name: 'robe-side' });

  // 双靴底座（稳稳踏在纸面上）
  const boots = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink('#442c1d');
    D.rect(gg, -0.28, 0, 0.20, 0.28, 0.06);
    D.rect(gg, 0.08, 0, 0.20, 0.28, 0.06);
  }, { w: 0.66, h: 0.32, name: `${spec.key}-boots` });
  card(boots, seedBase + 3, { y: 0.0, z: -0.05, name: 'boots' });

  // 2. 头部 + 标志性胡须、假发、金鼻子与帽饰
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.80, 0.07);
  body.add(headGroup);

  const face = P2.drawnPiece((gg, ink) => {
    // 卷发 / 假发底托
    if (spec.headgear === 'wig' || spec.headgear === 'powderWig') {
      gg.fillStyle = ink(pal.hair);
      D.ell(gg, -0.30, 0.36, 0.16, 0.34);
      D.ell(gg, 0.30, 0.36, 0.16, 0.34);
      D.ell(gg, 0, 0.62, 0.36, 0.22);
    }
    // 脸庞
    gg.fillStyle = ink(pal.skin);
    D.ell(gg, 0, 0.38, 0.33, 0.36);

    // 头发轮廓
    gg.fillStyle = ink(pal.hair, 'print');
    D.ell(gg, 0, 0.66, 0.32, 0.13);

    // 眼睛与眉毛
    gg.fillStyle = ink('#23160d', 'print');
    D.ell(gg, -0.11, 0.42, 0.036, 0.044);
    D.ell(gg, 0.11, 0.42, 0.036, 0.044);
    gg.fillStyle = ink(pal.beard || '#463222', 'print');
    D.rect(gg, -0.18, 0.49, 0.13, 0.028, 0.012);
    D.rect(gg, 0.05, 0.49, 0.13, 0.028, 0.012);

    // 第谷标志性黄金假鼻子！
    if (spec.goldNose) {
      gg.fillStyle = ink('#f4c85b', 'print');
      D.poly(gg, [[-0.04, 0.40], [0.04, 0.40], [0.06, 0.29], [-0.06, 0.29]]);
      gg.fillStyle = ink('#fff4cc', 'print');
      D.ell(gg, 0.01, 0.35, 0.018, 0.032);
    }

    // 胡须样式
    if (spec.beardStyle === 'long') {
      gg.fillStyle = ink(pal.beard);
      D.poly(gg, [[-0.24, 0.28], [0.24, 0.28], [0.16, -0.08], [0, -0.16], [-0.16, -0.08]]);
    } else if (spec.beardStyle === 'full') {
      gg.fillStyle = ink(pal.beard);
      D.ell(gg, 0, 0.14, 0.25, 0.19);
    } else if (spec.beardStyle === 'pointed') {
      gg.fillStyle = ink(pal.beard);
      D.poly(gg, [[-0.18, 0.22], [0.18, 0.22], [0, -0.02]]);
      D.rect(gg, -0.16, 0.24, 0.32, 0.045, 0.02);
    } else if (spec.beardStyle === 'walrus') {
      gg.fillStyle = ink(pal.beard);
      D.ell(gg, -0.12, 0.23, 0.16, 0.06);
      D.ell(gg, 0.12, 0.23, 0.16, 0.06);
      D.poly(gg, [[-0.08, 0.16], [0.08, 0.16], [0, 0.04]]);
    } else {
      // 温和微笑
      gg.fillStyle = ink('#914732', 'print');
      D.rect(gg, -0.06, 0.20, 0.12, 0.028, 0.012);
    }

    // 头饰
    if (spec.headgear === 'laurel') {
      gg.fillStyle = ink('#cf9d44', 'print');
      D.rect(gg, -0.32, 0.56, 0.64, 0.055, 0.025);
    } else if (spec.headgear === 'ruffCap') {
      gg.fillStyle = ink('#4c1a1c');
      D.ell(gg, 0, 0.72, 0.38, 0.16);
      gg.fillStyle = ink('#f6ebd2');
      D.poly(gg, [[0.18, 0.78], [0.42, 1.02], [0.34, 0.76]]);
    } else if (spec.headgear === 'scholar') {
      gg.fillStyle = ink('#301e2b');
      D.ell(gg, 0, 0.70, 0.34, 0.15);
    }
  }, { w: 0.96, h: 1.24, name: `${spec.key}-face` });
  card(face, seedBase + 4, { y: 0, z: 0, parent: headGroup, back: plain(pal.hair), name: 'face' });

  // 3. 右手持专属历史道具（挥动交互感极强）
  const armGroup = new THREE.Group();
  armGroup.position.set(0.42, 1.56, 0.05);
  body.add(armGroup);

  const propArt = P2.drawnPiece((gg, ink) => {
    // 举起的小袖与手
    gg.fillStyle = ink(pal.robe);
    D.rect(gg, -0.10, -0.50, 0.20, 0.56, 0.08);
    gg.fillStyle = ink(pal.skin);
    D.ell(gg, 0.02, -0.52, 0.09, 0.08);

    if (spec.prop === 'starScroll') {
      gg.fillStyle = ink('#f7eed6');
      D.rect(gg, -0.04, -0.45, 0.40, 0.24, 0.04);
      gg.fillStyle = ink('#2d4973', 'print');
      D.ell(gg, 0.12, -0.33, 0.04, 0.04);
      D.ell(gg, 0.25, -0.30, 0.03, 0.03);
    } else if (spec.prop === 'sextant') {
      gg.fillStyle = ink(PAL.brass);
      D.poly(gg, [[0.0, -0.52], [0.44, -0.22], [0.38, -0.62]]);
      gg.fillStyle = ink(PAL.brassLight, 'print');
      D.rect(gg, 0.04, -0.46, 0.34, 0.05, 0.02);
    } else if (spec.prop === 'compass') {
      gg.fillStyle = ink(PAL.brass);
      D.poly(gg, [[0.14, -0.20], [0.02, -0.68], [0.10, -0.68]]);
      D.poly(gg, [[0.14, -0.20], [0.28, -0.68], [0.20, -0.68]]);
      gg.fillStyle = ink('#f6ebd4');
      D.rect(gg, -0.12, -0.78, 0.36, 0.22, 0.03);
    } else if (spec.prop === 'telescope') {
      gg.fillStyle = ink('#8d522c');
      D.poly(gg, [[-0.04, -0.54], [0.56, -0.20], [0.50, -0.08], [-0.10, -0.42]]);
      gg.fillStyle = ink(PAL.brassLight);
      D.rect(gg, 0.44, -0.22, 0.12, 0.14, 0.02);
    } else if (spec.prop === 'applePrism') {
      // 红苹果 + 透明蓝白三棱镜
      gg.fillStyle = ink('#c9382b');
      D.ell(gg, 0.12, -0.42, 0.13, 0.12);
      gg.fillStyle = ink('#4c7b42');
      D.ell(gg, 0.16, -0.29, 0.06, 0.03);
      gg.fillStyle = ink('#bfe6f2');
      D.poly(gg, [[0.22, -0.64], [0.44, -0.64], [0.33, -0.42]]);
    } else if (spec.prop === 'book') {
      gg.fillStyle = ink('#82352c');
      D.rect(gg, -0.02, -0.62, 0.34, 0.42, 0.04);
      gg.fillStyle = ink(PAL.brassLight, 'print');
      D.rect(gg, 0.06, -0.50, 0.18, 0.05);
      D.rect(gg, 0.06, -0.38, 0.14, 0.04);
    }
  }, { w: 0.92, h: 1.05, name: `${spec.key}-prop` });
  card(propArt, seedBase + 5, { x: 0.06, y: 0.04, z: 0.04, parent: armGroup, name: 'prop-arm' });

  // 4. 头顶漂浮纸艺对话气泡（未完成：暖金感叹号 ! ；完成后切换为翡翠金星徽 ★）
  const bubblePivot = new THREE.Group();
  bubblePivot.position.set(0, 3.25, 0.06);
  g.add(bubblePivot);

  const makeBubble = (completed) => {
    const [pts, paint] = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(completed ? '#285e57' : '#d69934');
      D.ell(gg, 0, 0.36, 0.38, 0.34);
      D.poly(gg, [[-0.12, 0.10], [0.12, 0.10], [0, -0.06]]);
      gg.fillStyle = ink('#fbf4e2', 'print');
      D.ell(gg, 0, 0.36, 0.30, 0.26);
      gg.fillStyle = ink(completed ? '#285e57' : '#b24228', 'print');
      if (!completed) {
        D.rect(gg, -0.045, 0.32, 0.09, 0.20, 0.03);
        D.ell(gg, 0, 0.21, 0.055, 0.055);
      } else {
        // 五角星徽
        const star = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 0.17 : 0.075;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          star.push([Math.cos(a) * r, 0.36 + Math.sin(a) * r]);
        }
        D.poly(gg, star);
      }
    }, { w: 0.9, h: 0.9, name: `${spec.key}-bubble-${completed ? 'done' : 'todo'}` });
    const m = makeCard(pts, {
      paint, paper: H.paper, thickness: 0.04, edgeWidth: 0.03, pxPerUnit: 64,
      seed: seedBase + (completed ? 21 : 20), back: 'mirror', folds: [],
    });
    H.glowing(m);
    return m;
  };

  const bubbleTodo = makeBubble(false);
  const bubbleDone = makeBubble(true);
  bubbleDone.visible = false;
  bubblePivot.add(bubbleTodo, bubbleDone);

  // 5. 脚底微光召唤圈（让玩家一眼看出这位大师可点击交互）
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.92, 28),
    new THREE.MeshBasicMaterial({ color: 0xd9a13b, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.06;
  g.add(baseRing);

  // 隐形点击拾取圆柱体（手机和桌面点击物理学家更容易命中）
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 3.6, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.8;
  hitMesh.userData.npcId = spec.id;
  g.add(hitMesh);

  g.userData = {
    spec,
    body,
    headGroup,
    armGroup,
    bubblePivot,
    bubbleTodo,
    bubbleDone,
    baseRing,
    hitMesh,
    baseYaw: spec.yaw,
    completed: false,
    celebrating: 0,
    setCompleted(flag) {
      this.completed = !!flag;
      bubbleTodo.visible = !flag;
      bubbleDone.visible = !!flag;
      baseRing.material.color.setHex(flag ? 0x3b8f7e : 0xd9a13b);
    },
    triggerCelebrate() {
      this.celebrating = 2.6;
    },
  };

  return g;
}
