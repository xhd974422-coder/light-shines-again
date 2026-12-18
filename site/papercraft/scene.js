/*
 * DSH 物理学史典藏馆 · 星海漫步：26 回手工立体书交互漫游世界
 * - 零底部条幅：纯净移轴微距立体书体验
 * - 专属 3D 零穿模纸艺“小读者”：支持 WASD / 方向键 与 鼠标点击地面行走
 * - 全书 26 回（序幕 + 第 1–25 回），每一回拥有专属手工立体书地标、编号书牌与书页入口圆盘
 * - 走近立体书自动按折痕弹性展开，步入书页圆盘停留片刻（或按 Enter / 点击）即直达典藏馆该回正文
 */

import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, prismFold, boxFold, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { FeltPianoPlayer } from 'papercraft/lib/paper-music.js';
import { createHarness, MOODS } from './harness.js';
import {
  PAL,
  paintObservatoryWall, paintObservatoryRoof, paintCopperDome,
  makeMuralQuadrant, makeArmillarySphere, paintPisaWall, makeInclinedPlane,
  makeAppleTree, makePrismDesk,
  paintFactoryFront, paintFactoryGable, paintSlateRoof,
  makeSteamBoiler, makeBrassFlywheel, makeJouleApparatus, makeEntropyMonument,
  paintRoyalInstFront, paintRoyalInstGable, paintCopperRoof,
  makeFaradayCoil, makeMaxwellWave, makeLightningKite,
  makeCypress, makeOliveTree, makeLanternPost, makeBush, makeLowWall,
  makeRock, makeBookStack, makeHillLayer, makePlanetDisc,
} from './pieces-classic.js';
import {
  EPIC_SCORE,
  paintBernClockWall, paintClockSpireRoof, makeEclipseArch, makeMichelsonTable,
  paintSolvayWall, paintQuantumDome, makeBohrAtom, makeDoubleSlit, makeSchrodingerBox,
  makeColliderArch, makeWebbTelescope, makeBlackHoleDisc,
  paintTempleWall, makeUnificationBridge,
} from './pieces-modern.js';
import {
  createReaderHero, makeChapterBookSign,
  makeGreekWell, makeActionBridge, makeTimeArrowGate, makeAragoScreen,
  makePlanckFurnace, makeWavePacketPavilion, makeHiggsHat, makeHornAntenna, makeLigoStation,
} from './pieces-reader.js';
import { createStorySystem } from './story-engine.js';

const Q = new URLSearchParams(location.search);
const IS_CAPTURE = Q.has('capture');

// ---------------------------------------------------------------------------
// 1. 全书 26 回立体书驿站坐标与典藏馆真实章节元数据（5 排蛇形星图大道）
// ---------------------------------------------------------------------------
const CHAPTERS = [
  // Row 1 (z ~ 18, 左 -> 右)：序幕 + 第一卷
  { id: '00', label: '序幕',  vol: '序幕 · 仰望星空', color: '#ba5a3c', mood: 'day',       x: -42, z:  18, title: '仰望星空——在物理还叫“哲学”的年代', hook: '掉进干井的老头、统治两千年的常识，与浴缸里的狂奔' },
  { id: '01', label: '第1回', vol: '第一卷 · 天地归一', color: '#ba5a3c', mood: 'day',     x: -24, z:  16, title: '哥白尼的临终之书与第谷的黄金鼻子', hook: '病榻上的临终之书，与在汶岛观星堡测星二十年的丹麦贵族' },
  { id: '02', label: '第2回', vol: '第一卷 · 天地归一', color: '#ba5a3c', mood: 'day',     x:  -6, z:  18, title: '火星轨道上的十年苦战——开普勒', hook: '算坏九百页草稿，只为死磕那抹不掉的“八角分”误差' },
  { id: '03', label: '第3回', vol: '第一卷 · 天地归一', color: '#ba5a3c', mood: 'day',     x:  12, z:  16, title: '望远镜与斜面——伽利略的“常识爆破”', hook: '在比萨与斜面上滚落黄铜球，把两千年旧常识炸成粉末' },
  { id: '04', label: '第4回', vol: '第一卷 · 天地归一', color: '#ba5a3c', mood: 'day',     x:  30, z:  18, title: '瘟疫中的奇迹年——牛顿如何给宇宙立法', hook: '伍尔索普苹果树与三棱镜，把苹果与明月锁进同一条方程' },
  { id: '05', label: '第5回', vol: '第一卷 · 天地归一', color: '#ba5a3c', mood: 'day',     x:  46, z:  10, title: '从“力”到“路径”——经典力学的终极美学', hook: '甩开繁琐受力分析，用最小作用量路径重写宇宙' },

  // Row 2 (z ~ -8, 右 -> 左)：第二卷 + 第三卷前半
  { id: '06', label: '第6回', vol: '第二卷 · 火与秩序', color: '#a64d36', mood: 'day',     x:  40, z:  -8, title: '蒸汽机里的秘密与早逝的天才——瓦特与卡诺', hook: '旋转的黄铜大飞轮与三十六岁天才划下的效率天花板' },
  { id: '07', label: '第7回', vol: '第二卷 · 火与秩序', color: '#a64d36', mood: 'day',     x:  22, z:  -6, title: '蜜月里的温度计——能量守恒的诞生', hook: '焦耳热功当量搅拌筒，称出机械功与热量的精确汇率' },
  { id: '08', label: '第8回', vol: '第二卷 · 火与秩序', color: '#a64d36', mood: 'golden',  x:   4, z:  -8, title: '时间之箭与宇宙热寂——熵增定律', hook: '账本平了，时间却绝不回头——令十九世纪战栗的“熵”' },
  { id: '09', label: '第9回', vol: '第二卷 · 火与秩序', color: '#a64d36', mood: 'golden',  x: -14, z:  -6, title: '一个人的战争——玻尔兹曼与墓碑公式', hook: '把一行微观概率公式 S = k·lnW 永远刻上维也纳墓碑' },
  { id: '10', label: '第10回', vol: '第三卷 · 无形之网', color: '#4b847a', mood: 'golden', x: -32, z:  -8, title: '光的百年公案——微粒还是波？', hook: '菲涅耳衍射圆影正中心，亮起那颗惊世骇俗的“泊松白点”' },
  { id: '11', label: '第11回', vol: '第三卷 · 无形之网', color: '#4b847a', mood: 'golden', x: -46, z: -18, title: '引雷电下凡，让磁针偏转', hook: '雷雨里的丝绸风筝与讲台上猛然一抖的指南针' },

  // Row 3 (z ~ -34, 左 -> 右)：第三卷后半 + 第四卷 + 第五卷首回
  { id: '12', label: '第12回', vol: '第三卷 · 无形之网', color: '#4b847a', mood: 'golden', x: -36, z: -34, title: '装订工的逆袭——法拉第与“场”的觉醒', hook: '用一只软铁绕线环拧开电气时代，用铁屑画出宇宙之场' },
  { id: '13', label: '第13回', vol: '第三卷 · 无形之网', color: '#4b847a', mood: 'golden', x: -18, z: -32, title: '四行方程定乾坤——麦克斯韦织出光之网', hook: '正交奔涌的电场与磁场之浪，原来就是光本身' },
  { id: '14', label: '第14回', vol: '第四卷 · 重塑时空', color: '#2c4268', mood: 'dusk',   x:   0, z: -34, title: '最伟大的“失败实验”——以太失踪案', hook: '迈克耳孙水银槽光学干涉转盘，测出震撼物理界的零结果' },
  { id: '15', label: '第15回', vol: '第四卷 · 重塑时空', color: '#2c4268', mood: 'dusk',   x:  18, z: -32, title: '专利局的奇迹年——时间不再绝对', hook: '凝望伯尔尼大钟楼，二十六岁职员劈开四维时空与质能方程' },
  { id: '16', label: '第16回', vol: '第四卷 · 重塑时空', color: '#2c4268', mood: 'dusk',   x:  36, z: -34, title: '人生最快乐的思想——把引力变成时空弯曲', hook: '1919 年日全食星光弯折，见证弯曲时空的几何交响' },
  { id: '17', label: '第17回', vol: '第五卷 · 微观狂飙', color: '#6b5b95', mood: 'dusk',   x:  46, z: -46, title: '绝望中的孤注一掷——普朗克劈开能量子', hook: '一只烧红的黑体炉，逼出让能量从此离散的一小步' },

  // Row 4 (z ~ -62, 右 -> 左)：第五卷后半 + 第六卷前半
  { id: '18', label: '第18回', vol: '第五卷 · 微观狂飙', color: '#6b5b95', mood: 'dusk',      x:  34, z: -62, title: '原子内部的太阳系与“拼凑奇迹”', hook: '卢瑟福轰出原子核，玻尔凭量子跃迁破译氢光谱密码' },
  { id: '19', label: '第19回', vol: '第五卷 · 微观狂飙', color: '#6b5b95', mood: 'starlight', x:  16, z: -60, title: '1925—1927 群星闪耀时', hook: '矩阵力学与薛定谔波函数，三年重写微观世界的语法' },
  { id: '20', label: '第20回', vol: '第五卷 · 微观狂飙', color: '#6b5b95', mood: 'starlight', x:  -2, z: -62, title: '上帝掷骰子吗？——世纪大辩论', hook: '索尔维会议交锋与半开箱盖的薛定谔之猫' },
  { id: '21', label: '第21回', vol: '第六卷 · 粒子与宇宙', color: '#2c4268', mood: 'starlight', x: -20, z: -60, title: '对称性的终极密码——诺特、杨-米尔斯与希格斯', hook: '墨西哥帽势能谷底，沉睡四十八年的希格斯玻色子现身' },
  { id: '22', label: '第22回', vol: '第六卷 · 粒子与宇宙', color: '#2c4268', mood: 'starlight', x: -38, z: -62, title: '镜子里的世界不对称——夸克与标准模型', hook: '大型强子对撞机深处，17 种基本粒子拼出标准模型' },

  // Row 5 (z ~ -88, 左 -> 右)：第六卷后半 + 第七卷终章
  { id: '23', label: '第23回', vol: '第六卷 · 粒子与宇宙', color: '#2c4268', mood: 'starlight', x: -28, z: -86, title: '膨胀的星海与创世余晖', hook: '韦布六角金镜望向星海深处，号角天线听见 3K 创世余温' },
  { id: '24', label: '第24回', vol: '第六卷 · 粒子与宇宙', color: '#2c4268', mood: 'starlight', x:  -6, z: -88, title: '黑洞、引力波与宇宙的暗面', hook: 'LIGO 听见双黑洞并合的时空啾声，凝望炽金吸积盘' },
  { id: '25', label: '第25回', vol: '第七卷 · 新世纪的乌云', color: '#cf9d44', mood: 'starlight', x:  20, z: -86, title: '两座圣殿的裂痕与下一场革命', hook: '相对论与量子力学两座圣殿隔谷相望，凌空星桥指向破晓' },
];

const EPIC_MOODS = {
  golden: {
    ...MOODS.golden,
    key: '#ffd098', ki: 3.3, fill: '#b5bfd8', fi: 0.85,
    leak: '#8f5232', glow: 0.65, lamp: 2.5,
    post: { ...MOODS.golden.post, exposure: 0.86, haze: '#dec08e', hazeStart: 34, hazeEnd: 96, hazeAmount: 0.30 },
  },
  dusk: {
    ...MOODS.dusk,
    key: '#ffbe8a', ki: 2.75, dir: [-0.84, 0.46, 0.52],
    fill: '#6c79b5', fi: 1.2,
    sky: '#9ba8d8', skyG: '#4b5075', si: 0.95,
    leak: '#4b528c', glow: 1.35, lamp: 5.5,
    post: {
      exposure: 0.98, tint: [1.01, 0.98, 1.02], saturation: 0.98,
      haze: '#5c6b96', hazeStart: 28, hazeEnd: 90, hazeAmount: 0.42,
      vignette: 0.10, vignetteColor: '#161b36', shadowTint: '#1c244d',
    },
  },
  starlight: {
    key: '#b8ccff', ki: 1.55, dir: [-0.78, 0.62, 0.52],
    fill: '#6680cc', fi: 0.68,
    sky: '#3652b0', skyG: '#1f2644', si: 0.78,
    leak: '#243484', wrap: 0.4, glow: 1.55, lamp: 6.2,
    post: {
      exposure: 0.90, tint: [0.97, 0.98, 1.04], saturation: 1.15,
      haze: '#162352', hazeStart: 22, hazeEnd: 78, hazeAmount: 0.68,
      vignette: 0.13, vignetteColor: '#0b1028', shadowTint: '#141e4c', shadowLift: 0.03,
    },
  },
};

// 小读者从“序幕”与“第1回”交界处的星轨大道出发（视野正好囊括序幕神庙与第谷观星堡！）
const START_POS = [-33.5, 20.5];

const H = createHarness({
  ground: PAL.ground,
  stock: '#f7f0e0',
  view: { pitch: 46, dist: 50, target: [-30, 2.0, 15], fov: 26, follow: [-3.5, -6.5] },
  bounds: { x0: -68, x1: 68, z0: -116, z1: 38 },
  walkArea: { x0: -56, x1: 56, z0: -98, z1: 28 },
  moods: EPIC_MOODS,
  play: true,         // 原生开启小人行走 + 丝滑镜头跟随 + 障碍物视线避让 + 柔和纸艺脚步声！
  autoOpen: true,
  roam: true,
  crossTurn: 36,
  subject: START_POS,
  lens: { focusBand: 0.34, ramp: 0.28, maxBlur: 17, exposure: 0.80, greenDesat: 0.12 },
});

const { THREE } = H;
const rnd = P2.rng(2626);
const popup = (pts, paint, o = {}) => H.popup(pts, paint, o);

// ---------------------------------------------------------------------------
// 2. 印刷 26 回蛇形星图大道与每回专属“书页传送圆印”
// ---------------------------------------------------------------------------
const ROAD_CTRL = [
  [-52, 22], ...CHAPTERS.map((c) => [c.x, c.z + 2.2]), [34, -86],
];
const ROAD_PTS = P2.pathLine(ROAD_CTRL, { step: 0.85 }).pts;
const roadDist = (x, z) => {
  let d = 1e9;
  for (let i = 0; i < ROAD_PTS.length; i += 2) {
    const dd = Math.hypot(x - ROAD_PTS[i][0], z - ROAD_PTS[i][1]);
    if (dd < d) d = dd;
  }
  return d;
};

function ovalPts(cx, cz, rx, rz, n = 32, wobble = 0.08) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const w = 1 + wobble * Math.sin(a * 3 + 0.7) + wobble * 0.5 * Math.cos(a * 5);
    return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w];
  });
}

H.printGround(({ g, ppu, X, Z, rnd: gr, washes, torn, bandOf, drifts }) => {
  washes([PAL.washA, PAL.washB, PAL.washA, PAL.washCool, PAL.washB]);

  // 七大卷时代色调草坪与石坪底区
  torn(ovalPts(30, 16, 13, 9, 32, 0.1), P2.rgba(PAL.orchard, 0.65));          // 牛顿苹果园
  torn(ovalPts(28, -8, 22, 10, 36, 0.08), P2.rgba(PAL.industrialGround, 0.82)); // 热力学工业坪
  torn(ovalPts(-26, -30, 20, 12, 36, 0.08), P2.rgba(PAL.plaza, 0.85));         // 电磁皇家广场
  torn(ovalPts(18, -33, 24, 10, 36, 0.07), P2.rgba('#ded9cc', 0.86));          // 相对论广场
  torn(ovalPts(16, -61, 24, 11, 36, 0.07), P2.rgba('#d7dde2', 0.84));          // 量子力学广场
  torn(ovalPts(-20, -74, 24, 16, 38, 0.07), P2.rgba(PAL.cosmicFloor, 0.86));   // 粒子与宇宙区
  torn(ovalPts(20, -86, 17, 11, 38, 0.07), P2.rgba('#d8d5dd', 0.88));          // 第七卷终章广场

  // 蜿蜒串起全书 26 回的羊皮纸星轨大道
  torn(bandOf(ROAD_PTS, 1.9), PAL.path);
  torn(bandOf(ROAD_PTS, 0.95), P2.rgba('#fbf4e4', 0.55), 'rgba(255,250,235,0)');

  // 特色科学地面纹理：第 2 回开普勒椭圆星轨、第 16 回爱因斯坦弯曲时空网格、第 22 回 LHC 对撞圆环
  {
    g.save(); g.translate(X(-6), Z(18));
    g.strokeStyle = P2.rgba(PAL.brass, 0.78); g.lineWidth = 0.14 * ppu; g.setLineDash([0.45 * ppu, 0.3 * ppu]);
    g.beginPath(); g.ellipse(0.4 * ppu, 0, 5.2 * ppu, 3.6 * ppu, -0.15, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]); g.restore();
  }
  {
    g.save(); g.translate(X(36), Z(-34));
    g.strokeStyle = P2.rgba(PAL.celestial, 0.5); g.lineWidth = 0.1 * ppu;
    const warp = (u, v) => { const r = Math.hypot(u, v), k = 1 - 0.32 * Math.exp(-(r * r) / 18); return [u * k * ppu, (v * k + 1.0 * Math.exp(-(r * r) / 14)) * ppu]; };
    for (let u = -6; u <= 6; u += 1.5) {
      g.beginPath(); for (let v = -4.5; v <= 4.5; v += 0.45) { const [px, pz] = warp(u, v); if (v === -4.5) g.moveTo(px, pz); else g.lineTo(px, pz); } g.stroke();
    }
    for (let v = -4.5; v <= 4.5; v += 1.5) {
      g.beginPath(); for (let u = -6; u <= 6; u += 0.45) { const [px, pz] = warp(u, v); if (u === -6) g.moveTo(px, pz); else g.lineTo(px, pz); } g.stroke();
    }
    g.restore();
  }
  {
    g.save(); g.translate(X(-38), Z(-62));
    g.strokeStyle = P2.rgba(PAL.celestial, 0.6); g.lineWidth = 0.36 * ppu;
    g.beginPath(); g.arc(0, 0, 6.2 * ppu, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = P2.rgba(PAL.higgsGold, 0.8); g.lineWidth = 0.12 * ppu; g.setLineDash([0.5 * ppu, 0.3 * ppu]);
    g.beginPath(); g.arc(0, 0, 6.2 * ppu, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.restore();
  }

  // 为全部 26 回每一回正前方印制一枚优雅的“立体书传送圆印”（小人踏入即翻开正文！）
  for (const ch of CHAPTERS) {
    const px = X(ch.x), pz = Z(ch.z + 2.2);
    g.save(); g.translate(px, pz);
    g.fillStyle = P2.rgba('#f7efdd', 0.86);
    g.beginPath(); g.arc(0, 0, 2.15 * ppu, 0, Math.PI * 2); g.fill();
    g.strokeStyle = P2.rgba(ch.color, 0.82); g.lineWidth = 0.16 * ppu;
    g.beginPath(); g.arc(0, 0, 2.05 * ppu, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = P2.rgba(PAL.brass, 0.72); g.lineWidth = 0.08 * ppu; g.setLineDash([0.28 * ppu, 0.22 * ppu]);
    g.beginPath(); g.arc(0, 0, 1.55 * ppu, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
    // 中心小书本星芒徽记
    g.fillStyle = P2.rgba(ch.color, 0.55);
    g.beginPath(); g.arc(0, 0, 0.42 * ppu, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // 柔和自然草丝与星点
  drifts((x, y) => {
    if (gr() < 0.76) {
      g.strokeStyle = P2.rgba(gr() < 0.5 ? '#6d7c52' : '#8d9966', 0.58); g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (gr() - 0.5) * 2.5, y - 4.0 - gr() * 4.0); g.stroke();
    } else {
      g.fillStyle = gr() < 0.6 ? '#f8efd8' : PAL.brass;
      g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill();
    }
  }, { n: 10500 });
});

// ---------------------------------------------------------------------------
// 3. 搭建 26 回专属手工立体书驿站 + 共享环境群落 + 动态机械微动
// ---------------------------------------------------------------------------
const keepOut = [];
const mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => (
  roadDist(x, z) > 2.3 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m)
);

const movers = { armillary: null, flywheel: null, rampBall: null, bohrAtom: null, blackHole: null, starCore: null, mars: null };
const smokePoints = [];

// 辅助：给每一回放一块醒目的立体书编号路牌（序幕 / 第1回 … 第25回）
for (const ch of CHAPTERS) {
  mark(ch.x, ch.z - 2.6, 5.2); // 保护每回主体建筑区不被杂树遮挡
  mark(ch.x, ch.z + 2.2, 3.0); // 保护入口圆盘可自由行走
  const [sPts, sPaint] = makeChapterBookSign(ch.label, ch.color);
  const hs = popup(sPts, sPaint, { x: ch.x + 3.4, z: ch.z + 0.6, yaw: -0.15, scale: 0.92, solid: 0.7 });
  H.glowing(hs.group);
}

// 逐一安放 26 回各自的灵魂立体书地标（全部带碰撞 solid，小人自然绕行绝不穿建筑！）
const buildStation = (id, fn) => { const ch = CHAPTERS.find((c) => c.id === id); fn(ch.x, ch.z - 3.0, ch); };

// 00 序幕：米利都古希腊观星神庙与枯井
buildStation('00', (x, z) => {
  const [pts, paint] = makeGreekWell();
  const h = popup(pts, paint, { x, z, scale: 1.08, solid: 2.2 });
  H.glowing(h.group);
});

// 01 第1回：哥白尼与第谷八角观星堡 + 铜绿穹顶 + 自转黄铜浑仪
buildStation('01', (x, z) => {
  const tower = prismFold(P2.shape.ngon(8, 2.7), {
    paper: H.paper, h: 5.0, roof: 'flat', center: true, seed: 101,
    paints: { wall: Array.from({ length: 8 }, (_, i) => paintObservatoryWall(i)), roof: paintObservatoryRoof },
    print: H.cardOpts(x, z),
  });
  H.glowing(tower);
  const ht = popup(null, null, { node: tower, height: 5.0, x, z, level: true, solid: 2.9 });
  H.dome(0, 0, { r: 2.05, h: 2.3, n: 5, paint: paintCopperDome, parent: tower.userData.top, order: ht.order + 0.5 });
  const [aPts, aPaint] = makeArmillarySphere(0.58);
  const ha = popup(aPts, aPaint, { parent: tower.userData.top, x: 0, z: 0, cross: true, yaw: 0.35, order: ht.order + 0.9 });
  ha.group.position.y = 2.05; H.glowing(ha.group); movers.armillary = ha.group;
  H.lamp(x, 3.0, z + 3.4, 0.9);
});

// 02 第2回：开普勒火星椭圆星盘 + 巨型墙象限仪 + 绕行火星立标
buildStation('02', (x, z) => {
  const [qPts, qPaint] = makeMuralQuadrant();
  popup(qPts, qPaint, { x: x - 1.6, z, yaw: 0.22, scale: 1.05, solid: 1.6 });
  const [sPts, sPaint] = makeArmillarySphere(0.8);
  const hs = popup(sPts, sPaint, { x: x + 1.8, z: z + 0.8, cross: true, solid: 1.0 });
  H.glowing(hs.group);
  const [mPts, mPaint] = makePlanetDisc(0.45, PAL.terracotta, PAL.brassLight, { pin: true });
  const mCard = makeCard(mPts, { paint: mPaint, paper: H.paper, thickness: 0.06, edgeWidth: 0.04, pxPerUnit: 56, seed: 102, back: 'mirror', folds: ['bottom'] });
  H.glowing(mCard);
  const mp = new THREE.Group(); mp.position.set(x, 0.04, z + 3.0); mp.add(mCard); H.scene.add(mp);
  movers.mars = { node: mp, cx: x, cz: z + 3.0 };
});

// 03 第3回：伽利略比萨斜塔 + 匀加速滚球斜面
buildStation('03', (x, z) => {
  const pisa = prismFold(P2.shape.ngon(10, 1.7), {
    paper: H.paper, h: 7.0, roof: 'flat', center: true, seed: 103,
    paints: { wall: Array.from({ length: 10 }, (_, i) => paintPisaWall(i)), roof: paintObservatoryRoof },
    print: H.cardOpts(x - 2.0, z - 0.6),
  });
  const wrap = new THREE.Group(); pisa.rotation.z = -0.115; wrap.add(pisa);
  wrap.userData.follow = (p) => pisa.userData.follow(p);
  const hp = popup(null, null, { node: wrap, height: 7.2, x: x - 2.0, z: z - 0.6, level: true, solid: 2.1 });
  H.dome(0, 0, { r: 1.15, h: 1.3, n: 4, paint: paintCopperDome, parent: pisa.userData.top, order: hp.order + 0.5 });

  const [rPts, rPaint] = makeInclinedPlane();
  const hr = popup(rPts, rPaint, { x: x + 1.8, z: z + 1.2, yaw: 0.12, scale: 0.82, solid: 1.8 });
  const [bPts, bPaint] = makePlanetDisc(0.26, PAL.brass, PAL.cream);
  const ball = makeCard(bPts, { paint: bPaint, paper: H.paper, thickness: 0.05, edgeWidth: 0.03, pxPerUnit: 56, seed: 133, back: 'mirror', folds: [] });
  hr.group.children[0].add(ball); movers.rampBall = ball;
});

// 04 第4回：牛顿双交叉红苹果大树 + 三棱镜七彩光谱桌
buildStation('04', (x, z) => {
  const [atPts, atPaint] = makeAppleTree(rnd, 0.92);
  const atMats = H.printed(atPts, atPaint);
  popup(atPts, null, { x: x - 1.5, z: z - 0.4, cross: true, yaw: 0.3, sway: 0.5, materials: atMats, solid: 1.4 });
  popup(atPts, null, { x: x - 1.5, z: z - 0.4, cross: true, yaw: 0.3 + Math.PI / 4, sway: 0.5, materials: atMats });
  const [prPts, prPaint] = makePrismDesk();
  const hpr = popup(prPts, prPaint, { x: x + 2.0, z: z + 1.0, yaw: -0.15, scale: 0.9, solid: 1.5 });
  H.glowing(hpr.group);
});

// 05 第5回：拉格朗日与哈密顿“最小作用量”路径拱桥
buildStation('05', (x, z) => {
  const [pts, paint] = makeActionBridge();
  popup(pts, paint, { x, z, yaw: -0.18, scale: 1.05, solid: 2.0 });
});

// 06 第6回：瓦特红砖厂房 + 旋转黄铜大飞轮蒸汽机
buildStation('06', (x, z) => {
  const fac = boxFold({
    paper: H.paper, w: 6.0, d: 4.0, wallH: 3.6, roofH: 2.0, seed: 206,
    paints: { front: paintFactoryFront, gable: paintFactoryGable, roof: paintSlateRoof },
    print: H.cardOpts(x + 1.2, z - 1.2),
  });
  H.glowing(fac);
  popup(null, null, { node: fac, height: 5.6, x: x + 1.2, z: z - 1.2, yaw: -0.12, level: true, solid: 3.0 });
  smokePoints.push([x + 2.4, 5.9, z - 1.4]);
  const [sbPts, sbPaint] = makeSteamBoiler();
  const hb = popup(sbPts, sbPaint, { x: x - 2.4, z: z + 1.2, yaw: 0.12, scale: 0.92, solid: 2.0 });
  H.glowing(hb.group);
  const [fwPts, fwPaint] = makeBrassFlywheel(1.85);
  const fwCard = makeCard(fwPts, { paint: fwPaint, paper: H.paper, thickness: 0.08, edgeWidth: 0.04, pxPerUnit: 56, seed: 207, back: 'mirror', folds: [] });
  const fwSpin = new THREE.Group(); fwSpin.add(fwCard); fwSpin.position.set(1.9, 1.9, 0.3);
  hb.group.children[0].add(fwSpin); movers.flywheel = fwSpin;
  H.lamp(x, 3.0, z + 3.0, 0.9);
});

// 07 第7回：焦耳热功当量搅拌装置
buildStation('07', (x, z) => {
  const [pts, paint] = makeJouleApparatus();
  popup(pts, paint, { x, z, scale: 1.12, solid: 1.9 });
});

// 08 第8回：时间之箭与热寂沙漏拱门
buildStation('08', (x, z) => {
  const [pts, paint] = makeTimeArrowGate();
  const h = popup(pts, paint, { x, z, scale: 1.08, solid: 1.9 });
  H.glowing(h.group);
});

// 09 第9回：玻尔兹曼墓碑公式 S = k·lnW
buildStation('09', (x, z) => {
  const [pts, paint] = makeEntropyMonument();
  popup(pts, paint, { x, z, scale: 1.15, solid: 1.7 });
});

// 10 第10回：菲涅耳与泊松亮斑光学屏
buildStation('10', (x, z) => {
  const [pts, paint] = makeAragoScreen();
  const h = popup(pts, paint, { x, z, scale: 1.08, solid: 1.8 });
  H.glowing(h.group);
});

// 11 第11回：富兰克林雷电风筝塔
buildStation('11', (x, z) => {
  const [pts, paint] = makeLightningKite();
  const h = popup(pts, paint, { x, z, scale: 1.12, solid: 1.5 });
  H.glowing(h.group);
});

// 12 第12回：法拉第皇家研究院与巨型黄铜电磁铁环
buildStation('12', (x, z) => {
  const hall = boxFold({
    paper: H.paper, w: 6.2, d: 4.0, wallH: 3.8, roofH: 2.0, seed: 312,
    paints: { front: paintRoyalInstFront, gable: paintRoyalInstGable, roof: paintCopperRoof },
    print: H.cardOpts(x - 1.4, z - 1.2),
  });
  H.glowing(hall);
  popup(null, null, { node: hall, height: 5.8, x: x - 1.4, z: z - 1.2, level: true, solid: 3.0 });
  const [fcPts, fcPaint] = makeFaradayCoil();
  const hfc = popup(fcPts, fcPaint, { x: x + 2.4, z: z + 1.0, cross: true, yaw: 0.35, scale: 0.92, solid: 1.8 });
  H.glowing(hfc.group);
  H.lamp(x, 3.0, z + 3.0, 0.9);
});

// 13 第13回：麦克斯韦红蓝正交电磁波立体纸浪
buildStation('13', (x, z) => {
  const [ePts, ePaint] = makeMaxwellWave(false);
  const [bPts, bPaint] = makeMaxwellWave(true);
  const hw = popup(ePts, ePaint, { x, z, cross: 'full', yaw: -0.72, scale: 1.12, second: { pts: bPts, paint: bPaint }, solid: 2.2 });
  H.glowing(hw.group);
});

// 14 第14回：迈克耳孙—莫雷光学干涉转盘
buildStation('14', (x, z) => {
  const [pts, paint] = makeMichelsonTable();
  const h = popup(pts, paint, { x, z, scale: 1.12, solid: 2.0 });
  H.glowing(h.group);
});

// 15 第15回：爱因斯坦伯尔尼专利局发光大钟楼
buildStation('15', (x, z) => {
  const sq = [[-1.9, 1.9], [1.9, 1.9], [1.9, -1.9], [-1.9, -1.9]];
  const ct = prismFold(sq, {
    paper: H.paper, h: 6.8, roof: 'pyramid', roofH: 3.0, center: true, seed: 415,
    paints: { wall: [0, 1, 2, 3].map((i) => paintBernClockWall(i)), roof: paintClockSpireRoof },
    print: H.cardOpts(x, z),
  });
  H.glowing(ct);
  popup(null, null, { node: ct, height: 9.8, x, z, yaw: 0.1, level: true, solid: 2.4 });
  H.lamp(x, 3.4, z + 3.2, 0.95);
});

// 16 第16回：广义相对论 1919 爱丁顿日食星光弯折仪
buildStation('16', (x, z) => {
  const [pts, paint] = makeEclipseArch();
  const h = popup(pts, paint, { x, z, scale: 1.1, solid: 2.0 });
  H.glowing(h.group);
});

// 17 第17回：普朗克黑体辐射熔炉与量子阶梯
buildStation('17', (x, z) => {
  const [pts, paint] = makePlanckFurnace();
  const h = popup(pts, paint, { x, z, scale: 1.1, solid: 1.9 });
  H.glowing(h.group);
});

// 18 第18回：卢瑟福与玻尔三层立体原子轨道塔
buildStation('18', (x, z) => {
  const [pts, paint] = makeBohrAtom(1.12);
  const h = popup(pts, paint, { x, z, cross: true, yaw: 0.35, solid: 2.0 });
  H.glowing(h.group); movers.bohrAtom = h.group;
  H.lamp(x, 3.2, z + 3.0, 0.95);
});

// 19 第19回：1925–1927 群星闪耀驻波与双缝屏
buildStation('19', (x, z) => {
  const [wpPts, wpPaint] = makeWavePacketPavilion();
  const h1 = popup(wpPts, wpPaint, { x: x - 1.4, z: z - 0.5, scale: 1.0, solid: 1.8 });
  H.glowing(h1.group);
  const [dsPts, dsPaint] = makeDoubleSlit();
  const h2 = popup(dsPts, dsPaint, { x: x + 2.4, z: z + 0.8, yaw: -0.22, scale: 0.8, solid: 1.4 });
  H.glowing(h2.group);
});

// 20 第20回：哥本哈根索尔维圆殿 + 薛定谔猫箱
buildStation('20', (x, z) => {
  const sol = prismFold(P2.shape.ngon(8, 2.7), {
    paper: H.paper, h: 4.6, roof: 'flat', center: true, seed: 520,
    paints: { wall: Array.from({ length: 8 }, (_, i) => paintSolvayWall(i)), roof: paintObservatoryRoof },
    print: H.cardOpts(x - 1.2, z - 0.8),
  });
  H.glowing(sol);
  const hs = popup(null, null, { node: sol, height: 4.6, x: x - 1.2, z: z - 0.8, level: true, solid: 2.8 });
  H.dome(0, 0, { r: 2.1, h: 2.3, n: 5, paint: paintQuantumDome, parent: sol.userData.top, order: hs.order + 0.5 });
  const [catPts, catPaint] = makeSchrodingerBox();
  const hc = popup(catPts, catPaint, { x: x + 2.8, z: z + 1.0, yaw: -0.18, scale: 0.96, solid: 1.4 });
  H.glowing(hc.group);
});

// 21 第21回：希格斯场“墨西哥帽”势能纸雕
buildStation('21', (x, z) => {
  const [pts, paint] = makeHiggsHat();
  const h = popup(pts, paint, { x, z, scale: 1.12, solid: 1.9 });
  H.glowing(h.group);
});

// 22 第22回：CERN 大型强子对撞机花瓣探测拱门
buildStation('22', (x, z) => {
  const [pts, paint] = makeColliderArch();
  const h = popup(pts, paint, { x, z, scale: 1.05, solid: 2.6 });
  H.glowing(h.group);
  H.lamp(x, 3.4, z + 3.0, 1.0);
});

// 23 第23回：韦布六角黄金蜂巢望远镜 + 3K 创世余晖号角天线
buildStation('23', (x, z) => {
  const [jwPts, jwPaint] = makeWebbTelescope();
  const h1 = popup(jwPts, jwPaint, { x: x - 1.6, z: z - 0.4, yaw: 0.16, scale: 0.95, solid: 2.2 });
  H.glowing(h1.group);
  const [hnPts, hnPaint] = makeHornAntenna();
  const h2 = popup(hnPts, hnPaint, { x: x + 2.6, z: z + 0.8, yaw: -0.2, scale: 0.9, solid: 1.6 });
  H.glowing(h2.group);
});

// 24 第24回：LIGO 引力波干涉站 + 旋转炽金黑洞吸积盘
buildStation('24', (x, z) => {
  const [lgPts, lgPaint] = makeLigoStation();
  const h1 = popup(lgPts, lgPaint, { x: x + 2.4, z: z + 0.6, yaw: -0.16, scale: 0.92, solid: 1.8 });
  H.glowing(h1.group);

  const [bhPts, bhPaint] = makeBlackHoleDisc(2.35);
  const bhCard = makeCard(bhPts, { paint: bhPaint, paper: H.paper, thickness: 0.08, edgeWidth: 0.05, pxPerUnit: 56, seed: 624, back: 'mirror', folds: [] });
  H.glowing(bhCard);
  const bhPiv = new THREE.Group(); bhPiv.add(bhCard); bhPiv.position.set(0, 2.85, 0);
  const ped = makeCard([[-1.2, 0], [1.2, 0], [0.65, 1.4], [-0.65, 1.4]], {
    paint: (P) => { P.gradient(PAL.celestial, PAL.celestialDeep, 0.3); },
    paper: H.paper, thickness: 0.08, edgeWidth: 0.04, pxPerUnit: 48, seed: 625, back: 'kraft', folds: ['bottom'],
  });
  const bhNode = new THREE.Group(); bhNode.add(ped, bhPiv);
  popup(null, null, { node: bhNode, height: 5.2, x: x - 2.2, z: z - 0.4, yaw: 0.18, solid: 2.0 });
  movers.blackHole = bhPiv;
});

// 25 第25回：第七卷巅峰——相对论圣殿 + 量子波纹殿 + 凌空统一星桥与自转星核
buildStation('25', (x, z) => {
  const relT = prismFold(P2.shape.ngon(8, 2.7), {
    paper: H.paper, h: 5.6, roof: 'flat', center: true, seed: 725,
    paints: { wall: paintTempleWall('relativity'), roof: paintObservatoryRoof }, print: H.cardOpts(x - 6.8, z - 1.2),
  });
  H.glowing(relT);
  const hRel = popup(null, null, { node: relT, height: 5.6, x: x - 6.8, z: z - 1.2, level: true, solid: 2.9 });
  H.dome(0, 0, { r: 2.05, h: 2.3, n: 5, paint: paintCopperDome, parent: relT.userData.top, order: hRel.order + 0.5 });

  const qmT = prismFold(P2.shape.ngon(8, 2.7), {
    paper: H.paper, h: 5.6, roof: 'flat', center: true, seed: 726,
    paints: { wall: paintTempleWall('quantum'), roof: paintObservatoryRoof }, print: H.cardOpts(x + 6.8, z - 1.2),
  });
  H.glowing(qmT);
  const hQm = popup(null, null, { node: qmT, height: 5.6, x: x + 6.8, z: z - 1.2, level: true, solid: 2.9 });
  H.dome(0, 0, { r: 2.05, h: 2.3, n: 5, paint: paintQuantumDome, parent: qmT.userData.top, order: hQm.order + 0.5 });

  const [brPts, brPaint] = makeUnificationBridge();
  const hBr = popup(brPts, brPaint, { x, z: z - 0.5, scale: 0.92, solid: 2.0 });
  H.glowing(hBr.group);
  const [cPts, cPaint] = makeArmillarySphere(0.92);
  const hCore = popup(cPts, cPaint, { x, z: z + 0.6, cross: true });
  hCore.group.position.y = 4.1; H.glowing(hCore.group); movers.starCore = hCore.group;
  H.lamp(x, 4.0, z + 2.5, 1.15);
});

// ---------------------------------------------------------------------------
// 4. 共享材质池快速布置远景叠山与 26 回之间的绿意树丛、矮墙与暖灯柱
// ---------------------------------------------------------------------------
const POOL = {
  cypress: Array.from({ length: 3 }, () => { const [pts, paint] = makeCypress(rnd, 0.96); return { pts, mats: H.printed(pts, paint) }; }),
  olive:   Array.from({ length: 3 }, () => { const [pts, paint] = makeOliveTree(rnd, 0.96); return { pts, mats: H.printed(pts, paint) }; }),
  bush:    Array.from({ length: 3 }, (_, i) => { const [pts, paint] = makeBush(rnd, 4.3, i === 1 ? PAL.meadow : PAL.olive); return { pts, mats: H.printed(pts, paint) }; }),
  rock:    Array.from({ length: 2 }, () => { const [pts, paint] = makeRock(rnd, 3.0); return { pts, mats: H.printed(pts, paint) }; }),
  wall:    Array.from({ length: 2 }, (_, i) => { const [pts, paint] = makeLowWall(rnd, 4.4, 1.45, i === 0 ? PAL.terracotta : PAL.celestial); return { pts, mats: H.printed(pts, paint) }; }),
  books:   (() => { const [pts, paint] = makeBookStack(rnd, 0.9); return { pts, mats: H.printed(pts, paint) }; })(),
  lantern: (() => { const [pts, paint] = makeLanternPost(0.9); return { pts, mats: H.printed(pts, paint) }; })(),
};

for (const [hx, hz, hw, hh, col] of [
  [-48, -102, 26, 13.5, '#6a7c78'], [-14, -104, 28, 15.0, '#627380'], [22, -103, 28, 14.5, '#68797c'], [52, -98, 24, 13.0, '#6d7e76'],
  [-58, -52, 22, 11.5, '#768674'], [58, -50, 22, 11.5, '#768674'], [-58, 4, 22, 11.0, '#829378'], [58, 6, 22, 11.0, '#829378'],
]) {
  const layers = [0, 1, 2].map((k) => {
    const [pts, paint] = makeHillLayer(rnd, hw * (1 - k * 0.14), hh * (1 - k * 0.22), P2.shade(col, -0.14 + k * 0.12));
    return { pts, paint, d: (k - 1) * 1.4, dx: (k - 1) * 1.1 };
  });
  H.stack(hx, hz, layers, { res: 0.55 });
}

const spawnShared = (kind, x, z, scale = 1) => {
  if (kind === 'cypress') { const it = POOL.cypress[Math.floor(rnd() * 3)]; popup(it.pts, null, { x, z, cross: true, scale, sway: 0.55, materials: it.mats, solid: 0.6 }); }
  else if (kind === 'olive') { const it = POOL.olive[Math.floor(rnd() * 3)]; popup(it.pts, null, { x, z, cross: true, scale, sway: 0.5, materials: it.mats, solid: 0.7 }); }
  else if (kind === 'bush') { const it = POOL.bush[Math.floor(rnd() * 3)]; popup(it.pts, null, { x, z, scale, sway: 0.45, materials: it.mats }); }
  else if (kind === 'rock') { const it = POOL.rock[Math.floor(rnd() * 2)]; popup(it.pts, null, { x, z, scale, materials: it.mats }); }
  else if (kind === 'wall') { const it = POOL.wall[Math.floor(rnd() * 2)]; popup(it.pts, null, { x, z, scale, yaw: (rnd() - 0.5) * 0.45, materials: it.mats }); }
  else if (kind === 'books') { popup(POOL.books.pts, null, { x, z, scale, materials: POOL.books.mats }); }
  else if (kind === 'lantern') { const hl = popup(POOL.lantern.pts, null, { x, z, cross: true, scale, materials: POOL.lantern.mats }); H.glowing(hl.group); }
};

// 在 26 座驿站周围及排间缝隙自动点缀树丛、灌木、暖灯与古籍（永不挡路、永不遮建筑！）
for (const ch of CHAPTERS) {
  const deco = [
    [-6.6, -4.8, 'cypress', 0.95], [6.6, -4.6, 'olive', 0.92],
    [-6.2,  1.2, 'bush', 0.92],    [6.2,  1.4, 'bush', 0.92],
    [-5.4,  4.8, 'lantern', 0.9],  [5.4, -0.8, 'books', 0.88],
    [ 0.0,  7.4, 'bush', 0.95],    [-3.2,  7.2, 'rock', 0.88],
  ];
  for (const [dx, dz, kind, sc] of deco) {
    const px = ch.x + dx + (rnd() - 0.5) * 1.2, pz = ch.z + dz + (rnd() - 0.5) * 1.0;
    if (!free(px, pz, 0.25)) continue;
    spawnShared(kind, px, pz, sc * (0.9 + rnd() * 0.18));
  }
}
// 前景与排间大群落压边
for (const [cx, cz] of [
  [-48, 28], [-30, 29], [-12, 28], [6, 29], [24, 28], [42, 27],
  [-48, 4], [-22, 4], [0, 4], [24, 4], [52, -2],
  [-50, -48], [-16, -46], [14, -46], [52, -62], [-48, -86], [42, -84],
]) {
  clusterLayout(cx, cz, { n: 4, size: 5.5, seed: Math.round(Math.abs(cx * 19 + cz * 29)) & 1023 }).forEach((c, i) => {
    if (!free(c.x, c.z, 0.3)) return;
    spawnShared(['cypress', 'olive', 'bush', 'wall'][i % 4], c.x, c.z, c.scale * 1.08);
  });
}

// ---------------------------------------------------------------------------
// 5. 放置 3D 零穿模纸艺“小读者”主角（H.setHero） + 点击地面行走目标圆环
// ---------------------------------------------------------------------------
const readerDoll = createReaderHero(H);
const heroHandle = popup(null, null, { node: readerDoll, height: 3.1, x: START_POS[0], z: START_POS[1], sway: 0.15, scale: 1.2 });
H.setHero(heroHandle, {
  stride: readerDoll.userData.stride,
  surface: (x, z) => (roadDist(x, z) < 2.2 ? 'path' : 'grass'),
});

// 点击地面寻路的小巧暖金目标指示环
const targetRing = new THREE.Mesh(
  new THREE.RingGeometry(0.45, 0.72, 28),
  new THREE.MeshBasicMaterial({ color: 0xe6a83a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
);
targetRing.rotation.x = -Math.PI / 2;
targetRing.position.y = 0.08;
targetRing.visible = false;
H.scene.add(targetRing);

let clickGoal = null;
let hasMovedOnce = false;

// ---------------------------------------------------------------------------
// 6. 纸艺生机、机械微动、时代天色渐变 & “走入回目即入正文”触发引擎
// ---------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 2626, wind: [0.88, 0.36] });
life.fallers({ count: 32, cut: 'petal', colors: [PAL.cream, PAL.brassLight, '#e9c6b6'], size: [0.16, 0.25], fall: [0.45, 0.8], sway: 0.45 });
life.flock({ size: 5, every: 12, cross: 10, height: 2.8, span: 58, wing: 0.34, colors: [PAL.cream, '#e8dec8'] });
if (smokePoints.length) life.puffs({ at: smokePoints, perEmitter: 4, colors: ['#f2ead8', '#e5dbc6'], size: [0.24, 0.56], rise: 0.58, night: 0.7 });
life.motes({ count: 40, colors: [PAL.windowGlow, PAL.prismCyan, PAL.higgsGold], size: [0.06, 0.12], glow: 1, day: 0.15, night: 1.0 });

H.onRestart(() => life.reset(H.target));

const piano = new FeltPianoPlayer(EPIC_SCORE);
let audioOn = false;

function enableAudio() {
  const btnAudio = document.getElementById('btnAudio');
  audioOn = !audioOn;
  if (audioOn) {
    piano.unlock(); piano.setMuted(false); piano.start();
    if (btnAudio) { btnAudio.textContent = '配乐：开'; btnAudio.classList.add('active'); }
  } else {
    piano.setMuted(true);
    if (btnAudio) { btnAudio.textContent = '配乐：关'; btnAudio.classList.remove('active'); }
  }
  storySys?.syncSoundBtn?.();
}

// 进站入章状态机
let activeChapter = null;      // 小人当前靠近的回目（半径 <= 4.3）
let dwellTime = 0;             // 站入圆盘核心的停留计时（满 1.05s 自动进正文）
let lockedChapterId = null;    // 刚进入过正文后锁定，走出圆盘后才解锁，防反复误触
const visitedSet = new Set(['00']);

function walkHeroTo(gx, gz) {
  const cx = Math.max(-55, Math.min(55, gx));
  const cz = Math.max(-96, Math.min(27, gz));
  clickGoal = [cx, cz];
  targetRing.position.set(cx, 0.08, cz);
  targetRing.visible = true;
}

function teleportToChapter(cid) {
  const ch = CHAPTERS.find((c) => c.id === cid);
  if (!ch) return;
  lockedChapterId = null;
  clickGoal = null;
  targetRing.visible = false;
  window.__papercraft?.steer?.(null);
  window.__papercraft?.place?.(ch.x, ch.z + 4.8);
  updateAtmosphereByZ(ch.z + 4.8);
  if (atlasDrawer) atlasDrawer.hidden = true;
  document.getElementById('btnAtlas')?.classList.remove('active');
  if (audioOn) piano.chime([62, 66, 69, 74]);
  highlightAtlasRow(ch.id);
}

function openMuseumChapter(chapterId) {
  lockedChapterId = chapterId;
  dwellTime = 0;
  clickGoal = null;
  targetRing.visible = false;
  window.__papercraft?.steer?.(null);
  if (audioOn) piano.chime([62, 66, 69, 74, 78]);
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: 'dsh-open-chapter', chapterId }, '*');
  } else {
    window.location.href = `../index.html#chapter-${chapterId}`;
  }
}

function refreshEraSub() {
  if (!eraSub) return;
  const done = storySys ? storySys.getUnlockedCount() : 0;
  const total = storySys ? storySys.getPlayableCount() : 6;
  eraSub.textContent = `已集齐 ${done} / ${total} 枚第一期定律印章 · 已探索 ${visitedSet.size} / 26 回`;
}

// 接入第一期（序幕 + 第一卷 00–05）6 位物理学家 NPC 与剧情推进引擎
const storySys = createStorySystem({
  H, CHAPTERS, movers, mark, popup,
  piano,
  isAudioOn: () => audioOn,
  enableAudio,
  openMuseumChapter,
  walkHeroTo,
  teleportToChapter,
  onProgressChange: () => refreshEraSub(),
});
window.__papercraftStory = storySys;

// 时代天色随小人 Z 坐标丝滑流转（暖昼 -> 黄金日落 -> 暮色 -> 璀璨星夜）
let lastMoodZ = 999;
function updateAtmosphereByZ(hz) {
  if (Math.abs(hz - lastMoodZ) < 0.15) return;
  lastMoodZ = hz;
  const sm = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  // z: 18 (序幕/第1卷 暖昼) -> -8 (第2-3卷 黄昏) -> -34 (第4卷 暮色) -> -62..-88 (第5-7卷 璀璨星夜)
  if (hz > 4) {
    H.mixMood('day', 'golden', 0);
    life.setNight(0);
  } else if (hz > -20) {
    const k = sm(4, -20, hz);
    H.mixMood('day', 'golden', k);
    life.setNight(k * 0.22);
  } else if (hz > -48) {
    const k = sm(-20, -48, hz);
    H.mixMood('golden', 'dusk', k);
    life.setNight(0.22 + k * 0.52);
  } else {
    const k = sm(-48, -74, hz);
    H.mixMood('dusk', 'starlight', k);
    life.setNight(0.74 + k * 0.26);
  }
}

// UI DOM 引用
const eraBadge = document.getElementById('eraBadge');
const eraVol = document.getElementById('eraVol');
const eraSub = document.getElementById('eraSub');
const portalEl = document.getElementById('chapterPortal');
const cpKicker = document.getElementById('cpKicker');
const cpTitle = document.getElementById('cpTitle');
const cpHook = document.getElementById('cpHook');
const cpProgress = document.getElementById('cpProgress');
const cpTalkBtn = document.getElementById('cpTalkBtn');
const cpEnterBtn = document.getElementById('cpEnterBtn');
const walkHint = document.getElementById('walkHint');
const atlasDrawer = document.getElementById('atlasDrawer');
const atlasList = document.getElementById('atlasList');
let lastEraLabel = '';
refreshEraSub();

const NPC_NAMES = { '00': '泰勒斯', '01': '第谷', '02': '开普勒', '03': '伽利略', '04': '牛顿', '05': '拉格朗日' };

function syncPortalUI(ch, progress01) {
  if (!portalEl) return;
  if (!ch || storySys.isOpen()) {
    portalEl.classList.remove('visible');
    if (cpProgress) cpProgress.style.width = '0%';
    return;
  }
  portalEl.classList.add('visible');
  const hasNpc = storySys.hasStory(ch.id);
  const done = hasNpc && storySys.isUnlocked(ch.id);
  const master = NPC_NAMES[ch.id] || '大师';
  if (cpTalkBtn) {
    cpTalkBtn.hidden = !hasNpc;
    if (hasNpc) cpTalkBtn.textContent = done ? `重温${master}剧情 ★` : `与${master}对话 (E)`;
  }
  if (cpKicker) {
    cpKicker.textContent = hasNpc
      ? `${ch.vol} · ${done ? '已收获定律印章 · 可重温对话或翻阅正文' : `点击${master}或按 E 开启互动剧情`}`
      : `${ch.vol} · 走入书页圆盘即翻开正文`;
  }
  if (cpTitle) cpTitle.textContent = `${ch.label} · ${ch.title}`;
  if (cpHook) cpHook.textContent = ch.hook;
  if (cpProgress) cpProgress.style.width = `${Math.round(progress01 * 100)}%`;
}

H.onStep((t, dt) => {
  const hp = window.__papercraft?.heroPos;
  life.update(dt, H.target);

  // 科学装置微动
  if (movers.armillary) movers.armillary.rotation.y = 0.35 + t * 0.4;
  if (movers.flywheel) movers.flywheel.rotation.z = -t * 1.65;
  if (movers.bohrAtom) movers.bohrAtom.rotation.y = 0.35 + t * 0.48;
  if (movers.blackHole) movers.blackHole.rotation.z = -t * 1.1;
  if (movers.starCore) movers.starCore.rotation.y = t * 0.55;
  if (movers.rampBall) {
    const u = Math.min(1, ((t % 2.4) / 2.4) / 0.78), d2 = u * u;
    movers.rampBall.position.set(-2.35 + d2 * 5.0, 2.38 - d2 * 1.68, 0.14);
    movers.rampBall.rotation.z = -d2 * 9.0;
  }
  if (movers.mars) {
    const a = t * 0.62, mA = a + 0.18 * Math.sin(a);
    movers.mars.node.position.set(movers.mars.cx + Math.cos(mA) * 4.4, 0.04, movers.mars.cz + Math.sin(mA) * 3.0);
  }

  if (!hp) return;

  // 驱动 6 位物理学家 NPC、6 大 3D 纸艺机关联动特效与金色星轨
  storySys.update(t, dt, hp);

  // 对话剧场打开时：暂停小人自动寻路与圆盘传送，让玩家安心读剧本看 3D 演出
  if (storySys.isOpen()) {
    if (clickGoal) {
      clickGoal = null;
      targetRing.visible = false;
      window.__papercraft?.steer?.(null);
    }
    syncPortalUI(null, 0);
    return;
  }

  // 点击地面自动走过去
  if (clickGoal) {
    const dx = clickGoal[0] - hp.x, dz = clickGoal[1] - hp.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.75) {
      clickGoal = null;
      targetRing.visible = false;
      window.__papercraft?.steer?.(null);
    } else {
      window.__papercraft?.steer?.(dx, dz);
      targetRing.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
    }
  }

  // 一旦移动即温柔淡隐初始引导提示
  if (!hasMovedOnce && Math.hypot(hp.x - START_POS[0], hp.z - START_POS[1]) > 1.2) {
    hasMovedOnce = true;
    walkHint?.classList.add('faded');
  }

  // 随小人位置自动更新时代光影
  updateAtmosphereByZ(hp.z);

  // 寻找最近的一座立体书回目圆盘（或身旁的物理学家）
  let nearest = null, bestD = Infinity;
  for (const ch of CHAPTERS) {
    const d = Math.hypot(hp.x - ch.x, hp.z - (ch.z + 2.2));
    if (d < bestD) { bestD = d; nearest = ch; }
  }
  const nearNpc = storySys.getNearNpc();
  if (nearNpc) {
    const npcCh = CHAPTERS.find((c) => c.id === nearNpc.id);
    if (npcCh) { nearest = npcCh; bestD = Math.min(bestD, 3.2); }
  }

  // 更新左上角轻巧的当前纪元印签
  if (nearest && nearest.vol !== lastEraLabel) {
    lastEraLabel = nearest.vol;
    if (eraVol) eraVol.textContent = nearest.vol;
    if (eraBadge) eraBadge.style.setProperty('--vol-color', nearest.color);
  }

  // 解锁已离开的圆盘
  if (lockedChapterId && (!nearest || nearest.id !== lockedChapterId || bestD > 3.6)) {
    lockedChapterId = null;
  }

  // 走近圆盘或物理学家（半径 <= 4.3）：弹出顶部精致双动作书签
  // 注意：含未完成物理学家剧情的回目不自动跳出正文，避免打断与大师交互！
  if (nearest && bestD <= 4.3) {
    if (activeChapter?.id !== nearest.id) {
      activeChapter = nearest;
      dwellTime = 0;
      if (!visitedSet.has(nearest.id)) {
        visitedSet.add(nearest.id);
        refreshEraSub();
      }
      if (audioOn) piano.chime([62, 66, 69, 74]);
      highlightAtlasRow(nearest.id);
    }
    const allowAutoEnter = !storySys.hasStory(nearest.id) || storySys.isUnlocked(nearest.id);
    const discDist = Math.hypot(hp.x - nearest.x, hp.z - (nearest.z + 2.2));
    if (!IS_CAPTURE && allowAutoEnter && discDist <= 2.05 && lockedChapterId !== nearest.id) {
      dwellTime += dt;
      const pct = Math.min(1, dwellTime / 1.15);
      syncPortalUI(nearest, pct);
      if (dwellTime >= 1.15) {
        openMuseumChapter(nearest.id);
      }
    } else {
      dwellTime = Math.max(0, dwellTime - dt * 2.5);
      syncPortalUI(nearest, Math.min(1, dwellTime / 1.15));
    }
  } else {
    activeChapter = null;
    dwellTime = 0;
    syncPortalUI(null, 0);
  }
});

// ---------------------------------------------------------------------------
// 7. 交互绑定：点击地面行走、按 Enter 立即进正文、26 回星图速达、配乐开关、全屏
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPt = new THREE.Vector3();

function buildAtlasDrawer() {
  if (!atlasList) return;
  atlasList.innerHTML = '';
  let lastV = '';
  for (const ch of CHAPTERS) {
    if (ch.vol !== lastV) {
      lastV = ch.vol;
      const vh = document.createElement('div');
      vh.className = 'atlas-vol-title';
      vh.textContent = ch.vol;
      atlasList.appendChild(vh);
    }
    const row = document.createElement('div');
    row.className = 'atlas-row';
    row.dataset.cid = ch.id;
    row.innerHTML = `<span class="atlas-row-num">${ch.label}</span><span class="atlas-row-name">${ch.title}</span>`;
    row.addEventListener('click', () => teleportToChapter(ch.id));
    atlasList.appendChild(row);
  }
}

function highlightAtlasRow(cid) {
  atlasList?.querySelectorAll('.atlas-row').forEach((r) => r.classList.toggle('here', r.dataset.cid === cid));
}

if (!IS_CAPTURE) {
  buildAtlasDrawer();

  // 点击地面驱动小人漫步，或直接点击 3D 物理学家 NPC 走近开启互动剧情！
  const cv = H.renderer.domElement;
  let downX = 0, downY = 0;
  cv.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
  cv.addEventListener('pointerup', (e) => {
    if (e.button !== 0 || storySys.isOpen()) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const rect = cv.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, H.camera);

    // 优先检测是否点击了某位 3D 物理学家 NPC
    const npcHits = raycaster.intersectObjects(storySys.npcHitMeshes, false);
    if (npcHits.length > 0) {
      const npcId = npcHits[0].object.userData.npcId;
      if (npcId) {
        storySys.requestTalkTo(npcId);
        return;
      }
    }

    if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
      storySys.cancelPendingTalk();
      walkHeroTo(hitPt.x, hitPt.z);
    }
  });

  // 键盘交互：方向键/WASD 行走、E 键与物理学家对话、Enter 翻开正文、Esc 关闭剧情/抽屉
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (storySys.isOpen()) storySys.closeStory();
      if (atlasDrawer && !atlasDrawer.hidden) { atlasDrawer.hidden = true; document.getElementById('btnAtlas')?.classList.remove('active'); }
      const ld = document.getElementById('ledgerDrawer');
      if (ld && !ld.hidden) { ld.hidden = true; document.getElementById('btnLedger')?.classList.remove('active'); }
      return;
    }
    if (storySys.isOpen()) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      if (clickGoal) { clickGoal = null; targetRing.visible = false; window.__papercraft?.steer?.(null); }
      storySys.cancelPendingTalk();
    } else if ((e.code === 'KeyE' || e.code === 'Space') && activeChapter && storySys.hasStory(activeChapter.id)) {
      e.preventDefault();
      storySys.openStory(activeChapter.id);
    } else if (e.key === 'Enter' && activeChapter) {
      openMuseumChapter(activeChapter.id);
    }
  });

  cpTalkBtn?.addEventListener('click', () => {
    if (activeChapter && storySys.hasStory(activeChapter.id)) {
      storySys.openStory(activeChapter.id);
    }
  });

  cpEnterBtn?.addEventListener('click', () => {
    if (activeChapter) openMuseumChapter(activeChapter.id);
  });

  const btnAtlas = document.getElementById('btnAtlas');
  btnAtlas?.addEventListener('click', () => {
    if (!atlasDrawer) return;
    const ld = document.getElementById('ledgerDrawer');
    if (ld && !ld.hidden) { ld.hidden = true; document.getElementById('btnLedger')?.classList.remove('active'); }
    atlasDrawer.hidden = !atlasDrawer.hidden;
    btnAtlas.classList.toggle('active', !atlasDrawer.hidden);
  });

  const btnAudio = document.getElementById('btnAudio');
  btnAudio?.addEventListener('click', () => enableAudio());

  document.getElementById('btnFullscreen')?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

  // 响应典藏馆父窗口切离静音
  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'dsh-papercraft-pause' && audioOn) piano.setMuted(true);
    else if (msg.type === 'dsh-papercraft-resume' && audioOn) piano.setMuted(false);
  });
}

H.start();
