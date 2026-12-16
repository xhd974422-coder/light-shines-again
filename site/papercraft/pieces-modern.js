// DSH 物理学史典藏馆 · 七卷长片 · 第 4–7 卷现代物理纸艺构件库 & 七乐章原创配乐
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { PAL, drawArchedWindow } from './pieces-classic.js';

const D = P2.draw2;

// ===========================================================================
// 第四卷《重塑时空》：伯尔尼专利局大钟楼 + 爱丁顿日食弧 + 迈克耳孙干涉台
// ===========================================================================
export function paintBernClockWall(idx = 0) {
  return (P) => {
    const { box } = P;
    const base = idx % 2 === 0 ? PAL.marble : P2.shade(PAL.marble, -0.06);
    P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.12), 0.35);
    P.felt(0.5);
    P.marks('brick', { color: P2.shade(PAL.stone, -0.3), alpha: 0.45, size: 0.1 });
    const cx = (box.x0 + box.x1) * 0.5;
    // 顶部暗红檐带
    P.layer((g) => {
      g.fillStyle = PAL.terracotta;
      g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.1, box.w + 0.2, box.h * 0.1);
    }, PAL.terracotta, { depth: 0.5 });

    if (idx === 0) {
      // 正面：伯尔尼著名大时钟面（致敬爱因斯坦思考“同时性”）
      const cy = box.y0 + box.h * 0.66, rad = box.w * 0.34;
      P.layer((g) => {
        g.fillStyle = PAL.celestial;
        g.beginPath(); g.arc(cx, cy, rad * 1.15, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff5d8';
        g.beginPath(); g.arc(cx, cy, rad * 0.92, 0, Math.PI * 2); g.fill();
      }, PAL.celestial, { depth: 0.7, lip: 0.95 });
      P.draw((g) => {
        g.strokeStyle = PAL.ink; g.lineWidth = rad * 0.09;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.beginPath(); g.moveTo(cx + Math.cos(a) * rad * 0.68, cy + Math.sin(a) * rad * 0.68);
          g.lineTo(cx + Math.cos(a) * rad * 0.86, cy + Math.sin(a) * rad * 0.86); g.stroke();
        }
        // 指向 10:10 的古典黑金指针
        g.strokeStyle = PAL.celestialDeep; g.lineWidth = rad * 0.13; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - rad * 0.45, cy + rad * 0.28); g.stroke();
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + rad * 0.55, cy + rad * 0.38); g.stroke();
      });
      P.glow((gc) => { gc.beginPath(); gc.arc(cx, cy, rad * 0.85, 0, Math.PI * 2); gc.fill(); });
      drawArchedWindow(P, cx, box.y0 + box.h * 0.14, box.w * 0.38, box.h * 0.28, { lit: true, frame: PAL.woodDark });
    } else {
      drawArchedWindow(P, cx, box.y0 + box.h * 0.22, box.w * 0.34, box.h * 0.24, { lit: idx % 2 === 1 });
      drawArchedWindow(P, cx, box.y0 + box.h * 0.58, box.w * 0.34, box.h * 0.24, { lit: true });
    }
    P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 8 });
  };
}

export function paintClockSpireRoof(P) {
  const { box } = P;
  P.gradient(PAL.verdigrisLight, P2.shade(PAL.verdigris, -0.25), 0.35);
  P.felt(0.5);
  P2.scallopTiles(P, box, { color: PAL.verdigris, rows: 7 });
  P.innerShade(PAL.celestialDeep, { alpha: 0.3, blurPx: 7 });
}

// 1919 爱丁顿日食星光弯折仪（日全食金冕 + 绕日弯曲星光带）
export function makeEclipseArch() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.3, 0, 4.6, 0.55, 0.08);
    D.rect(g, -2.0, 0.45, 0.55, 2.35, 0.08);
    D.rect(g, 1.45, 0.45, 0.55, 2.35, 0.08);
    D.ell(g, 0, 2.45, 1.95, 1.45);
  }, { w: 4.9, h: 4.1, name: 'eclipse-arch' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(PAL.celestial, PAL.celestialDeep, 0.35);
    P.felt(0.45);
    P.layer((g) => { g.fillStyle = PAL.marble; g.fillRect(box.x0, box.y0, box.w, 0.62); }, PAL.marble, { depth: 0.55 });
    // 日全食金冕 + 弯曲光线弧
    P.layer((g) => {
      g.fillStyle = PAL.higgsGold;
      g.beginPath(); g.arc(0, 2.45, 0.95, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#141928';
      g.beginPath(); g.arc(0, 2.45, 0.66, 0, Math.PI * 2); g.fill();
      g.strokeStyle = PAL.brassLight; g.lineWidth = 0.16;
      g.beginPath(); g.moveTo(-1.85, 3.15); g.quadraticCurveTo(0, 3.82, 1.85, 3.15); g.stroke();
      g.beginPath(); g.moveTo(-1.85, 1.75); g.quadraticCurveTo(0, 1.08, 1.85, 1.75); g.stroke();
    }, PAL.higgsGold, { depth: 0.65, lip: 0.95 });
    P.glow((gc) => {
      gc.lineWidth = 0.22;
      gc.beginPath(); gc.arc(0, 2.45, 0.82, 0, Math.PI * 2); gc.stroke();
      gc.beginPath(); gc.moveTo(-1.75, 3.15); gc.quadraticCurveTo(0, 3.82, 1.75, 3.15); gc.stroke();
    });
  };
  return [pts, paint];
}

// 迈克耳孙—莫雷光学干涉台
export function makeMichelsonTable() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.35, 0, 4.7, 1.05, 0.1);
    D.rect(g, -2.15, 0.95, 0.58, 1.25, 0.08);
    D.rect(g, 1.57, 0.95, 0.58, 1.25, 0.08);
    D.rect(g, -0.45, 0.95, 0.9, 1.45, 0.1);
    D.rect(g, -1.9, 1.42, 3.8, 0.36, 0.06);
  }, { w: 4.9, h: 2.55, name: 'michelson' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(PAL.stone, P2.shade(PAL.stone, -0.2), 0.3);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = PAL.brass;
      g.fillRect(-2.1, 1.05, 0.48, 1.05);
      g.fillRect(1.62, 1.05, 0.48, 1.05);
      g.fillStyle = PAL.prismCyan;
      g.fillRect(-1.7, 1.48, 3.4, 0.24);
      g.fillStyle = PAL.brassLight;
      g.beginPath(); g.arc(0, 1.6, 0.34, 0, Math.PI * 2); g.fill();
    }, PAL.prismCyan, { depth: 0.6, lip: 0.9 });
    P.glow((gc) => { gc.fillRect(-1.65, 1.5, 3.3, 0.2); });
  };
  return [pts, paint];
}

// ===========================================================================
// 第五卷《微观狂飙》：哥本哈根索尔维殿 + 玻尔原子塔 + 双缝干涉屏 + 薛定谔猫箱
// ===========================================================================
export function paintSolvayWall(idx = 0) {
  return (P) => {
    const { box } = P;
    const base = idx % 2 === 0 ? '#ebe4d6' : '#ddd5c5';
    P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.1), 0.35);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = PAL.quantumViolet;
      g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.15, box.w + 0.2, box.h * 0.13);
      g.fillStyle = PAL.quantumTeal;
      g.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.13);
    }, PAL.quantumViolet, { depth: 0.6, lip: 0.85 });
    const cx = (box.x0 + box.x1) * 0.5;
    drawArchedWindow(P, cx, box.y0 + box.h * 0.26, box.w * 0.4, box.h * 0.46, { lit: true, frame: PAL.celestial, pane: '#9ee8ea' });
    P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 8 });
  };
}

export function paintQuantumDome(P) {
  const { box } = P;
  P.gradient('#8a7cb8', P2.shade(PAL.quantumViolet, -0.22), 0.35);
  P.felt(0.5);
  P.layer((g) => {
    g.fillStyle = PAL.prismCyan;
    for (let i = 1; i <= 4; i++) g.fillRect(box.x0 + (box.w * i) / 5 - box.w * 0.025, box.y0, box.w * 0.05, box.h);
    g.fillStyle = PAL.brassLight;
    g.fillRect(box.x0, box.y0, box.w, box.h * 0.14);
  }, PAL.prismCyan, { depth: 0.55, lip: 0.9 });
  P.glow((gc) => {
    for (let i = 1; i <= 4; i++) gc.fillRect(box.x0 + (box.w * i) / 5 - box.w * 0.015, box.y0 + box.h * 0.15, box.w * 0.03, box.h * 0.7);
  });
}

// 卢瑟福—玻尔立体多层原子轨道塔（交叉纸艺电子轨 + 炽热金红原子核）
export function makeBohrAtom(scale = 1) {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -1.05 * scale, 0, 2.1 * scale, 0.5 * scale, 0.1 * scale);
    D.rect(g, -0.32 * scale, 0.4 * scale, 0.64 * scale, 1.1 * scale, 0.08 * scale);
    D.ell(g, 0, 3.05 * scale, 2.05 * scale, 2.05 * scale);
  }, { w: 4.4 * scale, h: 5.3 * scale, name: 'bohr-atom' });
  const paint = (P) => {
    const { box } = P;
    const cx = 0, cy = 3.05 * scale, R = 1.92 * scale;
    P.gradient(PAL.celestialDeep, '#151c36', 0.35);
    P.felt(0.45);
    P.layer((g) => { g.fillStyle = PAL.marble; g.fillRect(box.x0, box.y0, box.w, 0.58 * scale); }, PAL.marble, { depth: 0.55 });
    // 三层量子跃迁轨道环（青蓝、紫金、浅金）
    P.layer((g) => {
      g.strokeStyle = PAL.prismCyan; g.lineWidth = 0.18 * scale;
      g.beginPath(); g.ellipse(cx, cy, R * 0.9, R * 0.38, 0.45, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#a795d8'; g.lineWidth = 0.18 * scale;
      g.beginPath(); g.ellipse(cx, cy, R * 0.9, R * 0.38, -0.45, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = PAL.brassLight; g.lineWidth = 0.16 * scale;
      g.beginPath(); g.ellipse(cx, cy, R * 0.36, R * 0.88, 0, 0, Math.PI * 2); g.stroke();
      // 发光原子核
      g.fillStyle = PAL.prismRed; g.beginPath(); g.arc(cx, cy, 0.48 * scale, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.higgsGold; g.beginPath(); g.arc(cx - 0.1 * scale, cy + 0.1 * scale, 0.24 * scale, 0, Math.PI * 2); g.fill();
      // 三个电子小光球
      for (const [ex, ey] of [[1.35, 3.65], [-1.35, 2.45], [0, 4.72]]) {
        g.fillStyle = '#b4f4f8'; g.beginPath(); g.arc(ex * scale, ey * scale, 0.24 * scale, 0, Math.PI * 2); g.fill();
      }
    }, PAL.prismCyan, { depth: 0.7, lip: 1.0 });
    P.glow((gc) => {
      gc.beginPath(); gc.arc(cx, cy, 0.42 * scale, 0, Math.PI * 2); gc.fill();
      for (const [ex, ey] of [[1.35, 3.65], [-1.35, 2.45], [0, 4.72]]) {
        gc.beginPath(); gc.arc(ex * scale, ey * scale, 0.24 * scale, 0, Math.PI * 2); gc.fill();
      }
    });
  };
  return [pts, paint];
}

// 双缝干涉波纹幕屏
export function makeDoubleSlit() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -2.5, 0, 5.0, 0.55, 0.08);
    D.rect(g, -2.3, 0.45, 4.6, 2.55, 0.12);
  }, { w: 5.2, h: 3.15, name: 'double-slit' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(PAL.celestialDeep, '#151c36', 0.35);
    P.felt(0.45);
    P.layer((g) => { g.fillStyle = PAL.wood; g.fillRect(box.x0, box.y0, box.w, 0.58); }, PAL.wood, { depth: 0.5 });
    // 经典明暗相间青白干涉条纹（中央最亮，两侧渐弱）
    const bars = [[-1.65, 0.35], [-1.0, 0.58], [-0.36, 0.85], [0, 1.0], [0.36, 0.85], [1.0, 0.58], [1.65, 0.35]];
    P.layer((g) => {
      for (const [bx, k] of bars) {
        g.fillStyle = P2.mix(PAL.celestial, '#9cf0f4', k);
        const w = 0.22 + k * 0.16;
        g.fillRect(bx - w / 2, 0.72, w, 2.08);
      }
    }, PAL.prismCyan, { depth: 0.5, lip: 0.9 });
    P.glow((gc) => {
      for (const [bx, k] of bars) {
        if (k < 0.5) continue;
        gc.fillRect(bx - 0.12, 0.8, 0.24, 1.9);
      }
    });
  };
  return [pts, paint];
}

// 薛定谔的“猫箱”手工折纸盒（半开箱盖 + 可爱探头纸猫耳 + 量子叠加徽记）
export function makeSchrodingerBox() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -1.65, 0, 3.3, 2.05, 0.12);
    // 半掀起的顶盖
    D.poly(g, [[-1.7, 2.0], [1.65, 2.55], [1.75, 2.15], [-1.6, 1.75]]);
    // 探出来的两只可爱小猫耳与圆头！
    D.ell(g, -0.35, 2.18, 0.65, 0.56);
    D.poly(g, [[-0.9, 2.42], [-0.72, 2.98], [-0.36, 2.55]]);
    D.poly(g, [[-0.18, 2.55], [0.16, 2.98], [0.25, 2.42]]);
  }, { w: 3.7, h: 3.15, name: 'schrodinger-cat' });
  const paint = (P) => {
    P.gradient(P2.shade(PAL.wood, 0.18), PAL.woodDark, 0.3);
    P.felt(0.5);
    // 奶白+橘猫探头小脸
    P.layer((g) => {
      g.fillStyle = PAL.cream;
      g.beginPath(); g.arc(-0.35, 2.18, 0.58, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-0.86, 2.42); g.lineTo(-0.7, 2.92); g.lineTo(-0.38, 2.54); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-0.18, 2.54); g.lineTo(0.14, 2.92); g.lineTo(0.22, 2.42); g.closePath(); g.fill();
      // 猫耳暖粉内芯
      g.fillStyle = '#e59a84';
      g.beginPath(); g.moveTo(-0.76, 2.48); g.lineTo(-0.68, 2.76); g.lineTo(-0.48, 2.56); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-0.12, 2.56); g.lineTo(0.08, 2.76); g.lineTo(0.14, 2.48); g.closePath(); g.fill();
    }, PAL.cream, { depth: 0.6, lip: 0.9 });
    // 箱体装饰标牌（Ψ 量子叠加符号）
    P.layer((g) => {
      g.fillStyle = PAL.quantumViolet;
      g.fillRect(-1.15, 0.42, 2.3, 1.15);
      g.fillStyle = PAL.brassLight;
      g.fillRect(-1.05, 0.52, 2.1, 0.09);
      g.fillRect(-1.05, 1.38, 2.1, 0.09);
    }, PAL.quantumViolet, { depth: 0.55, lip: 0.85 });
    P.parts((g, ink) => {
      g.fillStyle = ink(PAL.ink, 'print');
      g.beginPath(); g.arc(-0.55, 2.25, 0.09, 0, Math.PI * 2); g.arc(-0.15, 2.25, 0.09, 0, Math.PI * 2); g.fill();
      g.fillStyle = ink(PAL.higgsGold, 'print');
      g.font = 'bold 0.72px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('Ψ ?', 0, 0.78);
    });
    P.glow((gc) => {
      gc.fillRect(-1.05, 0.52, 2.1, 0.09);
      gc.fillRect(-1.05, 1.38, 2.1, 0.09);
    });
  };
  return [pts, paint];
}

// ===========================================================================
// 第六卷《粒子深渊与宇宙史诗》：LHC 探测拱门 + 韦布六角金镜 + LIGO + 双黑洞纸涡
// ===========================================================================
export function makeColliderArch() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -3.2, 0, 6.4, 0.72, 0.12);
    D.ell(g, 0, 3.0, 3.1, 2.95);
  }, { w: 6.6, h: 6.1, name: 'lhc-collider' });
  const paint = (P) => {
    const { box } = P;
    P.gradient(PAL.slate, PAL.celestialDeep, 0.35);
    P.felt(0.5);
    P.layer((g) => { g.fillStyle = PAL.marble; g.fillRect(box.x0, box.y0, box.w, 0.78); }, PAL.marble, { depth: 0.6 });
    // CMS 探测器标志性多层花瓣状量能器截面
    const cx = 0, cy = 3.0;
    P.layer((g) => {
      g.fillStyle = PAL.terracotta;
      g.beginPath(); g.arc(cx, cy, 2.55, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.celestial;
      g.beginPath(); g.arc(cx, cy, 1.98, 0, Math.PI * 2); g.fill();
      g.fillStyle = PAL.brass;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.save(); g.translate(cx, cy); g.rotate(a);
        g.fillRect(1.15, -0.18, 0.95, 0.36);
        g.restore();
      }
      g.fillStyle = '#14192a';
      g.beginPath(); g.arc(cx, cy, 1.12, 0, Math.PI * 2); g.fill();
      // 对撞瞬间金色希格斯粒子星芒
      g.fillStyle = PAL.higgsGold;
      g.beginPath(); g.arc(cx, cy, 0.44, 0, Math.PI * 2); g.fill();
      g.strokeStyle = PAL.prismCyan; g.lineWidth = 0.12;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 1.02, cy + Math.sin(a) * 1.02); g.stroke();
      }
    }, PAL.brass, { depth: 0.75, lip: 1.0 });
    P.glow((gc) => {
      gc.beginPath(); gc.arc(cx, cy, 0.65, 0, Math.PI * 2); gc.fill();
      gc.lineWidth = 0.16;
      gc.beginPath(); gc.arc(cx, cy, 2.1, 0, Math.PI * 2); gc.stroke();
    });
  };
  return [pts, paint];
}

// 韦布（JWST）六角黄金蜂巢太空望远镜
export function makeWebbTelescope() {
  const pts = P2.fromDrawing((g) => {
    D.poly(g, [[-2.4, 0], [2.4, 0], [2.8, 0.92], [-2.8, 0.92]]); // 银青隔热遮阳帆
    D.rect(g, -0.5, 0.75, 1.0, 0.85, 0.08);
    D.ell(g, 0, 2.95, 1.95, 1.95); // 蜂巢黄金主镜轮廓
  }, { w: 5.8, h: 5.05, name: 'jwst' });
  const paint = (P) => {
    P.gradient(PAL.celestial, PAL.celestialDeep, 0.35);
    P.felt(0.45);
    // 多层银紫隔热遮阳帆
    P.layer((g) => {
      g.fillStyle = '#9aa8bd';
      g.beginPath(); g.moveTo(-2.35, 0.05); g.lineTo(2.35, 0.05); g.lineTo(2.72, 0.9); g.lineTo(-2.72, 0.9); g.closePath(); g.fill();
      g.fillStyle = '#cbd6e2';
      g.fillRect(-2.45, 0.55, 4.9, 0.24);
    }, '#cbd6e2', { depth: 0.6, lip: 0.9 });

    // 7 枚六角黄金蜂巢镜片！
    const hex = (g, hx, hy, r) => {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        if (i === 0) g.moveTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r);
        else g.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r);
      }
      g.closePath(); g.fill();
    };
    P.layer((g) => {
      const cx = 0, cy = 2.95, hr = 0.56;
      const offsets = [[0, 0]];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        offsets.push([Math.cos(a) * hr * 1.85, Math.sin(a) * hr * 1.85]);
      }
      offsets.forEach(([ox, oy], idx) => {
        g.fillStyle = idx === 0 ? PAL.celestialDeep : (idx % 2 === 0 ? PAL.higgsGold : PAL.brass);
        hex(g, cx + ox, cy + oy, hr * 0.92);
      });
    }, PAL.higgsGold, { depth: 0.7, lip: 1.0 });
    P.glow((gc) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        gc.beginPath(); gc.arc(Math.cos(a) * 1.04, 2.95 + Math.sin(a) * 1.04, 0.32, 0, Math.PI * 2); gc.fill();
      }
    });
  };
  return [pts, paint];
}

// 旋转黑洞吸积盘立体纸涡（居中于原点，供 onStep 连续优雅旋转！）
export function makeBlackHoleDisc(radius = 2.6) {
  const pts = [];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const r = radius * (1 + 0.05 * Math.sin(a * 5));
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const paint = (P) => {
    P.gradient('#2d1b2e', '#120f1e', 0.3);
    // 多层炽金橙螺旋剪纸吸积盘
    P.layer((g) => {
      g.strokeStyle = PAL.terracotta; g.lineWidth = radius * 0.24;
      g.beginPath(); g.arc(0, 0, radius * 0.82, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = PAL.higgsGold; g.lineWidth = radius * 0.16;
      g.beginPath(); g.arc(0, 0, radius * 0.62, 0.3, Math.PI * 1.85); g.stroke();
      g.strokeStyle = '#fff0b8'; g.lineWidth = radius * 0.1;
      g.beginPath(); g.arc(0, 0, radius * 0.48, 0, Math.PI * 2); g.stroke();
      // 中心黑洞事件视界
      g.fillStyle = '#111018';
      g.beginPath(); g.arc(0, 0, radius * 0.38, 0, Math.PI * 2); g.fill();
    }, PAL.higgsGold, { depth: 0.7, lip: 1.0 });
    P.glow((gc) => {
      gc.lineWidth = radius * 0.18;
      gc.beginPath(); gc.arc(0, 0, radius * 0.56, 0, Math.PI * 2); gc.stroke();
    });
  };
  return [pts, paint];
}

// ===========================================================================
// 第七卷《新世纪的乌云》：两座光之圣殿（相对论石殿 & 量子波纹殿）+ 发光量子引力星桥
// ===========================================================================
export function paintTempleWall(kind = 'relativity') {
  const isRel = kind === 'relativity';
  return (P) => {
    const { box } = P;
    const base = isRel ? '#e9dec8' : '#d5e2e8';
    const band = isRel ? PAL.brass : PAL.quantumTeal;
    const accent = isRel ? PAL.terracotta : PAL.quantumViolet;
    const glowPane = isRel ? '#ffd67a' : '#8ef0f6';
    P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.14), 0.35);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = band;
      g.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.14, box.w + 0.2, box.h * 0.12);
      g.fillStyle = accent;
      g.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.14);
    }, band, { depth: 0.65, lip: 0.9 });
    const cx = (box.x0 + box.x1) * 0.5;
    drawArchedWindow(P, cx, box.y0 + box.h * 0.25, box.w * 0.42, box.h * 0.48, { lit: true, frame: PAL.celestialDeep, pane: glowPane });
    P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 8 });
  };
}

// 横跨两座圣殿之间的“统一星桥”（弧形金青拱桥）
export function makeUnificationBridge() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -6.2, 0, 1.4, 3.3, 0.12);
    D.rect(g, 4.8, 0, 1.4, 3.3, 0.12);
    // 凌空发光星弧桥身
    g.beginPath();
    g.moveTo(-6.2, 2.8);
    g.quadraticCurveTo(0, 5.2, 6.2, 2.8);
    g.lineTo(6.2, 1.75);
    g.quadraticCurveTo(0, 3.85, -6.2, 1.75);
    g.closePath();
    g.fill();
  }, { w: 12.8, h: 4.9, name: 'star-bridge' });
  const paint = (P) => {
    P.gradient(PAL.celestial, PAL.celestialDeep, 0.3);
    P.felt(0.45);
    // 左右暖金与青蓝双色渐变呼应两座圣殿，在桥心汇聚！
    P.layer((g) => {
      const gr = g.createLinearGradient(-6, 3, 6, 3);
      gr.addColorStop(0, PAL.higgsGold);
      gr.addColorStop(0.5, '#fff4d2');
      gr.addColorStop(1, PAL.prismCyan);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(-5.8, 2.65); g.quadraticCurveTo(0, 4.9, 5.8, 2.65);
      g.lineTo(5.8, 2.05); g.quadraticCurveTo(0, 4.2, -5.8, 2.05);
      g.closePath(); g.fill();
    }, PAL.higgsGold, { depth: 0.7, lip: 1.0 });
    P.glow((gc) => {
      gc.lineWidth = 0.34;
      gc.beginPath(); gc.moveTo(-5.5, 2.4); gc.quadraticCurveTo(0, 4.55, 5.5, 2.4); gc.stroke();
    });
  };
  return [pts, paint];
}

// ===========================================================================
// 58 秒七乐章原创史诗毡槌钢琴配乐（"Light Shines Again" - 72 BPM）
// ===========================================================================
export const EPIC_SCORE = {
  bpm: 72,
  gain: 0.56,
  dry: 0.84,
  wet: 0.36,
  reverbDuration: 2.5,
  seed: 2026,
  fadeIn: 0.45,
  fadeOut: 1.8,
  bars: [
    // Vol.1 天地归一 (Dmaj7 -> A/C#)
    { beats: 4, chord: [50, 57, 62, 66], bass: [[0, 38, 0.24], [2, 45, 0.18]], melody: [[0.5, 69, 0.22], [1.5, 73, 0.24], [2.5, 74, 0.26], [3.5, 73, 0.2]] },
    { beats: 4, chord: [49, 57, 61, 64], bass: [[0, 37, 0.23], [2, 45, 0.18]], melody: [[0, 71, 0.24], [1.5, 69, 0.22], [2.5, 66, 0.24], [3.5, 69, 0.2]] },
    // Vol.2 火与秩序 (Gmaj7 -> D/F#，稳重机械节律)
    { beats: 4, chord: [43, 50, 55, 59], bass: [[0, 43, 0.25], [1, 50, 0.16], [2, 43, 0.22], [3, 47, 0.16]], melody: [[0, 67, 0.24], [1.5, 71, 0.25], [2.5, 74, 0.26], [3.5, 71, 0.2]] },
    { beats: 4, chord: [42, 50, 54, 57], bass: [[0, 42, 0.24], [2, 45, 0.19]], melody: [[0, 69, 0.24], [1, 74, 0.25], [2.5, 73, 0.24], [3.5, 69, 0.2]] },
    // Vol.3 无形之网 (Em9 -> A7sus4，流动波浪感)
    { beats: 4, chord: [40, 47, 52, 55, 59], bass: [[0, 40, 0.24], [2, 47, 0.18]], melody: [[0, 71, 0.25], [1, 74, 0.24], [2, 76, 0.27], [3, 74, 0.22]] },
    { beats: 4, chord: [45, 52, 57, 62], bass: [[0, 45, 0.25], [2, 40, 0.18]], melody: [[0, 73, 0.25], [1.5, 76, 0.27], [2.5, 74, 0.24], [3.5, 73, 0.22]] },
    // Vol.4 重塑时空 (Bm7 -> Gmaj9，暮色深沉诗意)
    { beats: 4, chord: [47, 54, 59, 62], bass: [[0, 35, 0.25], [2, 42, 0.18]], melody: [[0, 74, 0.26], [1.5, 73, 0.23], [2.5, 71, 0.25], [3.5, 69, 0.21]] },
    { beats: 4, chord: [43, 50, 54, 59], bass: [[0, 43, 0.24], [2, 38, 0.19]], melody: [[0, 66, 0.23], [1.5, 69, 0.24], [2.5, 74, 0.27], [3.5, 73, 0.21]] },
    // Vol.5 微观狂飙 (F#m7 -> Bm9，灵动跃迁)
    { beats: 4, chord: [42, 49, 54, 57], bass: [[0, 42, 0.24], [2, 49, 0.18]], melody: [[0, 73, 0.24], [0.75, 76, 0.22], [1.5, 78, 0.26], [2.5, 76, 0.23], [3.25, 73, 0.21]] },
    { beats: 4, chord: [47, 54, 57, 61], bass: [[0, 35, 0.24], [2, 42, 0.19]], melody: [[0, 74, 0.25], [1, 78, 0.27], [2.5, 76, 0.24], [3.5, 74, 0.22]] },
    // Vol.6 粒子深渊与宇宙史诗 (Gmaj7 -> A6，辽阔星海)
    { beats: 4, chord: [43, 50, 55, 59, 62], bass: [[0, 43, 0.26], [2, 50, 0.2]], melody: [[0, 79, 0.27], [1.5, 78, 0.25], [2.5, 74, 0.26], [3.5, 71, 0.22]] },
    { beats: 4, chord: [45, 52, 57, 61, 66], bass: [[0, 45, 0.26], [2, 52, 0.2]], melody: [[0, 76, 0.27], [1.5, 78, 0.26], [2.5, 81, 0.28], [3.5, 78, 0.23]] },
    // Vol.7 新世纪的乌云与统一终章 (Dmaj9 -> Dmaj9，光辉升华)
    { beats: 4, chord: [50, 57, 62, 66, 69], bass: [[0, 38, 0.27], [2, 45, 0.2]], melody: [[0, 78, 0.27], [1.5, 76, 0.24], [2.5, 74, 0.27], [3.5, 73, 0.22]] },
    { beats: 4, chord: [50, 57, 64, 66], bass: [[0, 38, 0.26], [2, 45, 0.19]], melody: [[0, 74, 0.28], [2, 78, 0.25], [3, 81, 0.24]] },
  ],
  flourishes: [
    { t: 0.8,  notes: [62, 66, 69, 74], step: 0.08, vel: 0.12, pan: -0.25 }, // Vol.1
    { t: 9.2,  notes: [59, 62, 67, 71], step: 0.08, vel: 0.12, pan: 0.25 },  // Vol.2
    { t: 17.2, notes: [64, 67, 71, 76], step: 0.075, vel: 0.13, pan: 0.25 }, // Vol.3
    { t: 25.2, notes: [59, 62, 66, 71, 74], step: 0.08, vel: 0.13, pan: -0.25 }, // Vol.4
    { t: 33.2, notes: [61, 66, 69, 73, 78], step: 0.075, vel: 0.13, pan: -0.2 }, // Vol.5
    { t: 41.2, notes: [62, 67, 71, 74, 79], step: 0.08, vel: 0.14, pan: 0.25 },  // Vol.6
    { t: 49.4, notes: [62, 66, 69, 74, 78, 81], step: 0.085, vel: 0.14, pan: 0.0 }, // Vol.7
  ],
  bells: [
    { t: 2.0,  midi: 74, vel: 0.10, pan: -0.2, dur: 2.4 },
    { t: 10.6, midi: 71, vel: 0.10, pan: 0.2, dur: 2.4 },
    { t: 18.6, midi: 76, vel: 0.11, pan: 0.2, dur: 2.5 },
    { t: 26.6, midi: 74, vel: 0.11, pan: -0.2, dur: 2.6 },
    { t: 34.6, midi: 78, vel: 0.11, pan: -0.2, dur: 2.6 },
    { t: 42.6, midi: 79, vel: 0.12, pan: 0.2, dur: 2.8 },
    { t: 50.8, midi: 81, vel: 0.12, pan: 0.0, dur: 3.2 },
    { t: 55.2, midi: 74, vel: 0.11, pan: 0.0, dur: 3.0 },
  ],
};
