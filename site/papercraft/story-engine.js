// DSH 物理学史典藏馆 · 《星海漫步》剧情交互引擎 + 6 大 3D 纸艺机关联动演出 + 星轨解锁 + 纸艺翻页音效
import { STORIES, SEAL_CATALOG } from './story-data.js';
import { PHYSICIST_SPECS, createPhysicistNPC } from './pieces-physicists.js';

const STORAGE_KEY = 'dsh_papercraft_story_v1';

// 极轻巧的 WebAudio 纸张翻页/印章落纸音效（0 外部文件，与 FeltPiano 完美融合）
class PaperFoley {
  constructor() {
    this.ctx = null;
  }
  _ensure(sharedCtx) {
    if (sharedCtx) this.ctx = sharedCtx;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  playPageFlip(sharedCtx, pitch = 1.0) {
    const ctx = this._ensure(sharedCtx);
    if (!ctx) return;
    const dur = 0.095;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.sin(u * Math.PI) * Math.exp(-u * 2.4);
      data[i] = (Math.random() * 2 - 1) * env * 0.24;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450 * pitch;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.value = 0.28;
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start();
  }
  playStamp(sharedCtx) {
    const ctx = this._ensure(sharedCtx);
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
    this.playPageFlip(ctx, 0.78);
  }
}

function renderRichText(raw) {
  const esc = String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return esc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

export function createStorySystem({
  H, CHAPTERS, movers, mark, popup,
  piano, isAudioOn, enableAudio,
  openMuseumChapter, walkHeroTo, teleportToChapter,
  onProgressChange,
}) {
  const { THREE } = H;
  const foley = new PaperFoley();

  // 1. 读取本地存档（已解锁的定律印章集合）
  const unlockedSeals = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (Array.isArray(saved.seals)) saved.seals.forEach((id) => unlockedSeals.add(String(id)));
  } catch { /* ignore */ }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ seals: Array.from(unlockedSeals) }));
    } catch { /* ignore */ }
  }

  // 2. 在 3D 世界中安放 6 位手工纸艺物理学家 NPC
  const npcs = [];
  const npcMap = new Map();
  const npcHitMeshes = [];

  PHYSICIST_SPECS.forEach((spec, idx) => {
    mark(spec.pos[0], spec.pos[1], 1.6);
    const doll = createPhysicistNPC(H, spec, idx);
    const handle = popup(null, null, {
      node: doll,
      height: 3.4,
      x: spec.pos[0],
      z: spec.pos[1],
      yaw: spec.yaw,
      sway: 0.08,
      scale: 1.16,
      solid: 0.95,
    });
    const entry = { id: spec.id, spec, doll, handle };
    if (unlockedSeals.has(spec.id)) doll.userData.setCompleted(true);
    npcs.push(entry);
    npcMap.set(spec.id, entry);
    npcHitMeshes.push(doll.userData.hitMesh);
  });

  // 3. 搭建 6 大 3D 纸艺机关联动特效 + 6 条跨回金色星轨路标
  const fxState = {
    thalesStars: unlockedSeals.has('00'),
    tychoSupernova: unlockedSeals.has('01'),
    keplerEllipse: unlockedSeals.has('02'),
    galileoDrop: unlockedSeals.has('03'),
    newtonAppleRainbow: unlockedSeals.has('04'),
    lagrangePath: unlockedSeals.has('05'),
  };
  const fxObjects = {};

  function getChPos(id) {
    const c = CHAPTERS.find((item) => item.id === id);
    return c ? [c.x, c.z] : [0, 0];
  }

  // (a) 00 泰勒斯：米利都星辰冠冕 + 暖金星光柱
  {
    const [cx, cz] = getChPos('00');
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz - 3.0);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.85, 7.6, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf6d37b, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
    );
    beam.position.y = 3.8;
    grp.add(beam);

    const crown = new THREE.Group();
    crown.position.y = 5.6;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.055, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xf9db82 }),
    );
    ring.rotation.x = Math.PI / 2;
    crown.add(ring);
    const starGeo = new THREE.OctahedronGeometry(0.18, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const st = new THREE.Mesh(starGeo, starMat);
      st.position.set(Math.cos(a) * 1.75, Math.sin(i * 1.3) * 0.25, Math.sin(a) * 1.75);
      crown.add(st);
    }
    grp.add(crown);
    grp.visible = fxState.thalesStars;
    H.scene.add(grp);
    fxObjects.thalesStars = { grp, crown, beam };
  }

  // (b) 01 第谷：1572 仙后座超新星璀璨八芒金星
  {
    const [cx, cz] = getChPos('01');
    const grp = new THREE.Group();
    grp.position.set(cx, 8.7, cz - 3.0);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff5cc }),
    );
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4c258, side: THREE.DoubleSide, transparent: true, opacity: 0.65, depthWrite: false }),
    );
    const spikeMat = new THREE.MeshBasicMaterial({ color: 0xffe494, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.09), spikeMat);
      sp.rotation.z = (i * Math.PI) / 4;
      grp.add(sp);
    }
    grp.add(core, halo);
    grp.visible = fxState.tychoSupernova;
    H.scene.add(grp);
    fxObjects.tychoSupernova = { grp, core, halo };
  }

  // (c) 02 开普勒：地面黄金椭圆发光轨迹环 + 焦距金星太阳
  {
    const [cx, cz] = getChPos('02');
    const grp = new THREE.Group();
    grp.position.set(cx, 0.14, cz);
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * 4.4, 0, Math.sin(a) * 3.0));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 72, 0.085, 8, true),
      new THREE.MeshBasicMaterial({ color: 0xf6c453, transparent: true, opacity: 0.92 }),
    );
    // 椭圆焦点上的微光小太阳
    const focusSun = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe38f }),
    );
    focusSun.position.set(-1.55, 0.25, 0);
    grp.add(tube, focusSun);
    grp.visible = fxState.keplerEllipse;
    H.scene.add(grp);
    fxObjects.keplerEllipse = { grp, focusSun };
  }

  // (d) 03 伽利略：比萨斜塔双球齐落演示（一大一小黄铜球同步下落、同步反弹！）
  {
    const [cx, cz] = getChPos('03');
    const grp = new THREE.Group();
    grp.position.set(cx - 0.1, 0, cz - 3.0);
    const bigBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.35, metalness: 0.55 }),
    );
    const smallBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4df9c, roughness: 0.35, metalness: 0.55 }),
    );
    const impactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xf7cf6c, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
    );
    impactRing.rotation.x = -Math.PI / 2;
    impactRing.position.set(0, 0.08, 0.45);
    bigBall.position.set(-0.32, 6.2, 0.45);
    smallBall.position.set(0.32, 6.2, 0.45);
    grp.add(bigBall, smallBall, impactRing);
    grp.visible = fxState.galileoDrop;
    H.scene.add(grp);
    fxObjects.galileoDrop = { grp, bigBall, smallBall, impactRing };
  }

  // (e) 04 牛顿：坠落红苹果 + 三棱镜七彩虹桥 + 苹果树顶公转银月
  {
    const [cx, cz] = getChPos('04');
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz - 3.0);

    // 坠落红苹果
    const apple = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.4 }),
    );
    apple.position.set(-1.3, 3.8, 0.65);
    grp.add(apple);

    // 五道跨越半空的七彩棱镜光弧（从三棱镜桌连向苹果树顶）
    const rainbowCols = [0xe85342, 0xf2a541, 0xf5dc5c, 0x57b887, 0x4b87d6];
    rainbowCols.forEach((hex, idx) => {
      const arcPts = [];
      const hPeak = 4.6 + idx * 0.22;
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        const px = 2.0 * (1 - u) + (-1.5) * u;
        const pz = 1.0 * (1 - u) + (-0.4) * u;
        const py = 1.6 + Math.sin(u * Math.PI) * hPeak;
        arcPts.push(new THREE.Vector3(px, py, pz));
      }
      const arc = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 28, 0.055, 6, false),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85 }),
      );
      grp.add(arc);
    });

    // 绕苹果树公转的迷你银月
    const moonPivot = new THREE.Group();
    moonPivot.position.set(-1.5, 5.4, -0.4);
    const moonOrbit = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.035, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xf4dfb0, transparent: true, opacity: 0.55 }),
    );
    moonOrbit.rotation.x = Math.PI / 2;
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xfdf8e6 }),
    );
    moon.position.set(2.1, 0, 0);
    moonPivot.add(moonOrbit, moon);
    grp.add(moonPivot);

    grp.visible = fxState.newtonAppleRainbow;
    H.scene.add(grp);
    fxObjects.newtonAppleRainbow = { grp, apple, moonPivot };
  }

  // (f) 05 拉格朗日：最小作用量极值金弧 + 两条对照虚轨
  {
    const [cx, cz] = getChPos('05');
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz - 3.0);

    const makeArc = (peakY, zOff, color, radius, opacity) => {
      const pts = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const px = -3.6 + u * 7.2;
        const py = 1.2 + Math.sin(u * Math.PI) * peakY;
        const pz = Math.sin(u * Math.PI) * zOff;
        pts.push(new THREE.Vector3(px, py, pz));
      }
      return new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, radius, 8, false),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity }),
      );
    };
    const optArc = makeArc(3.6, 0, 0xffd76b, 0.10, 0.96);
    const altHigh = makeArc(5.3, -0.8, 0x9ab0c4, 0.045, 0.36);
    const altLow = makeArc(2.0, 0.9, 0x9ab0c4, 0.045, 0.36);
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff8d8 }),
    );
    grp.add(optArc, altHigh, altLow, bead);
    grp.visible = fxState.lagrangePath;
    H.scene.add(grp);
    fxObjects.lagrangePath = { grp, bead, altHigh, altLow };
  }

  // 4. 搭建 6 条驿站间“金色星轨指引珠链”（通关哪一回，立刻点亮通往下一回的星轨！）
  const starTrails = new Map();
  const TRAIL_PAIRS = [
    ['00', '01'], ['01', '02'], ['02', '03'], ['03', '04'], ['04', '05'], ['05', '06'],
  ];
  for (const [fromId, toId] of TRAIL_PAIRS) {
    const [x0, z0] = getChPos(fromId);
    const [x1, z1] = getChPos(toId);
    const grp = new THREE.Group();
    const beads = [];
    const N = 12;
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xf7cf6c });
    for (let i = 1; i < N; i++) {
      const u = i / N;
      const mx = x0 + (x1 - x0) * u;
      const mz = (z0 + 2.2) + ((z1 + 2.2) - (z0 + 2.2)) * u;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(mx, 0.32, mz);
      grp.add(m);
      beads.push({ mesh: m, phase: u * Math.PI * 2 });
    }
    grp.visible = unlockedSeals.has(fromId);
    H.scene.add(grp);
    starTrails.set(fromId, { grp, beads });
  }

  // 5. 古典纸艺剧本对话框与《星海定律手账》状态机
  const stageEl = document.getElementById('storyStage');
  const avatarEl = document.getElementById('storyAvatar');
  const badgeEl = document.getElementById('storyBadge');
  const speakerEl = document.getElementById('storySpeaker');
  const moodEl = document.getElementById('storyMood');
  const textEl = document.getElementById('storyText');
  const quoteEl = document.getElementById('storyQuote');
  const choicesEl = document.getElementById('storyChoices');
  const rewardEl = document.getElementById('storyReward');
  const closeBtn = document.getElementById('storyCloseBtn');
  const soundBtn = document.getElementById('storySoundBtn');

  const ledgerBtn = document.getElementById('btnLedger');
  const ledgerDrawer = document.getElementById('ledgerDrawer');
  const ledgerList = document.getElementById('ledgerList');
  const ledgerSummary = document.getElementById('ledgerSummary');
  const toastEl = document.getElementById('sealToast');

  let activeStory = null;
  let activeNodeKey = null;
  let typingTimer = null;
  let typingFullHtml = '';
  let isTyping = false;
  let nearNpc = null;
  let pendingTalkNpcId = null;

  function stopTyping() {
    if (typingTimer) { clearInterval(typingTimer); typingTimer = null; }
    isTyping = false;
  }

  function finishTypingImmediately() {
    if (!isTyping) return;
    stopTyping();
    if (textEl) textEl.innerHTML = typingFullHtml;
  }

  function playSfx(kind) {
    if (!isAudioOn()) return;
    const ctx = piano.ctx;
    if (kind === 'flip') {
      foley.playPageFlip(ctx, 1.0);
      piano.chime([69, 74], { vel: 0.08, step: 0.045 });
    } else if (kind === 'choice') {
      foley.playPageFlip(ctx, 1.15);
      piano.chime([66, 71, 74], { vel: 0.09, step: 0.05 });
    } else if (kind === 'climax') {
      foley.playStamp(ctx);
      piano.chime([62, 66, 69, 74, 78, 81], { vel: 0.13, step: 0.065 });
    }
  }

  function showSealToast(seal) {
    if (!toastEl || !seal) return;
    toastEl.innerHTML = `
      <span class="toast-kicker">定律印章入账 · ${seal.code}</span>
      <strong>${seal.name}</strong>
      <span class="toast-formula">${seal.formula}</span>
    `;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 4200);
  }

  function triggerSceneFx(fxName, storyId) {
    if (fxName && fxName in fxState) {
      fxState[fxName] = true;
      if (fxObjects[fxName]?.grp) fxObjects[fxName].grp.visible = true;
    }
    const npc = npcMap.get(storyId);
    if (npc) {
      npc.doll.userData.setCompleted(true);
      npc.doll.userData.triggerCelebrate();
    }
    const trail = starTrails.get(storyId);
    if (trail) trail.grp.visible = true;

    const isNew = !unlockedSeals.has(storyId);
    unlockedSeals.add(storyId);
    saveProgress();
    renderLedger();
    onProgressChange?.(unlockedSeals.size);
    if (isNew && STORIES[storyId]?.seal) {
      showSealToast(STORIES[storyId].seal);
    }
    playSfx('climax');
  }

  function renderNode(nodeKey, playFlip = true) {
    if (!activeStory) return;
    const node = activeStory.nodes[nodeKey];
    if (!node) return;
    activeNodeKey = nodeKey;

    if (playFlip) playSfx('flip');

    if (stageEl) stageEl.style.setProperty('--story-accent', activeStory.accent || '#ba5a3c');
    if (avatarEl) {
      avatarEl.src = activeStory.avatar;
      avatarEl.alt = activeStory.speaker;
    }
    if (badgeEl) badgeEl.textContent = activeStory.badge;
    if (speakerEl) speakerEl.textContent = `${node.speaker || activeStory.speaker} · ${activeStory.enName}`;
    if (moodEl) moodEl.textContent = node.mood ? `（${node.mood}）` : '';

    if (quoteEl) {
      if (node.quote) {
        quoteEl.textContent = node.quote;
        quoteEl.hidden = false;
      } else {
        quoteEl.hidden = true;
      }
    }

    // 柔和打字机逐字浮现（点击对话区可立刻全显）
    stopTyping();
    const plain = String(node.text || '');
    typingFullHtml = renderRichText(plain);
    if (textEl) {
      let i = 0;
      isTyping = true;
      textEl.textContent = '';
      typingTimer = setInterval(() => {
        i += 2;
        if (i >= plain.length) {
          finishTypingImmediately();
        } else {
          textEl.textContent = plain.slice(0, i);
        }
      }, 22);
    }

    // 渲染抉择按钮或通关收官栏
    if (choicesEl) choicesEl.innerHTML = '';
    if (rewardEl) {
      rewardEl.hidden = true;
      rewardEl.innerHTML = '';
    }

    if (node.choices && node.choices.length) {
      node.choices.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `story-choice-btn${ch.fx ? ' climax' : ''}`;
        btn.innerHTML = `<span class="choice-idx">${String.fromCharCode(65 + idx)}</span><span class="choice-txt">${renderRichText(ch.label)}</span>`;
        btn.addEventListener('click', () => {
          finishTypingImmediately();
          if (ch.fx) {
            triggerSceneFx(ch.fx, activeStory.id);
            renderNode(ch.next, false);
          } else {
            playSfx('choice');
            renderNode(ch.next, false);
          }
        });
        choicesEl?.appendChild(btn);
      });
    } else if (node.complete) {
      const seal = activeStory.seal;
      if (rewardEl && seal) {
        rewardEl.hidden = false;
        rewardEl.innerHTML = `
          <div class="reward-seal">
            <div class="reward-seal-code">${seal.code}</div>
            <div class="reward-seal-body">
              <div class="reward-seal-title">已收获「${seal.name}」 · <span>${seal.formula}</span></div>
              <div class="reward-seal-desc">${seal.summary}</div>
            </div>
          </div>
        `;
      }

      const nextStory = activeStory.nextId ? STORIES[activeStory.nextId] : null;
      if (nextStory) {
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'story-choice-btn climax';
        nextBtn.innerHTML = `<span class="choice-idx">→</span><span class="choice-txt">顺着金色星轨，前往下一站拜访 ${nextStory.speaker}（${nextStory.badge.split('·')[0].trim()}）</span>`;
        nextBtn.addEventListener('click', () => {
          const nid = activeStory.nextId;
          closeStory();
          const targetNpc = npcMap.get(nid);
          if (targetNpc) {
            walkHeroTo(targetNpc.spec.pos[0] + 1.8, targetNpc.spec.pos[1] + 1.8, nid);
          } else {
            teleportToChapter(nid);
          }
        });
        choicesEl?.appendChild(nextBtn);
      }

      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'story-choice-btn secondary';
      readBtn.innerHTML = `<span class="choice-idx">📖</span><span class="choice-txt">翻开典藏馆《${activeStory.badge.split('·')[0].trim()}》评书正文</span>`;
      readBtn.addEventListener('click', () => {
        const cid = activeStory.id;
        closeStory();
        openMuseumChapter(cid);
      });
      choicesEl?.appendChild(readBtn);

      const roamBtn = document.createElement('button');
      roamBtn.type = 'button';
      roamBtn.className = 'story-choice-btn ghost';
      roamBtn.innerHTML = `<span class="choice-idx">✦</span><span class="choice-txt">${node.actEnd ? '合上手账，自由漫步 26 回星海立体书' : '留在此处欣赏 3D 纸艺机关演出'}</span>`;
      roamBtn.addEventListener('click', () => closeStory());
      choicesEl?.appendChild(roamBtn);
    }
  }

  function openStory(chapterId) {
    const story = STORIES[chapterId];
    if (!story) return false;
    pendingTalkNpcId = null;
    activeStory = story;
    if (stageEl) stageEl.hidden = false;
    if (ledgerDrawer) {
      ledgerDrawer.hidden = true;
      ledgerBtn?.classList.remove('active');
    }
    syncSoundBtn();
    renderNode(story.startNode, true);
    return true;
  }

  function closeStory() {
    stopTyping();
    activeStory = null;
    activeNodeKey = null;
    if (stageEl) stageEl.hidden = true;
    if (toastEl) toastEl.classList.remove('show');
  }

  function syncSoundBtn() {
    if (!soundBtn) return;
    const on = isAudioOn();
    soundBtn.textContent = on ? '🔊 琴声与翻页：开' : '🔇 点此开启琴声';
    soundBtn.classList.toggle('on', on);
  }

  // 6. 渲染《星海定律手账》抽屉
  function renderLedger() {
    const playableCount = Object.keys(STORIES).length;
    const doneCount = unlockedSeals.size;
    if (ledgerBtn) ledgerBtn.textContent = `定律手账 ${doneCount}/${playableCount}`;
    if (ledgerSummary) {
      ledgerSummary.textContent = `第一期（序幕 + 第一卷）已集齐 ${doneCount} / ${playableCount} 枚 · 全书共 26 枚`;
    }
    if (!ledgerList) return;
    ledgerList.innerHTML = '';

    for (const item of SEAL_CATALOG) {
      const unlocked = unlockedSeals.has(item.id);
      const card = document.createElement('div');
      card.className = `seal-card${unlocked ? ' unlocked' : ''}${item.upcoming ? ' upcoming' : ''}`;
      card.innerHTML = `
        <div class="seal-stamp">${unlocked ? '★' : (item.upcoming ? '◇' : '!')}</div>
        <div class="seal-info">
          <div class="seal-head">
            <span class="seal-name">${item.name}</span>
            <span class="seal-code">${item.code}</span>
          </div>
          <div class="seal-formula">${unlocked ? item.formula : (item.upcoming ? '第二至七卷剧情待启 · 仍可漫游翻阅正文' : `前往驿站与 ${item.master} 对话解锁`)}</div>
        </div>
      `;
      if (!item.upcoming) {
        card.title = unlocked ? `点击瞬移重温 ${item.master} 的剧情` : `点击瞬移前往拜访 ${item.master}`;
        card.addEventListener('click', () => {
          ledgerDrawer.hidden = true;
          ledgerBtn?.classList.remove('active');
          teleportToChapter(item.id);
        });
      }
      ledgerList.appendChild(card);
    }
  }

  // 事件绑定
  textEl?.addEventListener('click', finishTypingImmediately);
  closeBtn?.addEventListener('click', closeStory);
  soundBtn?.addEventListener('click', () => {
    enableAudio();
    syncSoundBtn();
    playSfx('flip');
  });
  ledgerBtn?.addEventListener('click', () => {
    if (!ledgerDrawer) return;
    ledgerDrawer.hidden = !ledgerDrawer.hidden;
    ledgerBtn.classList.toggle('active', !ledgerDrawer.hidden);
    if (!ledgerDrawer.hidden) playSfx('flip');
  });

  renderLedger();

  // 7. 每帧驱动：物理学家呼吸转向 + 6 大 3D 机关演出动画 + 金色星轨流动
  function update(t, dt, heroPos) {
    let closestNpc = null;
    let closestDist = Infinity;

    for (const entry of npcs) {
      const { doll, spec } = entry;
      const ud = doll.userData;
      // 柔和呼吸 + 头顶气泡上下浮沉
      ud.body.position.y = Math.sin(t * 2.2 + spec.pos[0]) * 0.035;
      ud.bubblePivot.position.y = 3.25 + Math.sin(t * 3.1 + spec.pos[0]) * 0.12;
      ud.bubblePivot.rotation.y = Math.sin(t * 1.4) * 0.28;
      ud.baseRing.scale.setScalar(1 + Math.sin(t * 2.8) * 0.06);

      // 庆祝挥手动画
      if (ud.celebrating > 0) {
        ud.celebrating = Math.max(0, ud.celebrating - dt);
        ud.armGroup.rotation.z = Math.sin(t * 14) * 0.35 + 0.35;
        ud.headGroup.rotation.z = Math.sin(t * 7) * 0.08;
      } else {
        ud.armGroup.rotation.z = Math.sin(t * 1.8 + spec.pos[0]) * 0.08;
        ud.headGroup.rotation.z = 0;
      }

      if (heroPos) {
        const dx = heroPos.x - spec.pos[0];
        const dz = heroPos.z - spec.pos[1];
        const d = Math.hypot(dx, dz);
        if (d < closestDist) {
          closestDist = d;
          closestNpc = entry;
        }
        // 小读者靠近时，物理学家温柔转过身面向你
        const targetYaw = d < 6.5 ? Math.atan2(dx, dz) : ud.baseYaw;
        let diff = targetYaw - entry.handle.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entry.handle.group.rotation.y += diff * Math.min(1, dt * 4.5);
      }
    }

    nearNpc = closestNpc && closestDist <= 4.3 ? closestNpc : null;

    // 若玩家点击了某位物理学家，走到身旁时自动触发对话！
    if (pendingTalkNpcId && heroPos && !activeStory) {
      const target = npcMap.get(pendingTalkNpcId);
      if (target) {
        const d = Math.hypot(heroPos.x - target.spec.pos[0], heroPos.z - target.spec.pos[1]);
        if (d <= 3.1) {
          openStory(pendingTalkNpcId);
        }
      }
    }

    // 6 大 3D 机关演出动画
    if (fxState.thalesStars && fxObjects.thalesStars) {
      fxObjects.thalesStars.crown.rotation.y = t * 0.65;
      fxObjects.thalesStars.crown.position.y = 5.6 + Math.sin(t * 1.8) * 0.22;
      fxObjects.thalesStars.beam.material.opacity = 0.14 + Math.sin(t * 2.2) * 0.04;
    }
    if (fxState.tychoSupernova && fxObjects.tychoSupernova) {
      fxObjects.tychoSupernova.grp.rotation.y = t * 0.9;
      const sc = 1 + Math.sin(t * 4.2) * 0.14;
      fxObjects.tychoSupernova.core.scale.setScalar(sc);
      fxObjects.tychoSupernova.halo.rotation.z = -t * 1.2;
      if (movers.armillary) movers.armillary.rotation.y = 0.35 + t * 1.55;
    }
    if (fxState.keplerEllipse && fxObjects.keplerEllipse) {
      fxObjects.keplerEllipse.focusSun.scale.setScalar(1 + Math.sin(t * 3.8) * 0.1);
      // 开普勒第二定律：近日点跑得更快、远日点变慢！
      if (movers.mars) {
        const a = t * 1.15;
        const mA = a + 0.42 * Math.sin(a);
        movers.mars.node.position.set(
          movers.mars.cx + Math.cos(mA) * 4.4,
          0.08,
          movers.mars.cz + Math.sin(mA) * 3.0,
        );
      }
    }
    if (fxState.galileoDrop && fxObjects.galileoDrop) {
      const cycle = (t % 2.4) / 2.4;
      const dropPhase = Math.min(1, cycle / 0.65);
      const y = 6.2 - 5.92 * dropPhase * dropPhase;
      fxObjects.galileoDrop.bigBall.position.y = Math.max(0.28, y);
      fxObjects.galileoDrop.smallBall.position.y = Math.max(0.16, y - 0.12);
      const hitPulse = cycle > 0.65 ? Math.max(0, 1 - (cycle - 0.65) / 0.28) : 0;
      fxObjects.galileoDrop.impactRing.scale.setScalar(0.6 + (1 - hitPulse) * 1.4);
      fxObjects.galileoDrop.impactRing.material.opacity = hitPulse * 0.85;
    }
    if (fxState.newtonAppleRainbow && fxObjects.newtonAppleRainbow) {
      const cycle = (t % 2.6) / 2.6;
      let ay = 3.8;
      if (cycle < 0.45) {
        const u = cycle / 0.45;
        ay = 3.8 - 3.58 * u * u;
      } else if (cycle < 0.68) {
        const u = (cycle - 0.45) / 0.23;
        ay = 0.22 + Math.sin(u * Math.PI) * 0.65;
      } else {
        ay = 0.22;
      }
      fxObjects.newtonAppleRainbow.apple.position.y = ay;
      fxObjects.newtonAppleRainbow.moonPivot.rotation.y = t * 0.85;
    }
    if (fxState.lagrangePath && fxObjects.lagrangePath) {
      const u = (t * 0.36) % 1;
      fxObjects.lagrangePath.bead.position.set(-3.6 + u * 7.2, 1.2 + Math.sin(u * Math.PI) * 3.6, 0);
      const fade = 0.18 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2.0));
      fxObjects.lagrangePath.altHigh.material.opacity = fade;
      fxObjects.lagrangePath.altLow.material.opacity = fade;
    }

    // 流动金色星轨珠链
    for (const { grp, beads } of starTrails.values()) {
      if (!grp.visible) continue;
      for (const b of beads) {
        b.mesh.position.y = 0.28 + Math.sin(t * 3.4 - b.phase) * 0.14;
        b.mesh.rotation.y = t * 1.6 + b.phase;
      }
    }
  }

  return {
    npcHitMeshes,
    update,
    openStory,
    closeStory,
    hasStory: (id) => Boolean(STORIES[id]),
    isUnlocked: (id) => unlockedSeals.has(id),
    isOpen: () => Boolean(activeStory),
    getNearNpc: () => nearNpc,
    getUnlockedCount: () => unlockedSeals.size,
    getPlayableCount: () => Object.keys(STORIES).length,
    syncSoundBtn,
    requestTalkTo(npcId) {
      const entry = npcMap.get(npcId);
      if (!entry) return;
      const hp = window.__papercraft?.heroPos;
      if (hp && Math.hypot(hp.x - entry.spec.pos[0], hp.z - entry.spec.pos[1]) <= 3.8) {
        openStory(npcId);
      } else {
        pendingTalkNpcId = npcId;
        walkHeroTo(entry.spec.pos[0] + 1.6, entry.spec.pos[1] + 1.6, npcId);
      }
    },
    cancelPendingTalk() {
      pendingTalkNpcId = null;
    },
  };
}
