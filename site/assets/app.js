(async () => {
  let DATA;
  try {
    const resp = await fetch("data/catalog.json");
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    DATA = await resp.json();
  } catch (err) {
    console.error("Failed to load catalog.json:", err);
    return;
  }

  const chapterCache = new Map();
  let searchIndex = null;
  let searchIndexPromise = null;
  let sourcesIndex = null;
  let sourcesIndexPromise = null;

  async function loadChapterPayload(chapterId) {
    if (chapterCache.has(chapterId)) return chapterCache.get(chapterId);
    const resp = await fetch(`data/chapters/${encodeURIComponent(chapterId)}.json`);
    if (!resp.ok) throw new Error(`Failed to load chapter ${chapterId}`);
    const payload = await resp.json();
    const record = {
      markdown: payload.markdown || "",
      dossier: payload.dossier || null,
    };
    chapterCache.set(chapterId, record);
    return record;
  }

  async function ensureSourcesIndex() {
    if (sourcesIndex) return sourcesIndex;
    if (!sourcesIndexPromise) {
      sourcesIndexPromise = fetch("data/sources-index.json")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          sourcesIndex = data || { meta: {}, stats: {}, chapters: [] };
          return sourcesIndex;
        })
        .catch(() => {
          sourcesIndex = { meta: {}, stats: {}, chapters: [] };
          return sourcesIndex;
        });
    }
    return sourcesIndexPromise;
  }

  async function ensureSearchIndex() {
    if (searchIndex) return searchIndex;
    if (!searchIndexPromise) {
      searchIndexPromise = fetch("data/search-index.json")
        .then((r) => (r.ok ? r.json() : []))
        .then((arr) => {
          searchIndex = new Map(arr.map((item) => [item.id, item.plain || ""]));
          return searchIndex;
        })
        .catch(() => {
          searchIndex = new Map();
          return searchIndex;
        });
    }
    return searchIndexPromise;
  }

  const ALL_CHAPTERS = [];
  DATA.volumes.forEach((vol) => {
    vol.chapters.forEach((ch) => {
      ALL_CHAPTERS.push({ ...ch, volumeNum: vol.num, volumeTitle: vol.title, volumeId: vol.id });
    });
  });
  const PUBLISHED_CHAPTERS = ALL_CHAPTERS.filter((c) => c.published);

  // State
  let currentView = "home";
  let currentChapterId = localStorage.getItem("phys_last_chapter") || (PUBLISHED_CHAPTERS[0] && PUBLISHED_CHAPTERS[0].id) || "00";
  let currentFilter = "all";
  let currentSourceType = "all";
  let currentSourceVol = "all";
  let currentFontSize = parseInt(localStorage.getItem("phys_font_size") || "18", 10);
  let lightboxItems = [];
  let lightboxIndex = 0;

  // DOM Elements
  const progressBar = document.getElementById("reading-progress");
  const navTabs = document.querySelectorAll(".nav-tab");
  const viewHome = document.getElementById("view-home");
  const viewReader = document.getElementById("view-reader");
  const viewGallery = document.getElementById("view-gallery");
  const viewSources = document.getElementById("view-sources");
  const viewObservatory = document.getElementById("view-observatory");
  const viewPapercraft = document.getElementById("view-papercraft");
  const papercraftFrame = document.getElementById("papercraft-frame");
  const papercraftLoading = document.getElementById("papercraft-loading");
  let papercraftLoaded = false;

  if (papercraftFrame) {
    papercraftFrame.addEventListener("load", () => {
      if (papercraftLoading) papercraftLoading.hidden = true;
    });
  }

  const observatory = window.CelestialObservatory
    ? new window.CelestialObservatory({
        onOpenChapter: (chId) => openChapter(chId),
        onOpenLightbox: (items, idx) => openLightbox(items, idx),
      })
    : null;

  const tocDrawer = document.getElementById("toc-drawer");
  const tocBackdrop = document.getElementById("toc-backdrop");
  const tocList = document.getElementById("toc-list");

  const lightbox = document.getElementById("lightbox");
  const lbStage = document.getElementById("lb-stage");
  const lbImg = document.getElementById("lb-img");
  const lbDepthCanvas = document.getElementById("lb-depth-canvas");
  const lbGlbContainer = document.getElementById("lb-glb-stage");
  const lbGlbToggleBtn = document.getElementById("lb-glb-toggle");
  const lbGlbResetBtn = document.getElementById("lb-glb-reset");
  const lb3dToggleBtn = document.getElementById("lb-3d-toggle");
  const lb3dHint = document.getElementById("lb-3d-hint");
  const lbCaption = document.getElementById("lb-caption");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbZoomBtn = document.getElementById("lb-zoom");
  const lbGotoBtn = document.getElementById("lb-goto-chapter");

  const depthStage = window.DepthStage && lbDepthCanvas ? new window.DepthStage(lbDepthCanvas, lbStage) : null;
  const glbStage = window.GlbStage && lbGlbContainer ? new window.GlbStage(lbGlbContainer) : null;
  let lbMode = "2d"; // "2d" | "depth" | "glb"

  function getDepthSrc(imgSrc) {
    if (!imgSrc || !DATA || !DATA.depthMap) return null;
    return DATA.depthMap[imgSrc] || null;
  }

  function getModelSrc(imgSrc) {
    if (!imgSrc || !DATA || !DATA.modelMap) return null;
    return DATA.modelMap[imgSrc] || null;
  }

  // Archival Audio Guide Controller
  const audioGuide = document.getElementById("audio-guide");
  const chapterAudio = document.getElementById("chapter-audio");
  const btnAudioPlay = document.getElementById("btn-audio-play");
  const audioIconPlay = document.getElementById("audio-icon-play");
  const audioIconPause = document.getElementById("audio-icon-pause");
  const audioTitleEl = document.getElementById("audio-title");
  const audioTimeEl = document.getElementById("audio-time");
  const audioSeek = document.getElementById("audio-seek");
  const btnAudioRate = document.getElementById("btn-audio-rate");
  const AUDIO_RATES = [1.0, 1.25, 1.5, 0.85];
  let audioRateIdx = 0;

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "--:--";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function syncAudioUI() {
    if (!chapterAudio) return;
    const playing = !chapterAudio.paused && !chapterAudio.ended;
    audioIconPlay.toggleAttribute("hidden", playing);
    audioIconPause.toggleAttribute("hidden", !playing);
    btnAudioPlay.setAttribute("aria-label", playing ? "暂停有声演播" : "播放有声演播");
  }

  function stopChapterAudio() {
    if (!chapterAudio) return;
    chapterAudio.pause();
    syncAudioUI();
  }

  function setSeekPct(pct) {
    if (!audioSeek) return;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    audioSeek.value = String(clamped);
    audioSeek.style.setProperty("--seek-pct", `${clamped}%`);
  }

  function setupChapterAudio(ch) {
    if (!audioGuide || !chapterAudio) return;
    chapterAudio.pause();
    if (ch && ch.audio) {
      audioGuide.hidden = false;
      audioTitleEl.textContent = `纪录片广播剧演播 · ${ch.label}全篇`;
      audioTimeEl.textContent = "00:00 / --:--";
      setSeekPct(0);
      chapterAudio.src = ch.audio;
      chapterAudio.playbackRate = AUDIO_RATES[audioRateIdx];
      chapterAudio.load();
    } else {
      audioGuide.hidden = true;
      chapterAudio.removeAttribute("src");
    }
    syncAudioUI();
  }

  if (btnAudioPlay && chapterAudio) {
    let isSeeking = false;

    const commitSeek = () => {
      if (Number.isFinite(chapterAudio.duration) && chapterAudio.duration > 0) {
        const target = (parseFloat(audioSeek.value) / 100) * chapterAudio.duration;
        chapterAudio.currentTime = Math.max(0, Math.min(chapterAudio.duration, target));
        audioTimeEl.textContent = `${formatTime(chapterAudio.currentTime)} / ${formatTime(chapterAudio.duration)}`;
      }
      isSeeking = false;
    };

    btnAudioPlay.addEventListener("click", () => {
      if (chapterAudio.paused) {
        chapterAudio.play().catch(() => {});
      } else {
        chapterAudio.pause();
      }
    });
    chapterAudio.addEventListener("play", syncAudioUI);
    chapterAudio.addEventListener("pause", syncAudioUI);
    chapterAudio.addEventListener("ended", syncAudioUI);
    const updateDuration = () => {
      audioTimeEl.textContent = `${formatTime(chapterAudio.currentTime)} / ${formatTime(chapterAudio.duration)}`;
    };
    chapterAudio.addEventListener("loadedmetadata", updateDuration);
    chapterAudio.addEventListener("durationchange", updateDuration);
    chapterAudio.addEventListener("timeupdate", () => {
      if (isSeeking) return;
      if (Number.isFinite(chapterAudio.duration) && chapterAudio.duration > 0) {
        setSeekPct((chapterAudio.currentTime / chapterAudio.duration) * 100);
      }
      audioTimeEl.textContent = `${formatTime(chapterAudio.currentTime)} / ${formatTime(chapterAudio.duration)}`;
    });

    audioSeek.addEventListener("pointerdown", () => { isSeeking = true; });
    audioSeek.addEventListener("mousedown", () => { isSeeking = true; });
    audioSeek.addEventListener("touchstart", () => { isSeeking = true; }, { passive: true });
    audioSeek.addEventListener("input", () => {
      isSeeking = true;
      const val = parseFloat(audioSeek.value) || 0;
      audioSeek.style.setProperty("--seek-pct", `${val}%`);
      if (Number.isFinite(chapterAudio.duration) && chapterAudio.duration > 0) {
        const preview = (val / 100) * chapterAudio.duration;
        audioTimeEl.textContent = `${formatTime(preview)} / ${formatTime(chapterAudio.duration)}`;
      }
    });
    audioSeek.addEventListener("change", commitSeek);
    audioSeek.addEventListener("pointerup", commitSeek);

    btnAudioRate.addEventListener("click", () => {
      audioRateIdx = (audioRateIdx + 1) % AUDIO_RATES.length;
      const rate = AUDIO_RATES[audioRateIdx];
      chapterAudio.playbackRate = rate;
      btnAudioRate.textContent = `${rate.toFixed(rate === 1 || rate === 1.5 ? 1 : 2)}×`;
    });
  }

  // Theme & Font
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("phys_theme", theme);
    const moon = document.getElementById("theme-icon-moon");
    const sun = document.getElementById("theme-icon-sun");
    const label = document.getElementById("theme-label");
    if (theme === "night") {
      moon.toggleAttribute("hidden", true);
      sun.toggleAttribute("hidden", false);
      label.textContent = "日读";
    } else {
      moon.toggleAttribute("hidden", false);
      sun.toggleAttribute("hidden", true);
      label.textContent = "夜读";
    }
  }

  function applyFontSize(size) {
    currentFontSize = Math.max(15, Math.min(24, size));
    document.documentElement.style.setProperty("--reader-font-size", `${currentFontSize}px`);
    localStorage.setItem("phys_font_size", String(currentFontSize));
  }

  applyTheme(localStorage.getItem("phys_theme") || "day");
  applyFontSize(currentFontSize);

  // TOC Drawer
  function openToc() {
    tocDrawer.classList.add("open");
    tocBackdrop.hidden = false;
  }

  function closeToc() {
    tocDrawer.classList.remove("open");
    tocBackdrop.hidden = true;
  }

  document.getElementById("btn-toc-toggle").addEventListener("click", () => {
    tocDrawer.classList.contains("open") ? closeToc() : openToc();
  });
  document.getElementById("btn-toc-close").addEventListener("click", closeToc);
  tocBackdrop.addEventListener("click", closeToc);

  // Escape & Math Helpers
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderInlineMath(text) {
    const safe = escapeHtml(text);
    return safe.replace(/(?<!\$)\$(?!\$)([^\n$]+?)(?<!\$)\$(?!\$)/g, (_, expr) => {
      const rawExpr = expr
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"');
      if (window.katex) {
        try {
          return window.katex.renderToString(rawExpr.trim(), { displayMode: false, throwOnError: false });
        } catch {
          return `$${expr}$`;
        }
      }
      return `$${expr}$`;
    });
  }

  function isEtchingPlate(src) {
    const s = String(src || "").toLowerCase();
    return [
      "manuscript",
      "platonic-solids",
      "mars-orbit",
      "moon-sketches",
      "cannonball",
      "principia-title",
      "fluxions-dots",
      "principia-geometry",
      "1684-calculus",
      "carnot-titlepage",
      "mayer-portrait",
      "young-interference",
      "coulomb-torsion-balance",
      "faraday-disk",
      "maxwell-vortices",
      "fresnel-portrait",
      "maxwell-portrait",
      "hertz-apparatus",
      "poincare-portrait",
      "1905-electrodynamics",
      "1905-emc2",
      "1916-gr-titlepage",
      "blackbody-ultraviolet",
      "bohr-atom-model",
      "franck-hertz-curve",
      "anderson-positron",
    ].some((k) => s.includes(k));
  }

  function isWidePlate(src) {
    const s = String(src || "").toLowerCase();
    return [
      "young-interference",
      "faraday-field-lines",
      "faraday-lecture",
      "faraday-disk",
      "michelson-morley-apparatus",
      "maxwell-tartan-ribbon",
      "moon-sketches",
      "platonic-solids",
      "cannonball",
      "olympia-academy",
      "ptr-berlin",
      "blackbody-ultraviolet",
      "rutherford-lab",
      "solvay-1927",
    ].some((k) => s.includes(k));
  }

  function renderChapterCrest(volumeId) {
    const crestEl = document.getElementById("chapter-atmo-crest");
    if (!crestEl) return;
    const CRESTS = {
      prologue: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.9">
        <line x1="20" y1="26" x2="280" y2="26" opacity="0.32" />
        <line x1="400" y1="26" x2="660" y2="26" opacity="0.32" />
        <circle cx="340" cy="26" r="18" opacity="0.65" />
        <circle cx="340" cy="26" r="10" stroke-dasharray="2 3" opacity="0.55" />
        <circle cx="340" cy="26" r="2.2" fill="currentColor" stroke="none" />
        <line x1="312" y1="26" x2="368" y2="26" opacity="0.45" />
        <line x1="340" y1="4" x2="340" y2="48" opacity="0.45" />
      </svg>`,
      vol1: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.9">
        <line x1="16" y1="26" x2="255" y2="26" opacity="0.28" />
        <line x1="425" y1="26" x2="664" y2="26" opacity="0.28" />
        <ellipse cx="340" cy="26" rx="76" ry="18" transform="rotate(-8 340 26)" opacity="0.55" />
        <ellipse cx="340" cy="26" rx="44" ry="18" stroke-dasharray="2 4" opacity="0.45" />
        <circle cx="340" cy="26" r="4.5" fill="currentColor" stroke="none" />
        <circle cx="404" cy="18" r="2.5" fill="currentColor" stroke="none" />
        <circle cx="282" cy="34" r="2" fill="currentColor" stroke="none" opacity="0.7" />
        <polyline points="110,18 148,26 184,15 222,29" opacity="0.42" />
        <circle cx="110" cy="18" r="1.6" fill="currentColor" stroke="none" />
        <circle cx="184" cy="15" r="2" fill="currentColor" stroke="none" />
        <polyline points="462,28 504,16 544,27 578,19" opacity="0.42" />
        <circle cx="504" cy="16" r="2" fill="currentColor" stroke="none" />
      </svg>`,
      vol2: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.95">
        <line x1="16" y1="38" x2="664" y2="38" opacity="0.24" />
        <path d="M 272 38 C 288 14, 314 10, 340 12 C 368 14, 392 24, 408 38" opacity="0.68" />
        <path d="M 294 38 C 306 20, 326 17, 344 18 C 364 20, 378 28, 390 38" stroke-dasharray="3 3" opacity="0.52" />
        <path d="M 326 38 Q 332 24, 340 10 Q 348 24, 354 38" opacity="0.82" />
        <circle cx="340" cy="10" r="2" fill="currentColor" stroke="none" />
        <circle cx="242" cy="26" r="1.6" fill="currentColor" stroke="none" opacity="0.5" />
        <circle cx="438" cy="24" r="1.6" fill="currentColor" stroke="none" opacity="0.5" />
      </svg>`,
      vol3: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.9">
        <path d="M 24 26 Q 54 8, 84 26 T 144 26 T 204 26 T 264 26 T 324 26 T 384 26 T 444 26 T 504 26 T 564 26 T 624 26 T 656 26" opacity="0.42" />
        <path d="M 24 26 Q 54 44, 84 26 T 144 26 T 204 26 T 264 26 T 324 26 T 384 26 T 444 26 T 504 26 T 564 26 T 624 26 T 656 26" stroke-dasharray="3 4" opacity="0.32" />
        <circle cx="340" cy="26" r="18" opacity="0.55" />
        <circle cx="340" cy="26" r="11" opacity="0.45" />
        <circle cx="340" cy="26" r="2.2" fill="currentColor" stroke="none" />
      </svg>`,
      vol4: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.95">
        <!-- Full Uncropped 1919 Solar Eclipse Disk, Corona Ring & Deflected Starlight Geodesics -->
        <path d="M 16 14 Q 340 2, 664 14" opacity="0.42" />
        <path d="M 16 38 Q 340 50, 664 38" opacity="0.42" />
        <line x1="16" y1="26" x2="294" y2="26" stroke-dasharray="2 5" opacity="0.32" />
        <line x1="386" y1="26" x2="664" y2="26" stroke-dasharray="2 5" opacity="0.32" />
        <circle cx="340" cy="26" r="21" stroke-dasharray="2 4" opacity="0.5" />
        <circle cx="340" cy="26" r="14" fill="var(--ink-primary)" stroke="currentColor" stroke-width="1.5" />
        <circle cx="352" cy="18" r="2.3" fill="currentColor" stroke="none" />
        <circle cx="242" cy="14" r="1.6" fill="currentColor" stroke="none" opacity="0.7" />
        <circle cx="438" cy="38" r="1.6" fill="currentColor" stroke="none" opacity="0.7" />
      </svg>`,
      vol5: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.95">
        <!-- Vol. 5 Quantum Crest: Discrete Energy Steps, Bohr Quantized Orbits & Emitted Photon Wavepacket -->
        <!-- Left quantized energy ladder -->
        <line x1="20" y1="12" x2="112" y2="12" opacity="0.36" />
        <line x1="70" y1="22" x2="178" y2="22" opacity="0.48" />
        <line x1="124" y1="34" x2="256" y2="34" opacity="0.62" />
        <line x1="184" y1="44" x2="294" y2="44" stroke-dasharray="2 4" opacity="0.40" />
        <!-- Quantum jump drop indicator -->
        <line x1="152" y1="22" x2="152" y2="33" stroke-width="1.2" opacity="0.85" />
        <circle cx="152" cy="22" r="2" fill="currentColor" stroke="none" />
        <!-- Central quantized atom & discrete shells -->
        <circle cx="340" cy="26" r="22" stroke-dasharray="3 4" opacity="0.46" />
        <circle cx="340" cy="26" r="14" opacity="0.72" />
        <circle cx="340" cy="26" r="6.5" opacity="0.42" />
        <circle cx="340" cy="26" r="2.8" fill="currentColor" stroke="none" />
        <circle cx="354" cy="26" r="2.1" fill="currentColor" stroke="none" />
        <circle cx="324" cy="12" r="1.8" fill="currentColor" stroke="none" opacity="0.8" />
        <!-- Right emitted discrete photon wavepacket (hν) & spectral ticks -->
        <path d="M 382 26 Q 394 14, 406 26 T 430 26 T 454 26 T 478 26 T 502 26" stroke-width="1.15" opacity="0.82" />
        <polyline points="496 22 504 26 496 30" stroke-width="1.1" opacity="0.82" />
        <!-- Discrete spectral lines on far right -->
        <line x1="548" y1="10" x2="548" y2="42" stroke-width="1.4" opacity="0.65" />
        <line x1="576" y1="13" x2="576" y2="39" stroke-width="1.1" opacity="0.52" />
        <line x1="598" y1="16" x2="598" y2="36" stroke-width="0.95" opacity="0.42" />
        <line x1="614" y1="18" x2="614" y2="34" stroke-width="0.8" opacity="0.34" />
        <line x1="626" y1="20" x2="626" y2="32" stroke-width="0.7" opacity="0.28" />
      </svg>`,
      vol6: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.95">
        <!-- Vol. 6 Symmetry, Gauge Field & Cosmic Horizon Crest -->
        <!-- Left: Symmetry Mexican-Hat potential curve (spontaneous symmetry breaking) -->
        <path d="M 28 14 C 54 14, 62 42, 92 42 C 112 42, 122 24, 142 24 C 162 24, 172 42, 192 42 C 222 42, 230 14, 256 14" stroke-width="1.05" opacity="0.62" />
        <line x1="142" y1="10" x2="142" y2="44" stroke-dasharray="2 4" opacity="0.34" />
        <circle cx="192" cy="39" r="2.6" fill="currentColor" stroke="none" opacity="0.85" />
        <!-- Center: Collider Ring & Feynman Gauge Boson Exchange Vertex -->
        <circle cx="340" cy="26" r="22" stroke-dasharray="3 4" opacity="0.45" />
        <line x1="300" y1="11" x2="320" y2="26" stroke-width="1.15" opacity="0.85" />
        <line x1="300" y1="41" x2="320" y2="26" stroke-width="1.15" opacity="0.85" />
        <path d="M 320 26 Q 325 18, 330 26 T 340 26 T 350 26 T 360 26" stroke-width="1.2" opacity="0.92" />
        <line x1="360" y1="26" x2="380" y2="11" stroke-width="1.15" opacity="0.85" />
        <line x1="360" y1="26" x2="380" y2="41" stroke-width="1.15" opacity="0.85" />
        <circle cx="320" cy="26" r="2.3" fill="currentColor" stroke="none" />
        <circle cx="360" cy="26" r="2.3" fill="currentColor" stroke="none" />
        <!-- Right: Expanding Cosmic Horizon Arcs & Distant Galaxies -->
        <path d="M 424 26 Q 478 8, 532 26 T 640 26" stroke-dasharray="2 5" opacity="0.38" />
        <circle cx="532" cy="26" r="18" opacity="0.42" />
        <circle cx="532" cy="26" r="10" stroke-dasharray="2 3" opacity="0.58" />
        <circle cx="532" cy="26" r="2.6" fill="currentColor" stroke="none" />
        <circle cx="598" cy="15" r="1.8" fill="currentColor" stroke="none" opacity="0.72" />
        <circle cx="628" cy="34" r="1.5" fill="currentColor" stroke="none" opacity="0.55" />
      </svg>`,
      vol7: `<svg viewBox="0 0 680 52" fill="none" stroke="currentColor" stroke-width="0.95">
        <!-- Vol. 7 Dawn Horizon, Twin-Temple Rift & Holographic Entanglement Crest -->
        <!-- Left: Curved Relativity Arc & Discrete Quantum Lattice meeting at a golden gap -->
        <path d="M 32 36 Q 92 10, 152 34" stroke-width="1.15" opacity="0.72" />
        <path d="M 164 34 L 188 18 L 214 34 L 240 18 L 264 34" stroke-width="1.05" opacity="0.68" />
        <line x1="158" y1="8" x2="158" y2="44" stroke-dasharray="2 3" opacity="0.52" />
        <circle cx="158" cy="26" r="2.6" fill="currentColor" stroke="none" opacity="0.88" />
        <!-- Center: Holographic Boundary Circle & Entanglement Geodesic Chords -->
        <circle cx="340" cy="26" r="21" stroke-width="1.15" opacity="0.88" />
        <path d="M 321 17 Q 340 28, 359 17" opacity="0.58" />
        <path d="M 321 35 Q 340 24, 359 35" opacity="0.58" />
        <path d="M 329 8 Q 340 26, 329 44" stroke-dasharray="2 3" opacity="0.48" />
        <path d="M 351 8 Q 340 26, 351 44" stroke-dasharray="2 3" opacity="0.48" />
        <circle cx="340" cy="26" r="2.4" fill="currentColor" stroke="none" />
        <!-- Right: Dawn Horizon & 6-Spike JWST Starburst -->
        <path d="M 432 42 Q 540 20, 648 42" stroke-width="1.05" opacity="0.62" />
        <line x1="540" y1="8" x2="540" y2="34" stroke-width="1.1" opacity="0.85" />
        <line x1="528" y1="14" x2="552" y2="28" stroke-width="1" opacity="0.72" />
        <line x1="528" y1="28" x2="552" y2="14" stroke-width="1" opacity="0.72" />
        <circle cx="540" cy="21" r="2.8" fill="currentColor" stroke="none" />
        <circle cx="486" cy="28" r="1.5" fill="currentColor" stroke="none" opacity="0.55" />
        <circle cx="594" cy="26" r="1.7" fill="currentColor" stroke="none" opacity="0.65" />
      </svg>`,
    };
    crestEl.innerHTML = CRESTS[volumeId] || CRESTS.prologue;
  }

  // Init Home & TOC
  function initStaticViews() {
    document.getElementById("nav-gallery-count").textContent = DATA.stats.galleryCount;
    const navSrcCount = document.getElementById("nav-sources-count");
    if (navSrcCount && DATA.stats.sourceTotalCount) {
      navSrcCount.textContent = DATA.stats.sourceTotalCount;
    }
    document.getElementById("toc-progress-text").textContent =
      `已更 ${DATA.stats.publishedChapters} / ${DATA.stats.totalChapters} 回 · 图录 ${DATA.stats.galleryCount} 幅`;

    const srcStatHtml = DATA.stats.sourceTotalCount
      ? `<span><strong>${DATA.stats.sourceTotalCount}</strong> 篇一手与史学文献</span>`
      : "";
    document.getElementById("hero-meta").innerHTML = `
      <span><strong>${DATA.stats.publishedChapters}</strong> 回已成稿</span>
      <span><strong>${DATA.stats.galleryCount}</strong> 幅博物馆真品图录</span>
      ${srcStatHtml}
      <span><strong>${(DATA.stats.totalWords / 10000).toFixed(1)} 万</strong> 字评书正文</span>
    `;

    // Single primary hero CTA (resume if reader has visited a later chapter)
    const primaryBtn = document.getElementById("btn-primary-read");
    const saved = localStorage.getItem("phys_last_chapter");
    const savedCh = saved ? PUBLISHED_CHAPTERS.find((c) => c.id === saved) : null;
    if (savedCh && savedCh.id !== "00") {
      primaryBtn.textContent = `继续阅读 · ${savedCh.label}`;
      primaryBtn.onclick = () => openChapter(savedCh.id);
    } else {
      primaryBtn.textContent = "翻开序幕";
      primaryBtn.onclick = () => openChapter("00");
    }

    // Build TOC
    tocList.innerHTML = "";
    DATA.volumes.forEach((vol) => {
      const volEl = document.createElement("div");
      volEl.className = "toc-volume";
      volEl.innerHTML = `
        <div class="toc-volume-title">
          <span>${vol.num} · ${vol.title}</span>
          <span class="toc-volume-era">${vol.era}</span>
        </div>
      `;
      vol.chapters.forEach((ch) => {
        const btn = document.createElement("button");
        btn.className = "toc-item";
        btn.dataset.chapterId = ch.id;
        btn.disabled = !ch.published;
        btn.innerHTML = `
          <span class="toc-item-label">${ch.label}</span>
          <span>${ch.title}${ch.published ? "" : "（待更）"}</span>
        `;
        if (ch.published) {
          btn.addEventListener("click", () => {
            openChapter(ch.id);
            closeToc();
          });
        }
        volEl.appendChild(btn);
      });
      tocList.appendChild(volEl);
    });

    // Build Published Volumes vs Upcoming Index
    const pubContainer = document.getElementById("published-volumes");
    const upContainer = document.getElementById("upcoming-list");
    pubContainer.innerHTML = "";
    upContainer.innerHTML = "";

    const publishedVols = DATA.volumes.filter((v) => v.chapters.some((c) => c.published));
    const upcomingVols = DATA.volumes.filter((v) => !v.chapters.some((c) => c.published));

    const nonPrologueCount = publishedVols.filter((v) => v.id !== "prologue").length;
    publishedVols.forEach((vol, idx) => {
      const card = document.createElement("article");
      const isPrologue = vol.id === "prologue";
      const isOddTrailing = !isPrologue && idx === publishedVols.length - 1 && nonPrologueCount % 2 === 1;
      card.className = `pub-vol-card vol-theme-${vol.id}${isPrologue || isOddTrailing ? " span-full" : ""}`;

      const itemsHtml = vol.chapters
        .map((ch) =>
          ch.published
            ? `
          <li>
            <button class="pub-ch-btn" data-chapter-id="${ch.id}">
              <span class="pub-ch-left">
                <span class="pub-ch-label">${ch.label}</span>
                <span class="pub-ch-main">
                  <span>${ch.title}</span>
                  ${ch.hook ? `<span class="pub-ch-hook">${escapeHtml(ch.hook)}</span>` : ""}
                </span>
              </span>
              <span class="pub-ch-time">${ch.audio ? '<span class="audio-badge">有声</span>' : ""}${ch.readMinutes} 分钟</span>
            </button>
          </li>`
            : `
          <li>
            <button class="pub-ch-btn upcoming" disabled>
              <span class="pub-ch-left">
                <span class="pub-ch-label">${ch.label}</span>
                <span class="pub-ch-main">
                  <span>${ch.title}</span>
                </span>
              </span>
              <span class="pub-ch-time">待更</span>
            </button>
          </li>`
        )
        .join("");

      card.innerHTML = `
        <div class="pub-vol-banner">
          <div class="pub-vol-head">
            <span class="pub-vol-num">${vol.num}</span>
            <span>${vol.era}</span>
          </div>
          <h3 class="pub-vol-title">${vol.title}</h3>
          <p class="pub-vol-sub">${vol.subtitle}</p>
        </div>
        <div class="pub-vol-body">
          <ul class="pub-ch-list">${itemsHtml}</ul>
        </div>
      `;

      card.querySelectorAll(".pub-ch-btn[data-chapter-id]").forEach((btn) => {
        btn.addEventListener("click", () => openChapter(btn.dataset.chapterId));
      });
      pubContainer.appendChild(card);
    });

    upcomingVols.forEach((vol) => {
      const row = document.createElement("div");
      row.className = "upcoming-row";
      const chNames = vol.chapters.map((c) => `${c.label} ${c.title}`).join(" / ");
      row.innerHTML = `
        <span class="upcoming-num">${vol.num}</span>
        <span class="upcoming-title">${vol.title} · ${vol.subtitle}</span>
        <span class="upcoming-chapters">${chNames}</span>
        <span class="upcoming-era">${vol.era}</span>
      `;
      upContainer.appendChild(row);
    });

    // Build 2500-Year Interactive Chronology Ribbon
    const CHRONOLOGY = [
      { year: "前6世纪", name: "自然哲学黎明", sub: "泰勒斯 · 阿基米德", chapterId: "00", milestone: false },
      { year: "1543", name: "日心说问世", sub: "哥白尼 · 第谷", chapterId: "01", milestone: false },
      { year: "1609", name: "天空与斜面立法", sub: "开普勒 · 伽利略", chapterId: "02", milestone: false },
      { year: "1687", name: "第一次大统一", sub: "牛顿《原理》", chapterId: "04", milestone: true },
      { year: "1788", name: "分析力学巅峰", sub: "欧拉 · 拉格朗日", chapterId: "05", milestone: false },
      { year: "1801—1819", name: "光的波动大胜", sub: "托马斯·杨 · 菲涅耳", chapterId: "10", milestone: false },
      { year: "1820", name: "电能生磁破冰", sub: "奥斯特 · 安培", chapterId: "11", milestone: false },
      { year: "1831", name: "电磁感应与“场”", sub: "迈克尔·法拉第", chapterId: "12", milestone: true },
      { year: "1824—1847", name: "热机与能量守恒", sub: "卡诺 · 迈尔 · 焦耳", chapterId: "07", milestone: true },
      { year: "1865—1877", name: "熵增与统计概率", sub: "克劳修斯 · 玻尔兹曼", chapterId: "09", milestone: true },
      { year: "1865—1888", name: "第二次大统一", sub: "麦克斯韦 · 赫兹", chapterId: "13", milestone: true },
      { year: "1887—1904", name: "以太失踪案", sub: "迈克耳孙 · 洛伦兹", chapterId: "14", milestone: false },
      { year: "1905—1908", name: "奇迹年与四维时空", sub: "爱因斯坦 · 闵可夫斯基", chapterId: "15", milestone: true },
      { year: "1915—1919", name: "弯曲时空与日全食", sub: "爱因斯坦 · 爱丁顿", chapterId: "16", milestone: true },
      { year: "1900—1905", name: "量子黎明与光子", sub: "普朗克 · 爱因斯坦", chapterId: "17", milestone: true },
      { year: "1911—1914", name: "原子核与玻尔原子", sub: "卢瑟福 · 玻尔", chapterId: "18", milestone: false },
      { year: "1925—1932", name: "量子力学与反物质", sub: "海森堡 · 薛定谔 · 狄拉克", chapterId: "19", milestone: true },
      { year: "1927—2022", name: "量子大论战与纠缠", sub: "爱因斯坦 · 玻尔 · 贝尔", chapterId: "20", milestone: true },
      { year: "1918—2012", name: "对称、规范场与希格斯", sub: "诺特 · 杨振宁 · 希格斯", chapterId: "21", milestone: true },
      { year: "1956—2012", name: "宇称破缺与标准模型", sub: "吴健雄 · 盖尔曼 · 温伯格", chapterId: "22", milestone: true },
      { year: "1912—2018", name: "宇宙膨胀与创世余晖", sub: "勒维特 · 哈勃 · 普朗克卫星", chapterId: "23", milestone: true },
      { year: "1930—2022", name: "黑洞、引力波与暗宇宙", sub: "霍金 · 鲁宾 · LIGO · EHT", chapterId: "24", milestone: true },
      { year: "1972—未来", name: "两座圣殿与破晓微光", sub: "威滕 · 罗韦利 · 马尔达西纳 · 安德森", chapterId: "25", milestone: true },
    ];
    const chronoEl = document.getElementById("chronology-track");
    if (chronoEl) {
      chronoEl.innerHTML = "";
      CHRONOLOGY.forEach((n) => {
        const btn = document.createElement("button");
        btn.className = `chrono-node${n.milestone ? " milestone" : ""}`;
        btn.disabled = !n.chapterId;
        btn.innerHTML = `
          <span class="chrono-dot" aria-hidden="true"></span>
          <span class="chrono-year">${n.year}</span>
          <span class="chrono-name">${n.name}</span>
          <span class="chrono-sub">${n.sub}</span>
        `;
        if (n.chapterId) {
          btn.addEventListener("click", () => openChapter(n.chapterId));
        }
        chronoEl.appendChild(btn);
      });
    }

    // Build Curated Museum Highlights Showcase (5 iconic 3D-ready pieces, with true 360 GLB center-stage)
    const HIGHLIGHT_SRCS = [
      "images/02-tycho-brahe.webp",
      "images/05-newton-portrait.webp",
      "images/05-newton-telescope.webp",
      "images/12-leyden-jar.webp",
      "images/21-solvay-1927.webp",
    ];
    const hlEl = document.getElementById("highlights-strip");
    if (hlEl) {
      const picks = HIGHLIGHT_SRCS
        .map((src) => DATA.gallery.find((g) => g.src === src))
        .filter(Boolean);
      hlEl.innerHTML = "";
      picks.forEach((item, idx) => {
        const card = document.createElement("div");
        card.className = "highlight-item";
        const etchingCls = isEtchingPlate(item.src) ? " plate-etching" : "";
        const hasGlb = Boolean(getModelSrc(item.src));
        const has3d = hasGlb || Boolean(getDepthSrc(item.src));
        const badgeHtml = hasGlb
          ? '<span class="badge-3d badge-glb" title="点击进入 360° 可旋转真 3D 文物展台">360° 真 3D</span>'
          : has3d
            ? '<span class="badge-3d" title="点击进入 AI 深度 3D 立体鉴赏">3D 立体</span>'
            : "";
        const shortName = item.caption.split("（")[0].split("：")[0];
        card.innerHTML = `
          <div class="highlight-frame${etchingCls}${has3d ? " has-3d" : ""}">
            ${badgeHtml}
            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="lazy" />
          </div>
          <div class="highlight-tag">${CATEGORY_NAMES[item.category] || "馆藏"} · ${escapeHtml(item.chapterLabel)}</div>
          <div class="highlight-name">${escapeHtml(shortName)}</div>
        `;
        card.addEventListener("click", () => openLightbox(picks, idx));
        hlEl.appendChild(card);
      });
    }
    const allGalBtn = document.getElementById("btn-view-all-gallery");
    if (allGalBtn) {
      allGalBtn.addEventListener("click", () => switchView("gallery"));
    }
  }

  // Markdown + LaTeX Parser (CJK-safe bold/italic handling before marked.js)
  function renderMarkdownWithMath(md) {
    let pre = md;

    const imageTokens = [];
    pre = pre.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
      const idx = imageTokens.length;
      imageTokens.push({ alt: alt.trim(), src: src.trim() });
      return `@@IMG_TOKEN_${idx}@@`;
    });

    const mathBlocks = [];
    pre = pre.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
      const idx = mathBlocks.length;
      mathBlocks.push({ display: true, expr: expr.trim() });
      return `@@MATH_BLOCK_${idx}@@`;
    });
    pre = pre.replace(/(?<!\$)\$(?!\$)([^\n$]+?)(?<!\$)\$(?!\$)/g, (_, expr) => {
      const idx = mathBlocks.length;
      mathBlocks.push({ display: false, expr: expr.trim() });
      return `@@MATH_INLINE_${idx}@@`;
    });

    // Protect inline code spans before CJK emphasis conversion
    const codeTokens = [];
    pre = pre.replace(/`([^`\n]+)`/g, (full) => {
      const idx = codeTokens.length;
      codeTokens.push(full);
      return `@@CODE_TOKEN_${idx}@@`;
    });

    // Convert **bold** and *italic* cleanly so CommonMark flanking rules never leave raw '*' next to CJK punctuation
    pre = pre.replace(/\*\*(?!\s)((?:(?!\*\*)[^\n])+?)(?<!\s)\*\*/g, "<strong>$1</strong>");
    pre = pre.replace(/(?<!\*)\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*)/g, "<em>$1</em>");

    pre = pre.replace(/@@CODE_TOKEN_(\d+)@@/g, (_, idxStr) => codeTokens[Number(idxStr)] || "");

    let html = window.marked ? window.marked.parse(pre) : pre;

    html = html.replace(/@@MATH_(BLOCK|INLINE)_(\d+)@@/g, (_, kind, idxStr) => {
      const item = mathBlocks[Number(idxStr)];
      if (!item) return "";
      if (window.katex) {
        try {
          return window.katex.renderToString(item.expr, {
            displayMode: item.display,
            throwOnError: false,
          });
        } catch {
          return item.display ? `$$${item.expr}$$` : `$${item.expr}$`;
        }
      }
      return item.display ? `$$${item.expr}$$` : `$${item.expr}$`;
    });

    html = html.replace(/@@IMG_TOKEN_(\d+)@@/g, (_, idxStr) => {
      const img = imageTokens[Number(idxStr)];
      if (!img) return "";
      return `<img src="${escapeHtml(img.src)}" data-raw-caption="${escapeHtml(img.alt)}" alt="${escapeHtml(img.alt)}" />`;
    });

    return html;
  }

  function enhanceChapterBody(container, chapter) {
    const chapterImages = [];
    container.querySelectorAll("p > img").forEach((img) => {
      const p = img.parentElement;
      const rawCaption = img.getAttribute("data-raw-caption") || img.getAttribute("alt") || "";
      const src = img.getAttribute("src");
      const figIndex = chapterImages.length;
      chapterImages.push({ src, caption: rawCaption, chapterId: chapter.id });

      const figure = document.createElement("figure");
      const cls = ["museum-figure"];
      if (isEtchingPlate(src)) cls.push("plate-etching");
      if (isWidePlate(src)) cls.push("plate-wide");
      else cls.push("plate-portrait");
      const hasGlb = Boolean(getModelSrc(src));
      const has3d = hasGlb || Boolean(getDepthSrc(src));
      if (has3d) cls.push("has-3d");
      figure.className = cls.join(" ");
      const fig3dBadge = hasGlb
        ? '<span class="fig-3d-tag fig-glb-tag" title="点击进入 360° 可旋转真 3D 文物展台">360° 真 3D</span>'
        : has3d
          ? '<span class="fig-3d-tag" title="点击进入 AI 深度 3D 立体鉴赏">3D 立体</span>'
          : "";
      figure.innerHTML = `
        <img src="${escapeHtml(src)}" alt="${escapeHtml(rawCaption)}" loading="lazy" />
        <figcaption>
          <span>${renderInlineMath(rawCaption)}</span>
          <span class="fig-actions">
            ${fig3dBadge}
            <span class="fig-zoom-hint" title="点击全屏细赏" aria-label="全屏放大">
              <svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px">
                <polyline points="15 3 21 3 21 9"></polyline>
                <polyline points="9 21 3 21 3 15"></polyline>
                <line x1="21" y1="3" x2="14" y2="10"></line>
                <line x1="3" y1="21" x2="10" y2="14"></line>
              </svg>
            </span>
          </span>
        </figcaption>
      `;
      const figImg = figure.querySelector("img");
      figImg.addEventListener("load", () => {
        if (figImg.naturalWidth > 0 && figImg.naturalHeight > 0) {
          const ratio = figImg.naturalWidth / figImg.naturalHeight;
          if (ratio > 1.2) {
            figure.classList.add("plate-wide");
            figure.classList.remove("plate-portrait");
          }
        }
      });
      figure.addEventListener("click", () => openLightbox(chapterImages, figIndex));
      p.replaceWith(figure);
    });

    const headings = Array.from(container.querySelectorAll("h3"));
    headings.forEach((h3) => {
      if (h3.textContent.includes("本回物理家底")) {
        const box = document.createElement("div");
        box.className = "takeaways-box";
        h3.parentNode.insertBefore(box, h3);
        box.appendChild(h3);
        let next = box.nextElementSibling;
        while (next && next.tagName !== "HR" && next.tagName !== "H3") {
          const toMove = next;
          next = next.nextElementSibling;
          box.appendChild(toMove);
        }
      }
    });

    container.querySelectorAll("table").forEach((tbl) => {
      const headers = Array.from(tbl.querySelectorAll("thead th")).map((th) => th.textContent.trim());
      tbl.querySelectorAll("tbody tr").forEach((tr) => {
        Array.from(tr.children).forEach((td, i) => {
          if (headers[i]) td.setAttribute("data-label", headers[i]);
        });
      });
      const wrap = document.createElement("div");
      wrap.className = "table-wrap";
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });

    // Apply classic fine-press drop cap only when first paragraph starts with a CJK character
    const firstP = container.querySelector(":scope > p");
    if (firstP && /^[\u4e00-\u9fff]/.test(firstP.textContent.trim())) {
      firstP.classList.add("has-dropcap");
    }

    // Build desktop right-hand section outline
    const outlineEl = document.getElementById("outline-links");
    if (outlineEl) {
      outlineEl.innerHTML = "";
      const secHeads = Array.from(container.querySelectorAll("h3"));
      secHeads.forEach((h3, i) => {
        const anchorId = `sec-${chapter.id}-${i}`;
        h3.id = anchorId;
        const btn = document.createElement("button");
        btn.className = i === 0 ? "outline-link active" : "outline-link";
        btn.dataset.target = anchorId;
        btn.textContent = h3.textContent.replace(/^【|】$/g, "");
        btn.addEventListener("click", () => {
          const top = h3.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top, behavior: "smooth" });
        });
        outlineEl.appendChild(btn);
      });
    }
  }

  async function openChapter(chapterId, updateHash = true) {
    const idx = PUBLISHED_CHAPTERS.findIndex((c) => c.id === chapterId);
    const ch = idx >= 0 ? PUBLISHED_CHAPTERS[idx] : PUBLISHED_CHAPTERS[0];
    if (!ch) return;

    currentChapterId = ch.id;
    localStorage.setItem("phys_last_chapter", ch.id);

    document.getElementById("chapter-breadcrumb").textContent =
      ch.volumeId === "prologue" ? `${ch.volumeNum} · ${ch.volumeTitle}` : `${ch.volumeNum} · ${ch.volumeTitle} · ${ch.label}`;
    document.getElementById("chapter-title").textContent = ch.title;
    document.getElementById("chapter-meta").innerHTML = `
      <span>年代：${ch.era}</span>
      <span>约 ${ch.wordCount.toLocaleString()} 字</span>
      <span>阅读约 ${ch.readMinutes} 分钟</span>
    `;

    setupChapterAudio(ch);

    const prevBtn = document.getElementById("btn-prev-chapter");
    const nextBtn = document.getElementById("btn-next-chapter");
    if (idx > 0) {
      const prev = PUBLISHED_CHAPTERS[idx - 1];
      prevBtn.hidden = false;
      document.getElementById("prev-chapter-name").textContent = `${prev.label} · ${prev.title}`;
      prevBtn.onclick = () => openChapter(prev.id);
    } else {
      prevBtn.hidden = true;
    }
    if (idx < PUBLISHED_CHAPTERS.length - 1) {
      const next = PUBLISHED_CHAPTERS[idx + 1];
      nextBtn.hidden = false;
      document.getElementById("next-chapter-name").textContent = `${next.label} · ${next.title}`;
      nextBtn.onclick = () => openChapter(next.id);
    } else {
      nextBtn.hidden = true;
    }

    tocList.querySelectorAll(".toc-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.chapterId === ch.id);
    });

    switchView("reader", false);
    const volId = ch.volumeId || "prologue";
    document.body.dataset.volume = volId;
    renderChapterCrest(volId);
    if (updateHash) {
      history.replaceState(null, "", `#chapter-${ch.id}`);
    }
    window.scrollTo({ top: 0, behavior: "instant" });

    const bodyEl = document.getElementById("chapter-body");
    const dossierEl = document.getElementById("chapter-dossier");
    if (dossierEl) {
      dossierEl.hidden = true;
      dossierEl.open = false;
      dossierEl.innerHTML = "";
    }
    if (!chapterCache.has(ch.id)) {
      bodyEl.innerHTML = `<p style="color:var(--ink-muted);text-align:center;padding:40px 0;">正在展开卷帙…</p>`;
    }
    try {
      const payload = await loadChapterPayload(ch.id);
      if (currentChapterId !== ch.id) return;
      bodyEl.innerHTML = renderMarkdownWithMath(payload.markdown);
      enhanceChapterBody(bodyEl, ch);
      renderChapterDossier(payload.dossier, ch);
    } catch (err) {
      if (currentChapterId !== ch.id) return;
      bodyEl.innerHTML = `<p style="color:var(--seal-red);text-align:center;padding:40px 0;">章节加载失败，请刷新重试。</p>`;
    }
  }

  // Collapsible Archival Evidence & Sources Dossier (Collapsed by Default)
  function renderChapterDossier(dossier, ch) {
    const dossierEl = document.getElementById("chapter-dossier");
    if (!dossierEl) return;
    if (!dossier) {
      dossierEl.hidden = true;
      dossierEl.open = false;
      dossierEl.innerHTML = "";
      return;
    }

    const evList = dossier.evidence || [];
    const noteList = dossier.notes || [];
    const priList = dossier.primary || [];
    const secList = dossier.secondary || [];
    const counts = [];
    if (evList.length) counts.push(`${evList.length} 项定量实证`);
    if (noteList.length) counts.push(`${noteList.length} 则史料考辨`);
    if (priList.length) counts.push(`${priList.length} 篇原始文献`);
    if (secList.length) counts.push(`${secList.length} 部史学参考`);

    const evidenceHtml = evList.length
      ? `<div class="dossier-section">
          <h4 class="dossier-subhead"><span>核心实验与观测实证</span><span class="dossier-subhead-en">EMPIRICAL EVIDENCE</span></h4>
          <div class="dossier-evidence-grid">
            ${evList
              .map(
                (e) => `
              <div class="dossier-evidence-item">
                <div class="dossier-metric">${escapeHtml(e.metric)}</div>
                <p class="dossier-detail">${escapeHtml(e.detail)}</p>
              </div>`
              )
              .join("")}
          </div>
        </div>`
      : "";

    const notesHtml = noteList.length
      ? `<div class="dossier-section">
          <h4 class="dossier-subhead"><span>史料考辨与传闻辨伪</span><span class="dossier-subhead-en">HISTORIOGRAPHICAL NOTES</span></h4>
          <div class="dossier-notes-list">
            ${noteList
              .map(
                (n) => `
              <div class="dossier-note-card">
                <div class="dossier-note-head">
                  <span class="dossier-tag">${escapeHtml(n.tag || "史料考辨")}</span>
                  <span class="dossier-note-title">${escapeHtml(n.title)}</span>
                </div>
                <p class="dossier-note-text">${escapeHtml(n.text)}</p>
              </div>`
              )
              .join("")}
          </div>
        </div>`
      : "";

    const renderPrimaryBibItem = (p) => {
      const safeTitle = escapeHtml(p.title);
      const safeUrl = p.url ? escapeHtml(p.url) : "";
      const titleHtml = safeUrl
        ? `<a class="bib-title-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer" title="在新标签页查阅原始文献"><em class="bib-orig-title">${safeTitle}</em></a>`
        : `<em class="bib-orig-title">${safeTitle}</em>`;
      const linkBtnHtml = safeUrl
        ? `<a class="bib-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.linkLabel || "查阅原文")} <span class="bib-link-arrow" aria-hidden="true">↗</span></a>`
        : "";
      return `
        <li class="dossier-bib-item">
          <span class="bib-year">${escapeHtml(p.year)}</span>
          <div class="bib-body">
            <div class="bib-main">
              <span class="bib-author">${escapeHtml(p.author)}</span>
              ${titleHtml}
              ${p.zhTitle ? `<span class="bib-zh-title">${escapeHtml(p.zhTitle)}</span>` : ""}
            </div>
            <div class="bib-venue-row">
              <span class="bib-venue">${escapeHtml(p.venue)}</span>
              ${linkBtnHtml}
            </div>
          </div>
        </li>`;
    };

    const primaryHtml = priList.length
      ? `<div class="dossier-section">
          <h4 class="dossier-subhead"><span>一手原始文献</span><span class="dossier-subhead-en">PRIMARY SOURCES</span></h4>
          <ul class="dossier-bib-list">
            ${priList.map(renderPrimaryBibItem).join("")}
          </ul>
        </div>`
      : "";

    const secondaryHtml = secList.length
      ? `<div class="dossier-section">
          <h4 class="dossier-subhead"><span>权威物理学史参考</span><span class="dossier-subhead-en">SECONDARY LITERATURE</span></h4>
          <ul class="dossier-bib-list secondary">
            ${secList
              .map(
                (s) => `
              <li class="dossier-bib-item">
                <span class="bib-year">${escapeHtml(s.year)}</span>
                <div class="bib-body">
                  <div class="bib-main">
                    <span class="bib-author">${escapeHtml(s.author)}</span>
                    <span class="bib-sec-title">${escapeHtml(s.title)}</span>
                  </div>
                  <div class="bib-venue">${escapeHtml(s.venue)}</div>
                </div>
              </li>`
              )
              .join("")}
          </ul>
        </div>`
      : "";

    dossierEl.open = false;
    dossierEl.hidden = false;
    dossierEl.innerHTML = `
      <summary class="dossier-summary">
        <div class="dossier-summary-left">
          <span class="dossier-kicker">ARCHIVAL DOSSIER · 实证档案</span>
          <span class="dossier-heading">本回史料实证与文献考据</span>
          <span class="dossier-counts">${counts.join(" · ")}</span>
        </div>
        <span class="dossier-toggle-pill" aria-hidden="true">
          <span class="pill-closed">展开考据</span>
          <span class="pill-open">收起档案</span>
          <svg class="ui-icon dossier-chevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>
        </span>
      </summary>
      <div class="dossier-content">
        ${evidenceHtml}
        ${notesHtml}
        ${primaryHtml}
        ${secondaryHtml}
        <div class="dossier-footer-bar">
          <span class="dossier-footnote">注：本匣所录文献与数据均核自原著及专业科学史文献，与评书正文互为表里。</span>
          <button type="button" class="text-link-btn dossier-all-btn">浏览全馆文献总录 →</button>
        </div>
      </div>
    `;

    const allBtn = dossierEl.querySelector(".dossier-all-btn");
    if (allBtn) {
      allBtn.addEventListener("click", () => switchView("sources"));
    }

    // Add anchor in right-hand outline so readers can jump & auto-expand
    const outlineEl = document.getElementById("outline-links");
    if (outlineEl) {
      const btn = document.createElement("button");
      btn.className = "outline-link outline-dossier-link";
      btn.dataset.target = "chapter-dossier";
      btn.textContent = "史料实证与文献";
      btn.addEventListener("click", () => {
        dossierEl.open = true;
        const top = dossierEl.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: "smooth" });
      });
      outlineEl.appendChild(btn);
    }
  }

  // Gallery View
  const CATEGORY_NAMES = {
    portrait: "巨匠肖像",
    manuscript: "手稿与古籍",
    instrument: "科学仪器",
  };

  function renderGallery() {
    const grid = document.getElementById("gallery-grid");
    let items = currentFilter === "all"
      ? DATA.gallery
      : currentFilter === "3d"
        ? DATA.gallery.filter((g) => Boolean(getModelSrc(g.src)) || Boolean(getDepthSrc(g.src)))
        : DATA.gallery.filter((g) => g.category === currentFilter);

    if (currentFilter === "3d") {
      items = [...items].sort((a, b) => Number(Boolean(getModelSrc(b.src))) - Number(Boolean(getModelSrc(a.src))));
    }

    grid.innerHTML = "";
    items.forEach((item, idx) => {
      const card = document.createElement("article");
      card.className = "gallery-card";
      const etchingCls = isEtchingPlate(item.src) ? " plate-etching" : "";
      const hasGlb = Boolean(getModelSrc(item.src));
      const has3d = hasGlb || Boolean(getDepthSrc(item.src));
      const badgeHtml = hasGlb
        ? '<span class="badge-3d badge-glb" title="点击进入 360° 可旋转真 3D 文物展台">360° 真 3D</span>'
        : has3d
          ? '<span class="badge-3d" title="点击进入 AI 深度 3D 立体鉴赏">3D 立体</span>'
          : "";
      card.innerHTML = `
        <div class="gallery-thumb${etchingCls}${has3d ? " has-3d" : ""}">
          ${badgeHtml}
          <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.caption)}" loading="lazy" />
        </div>
        <div class="gallery-card-meta">
          <span>${CATEGORY_NAMES[item.category] || "馆藏"}</span>
          <span>${escapeHtml(item.chapterLabel)}</span>
        </div>
        <p class="gallery-card-caption">${renderInlineMath(item.caption)}</p>
        <button class="gallery-card-link">阅读：${escapeHtml(item.chapterTitle)}</button>
      `;
      card.querySelector(".gallery-thumb").addEventListener("click", () => openLightbox(items, idx));
      card.querySelector(".gallery-card-link").addEventListener("click", () => openChapter(item.chapterId));
      grid.appendChild(card);
    });
  }

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderGallery();
    });
  });

  // Sources & Historiography Hall View
  async function renderSourcesView() {
    const listEl = document.getElementById("sources-list");
    const statsEl = document.getElementById("sources-summary-stats");
    if (!listEl) return;

    if (!sourcesIndex) {
      listEl.innerHTML = `<div class="sources-loading">正在调阅全馆文献总录…</div>`;
    }
    const db = await ensureSourcesIndex();
    if (currentView !== "sources") return;

    const st = db.stats || {};
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="src-stat"><strong>${st.primarySourceCount || 0}</strong><span>一手原始文献</span></div>
        <div class="src-stat"><strong>${st.evidenceCount || 0}</strong><span>定量实验实证</span></div>
        <div class="src-stat"><strong>${st.noteCount || 0}</strong><span>史料考辨辨伪</span></div>
        <div class="src-stat"><strong>${st.secondarySourceCount || 0}</strong><span>权威史学参考</span></div>
      `;
    }

    const filteredChapters = (db.chapters || []).filter((ch) =>
      currentSourceVol === "all" ? true : ch.volumeId === currentSourceVol
    );

    listEl.innerHTML = "";
    let renderedAny = false;

    filteredChapters.forEach((ch) => {
      const showPrimary = currentSourceType === "all" || currentSourceType === "primary";
      const showNotes = currentSourceType === "all" || currentSourceType === "notes";
      const showEvidence = currentSourceType === "all" || currentSourceType === "evidence";
      const showSecondary = currentSourceType === "all" || currentSourceType === "secondary";

      const pList = showPrimary ? (ch.primary || []) : [];
      const nList = showNotes ? (ch.notes || []) : [];
      const eList = showEvidence ? (ch.evidence || []) : [];
      const sList = showSecondary ? (ch.secondary || []) : [];

      if (!pList.length && !nList.length && !eList.length && !sList.length) return;
      renderedAny = true;

      const card = document.createElement("article");
      card.className = `sources-chapter-card vol-accent-${ch.volumeId}`;

      const parts = [];
      if (pList.length) {
        parts.push(`
          <div class="src-group">
            <div class="src-group-label">一手原始文献 · Primary Sources</div>
            <ul class="dossier-bib-list">
              ${pList
                .map((p) => {
                  const safeTitle = escapeHtml(p.title);
                  const safeUrl = p.url ? escapeHtml(p.url) : "";
                  const titleHtml = safeUrl
                    ? `<a class="bib-title-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer" title="在新标签页查阅原始文献"><em class="bib-orig-title">${safeTitle}</em></a>`
                    : `<em class="bib-orig-title">${safeTitle}</em>`;
                  const linkBtnHtml = safeUrl
                    ? `<a class="bib-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.linkLabel || "查阅原文")} <span class="bib-link-arrow" aria-hidden="true">↗</span></a>`
                    : "";
                  return `
                <li class="dossier-bib-item">
                  <span class="bib-year">${escapeHtml(p.year)}</span>
                  <div class="bib-body">
                    <div class="bib-main">
                      <span class="bib-author">${escapeHtml(p.author)}</span>
                      ${titleHtml}
                      ${p.zhTitle ? `<span class="bib-zh-title">${escapeHtml(p.zhTitle)}</span>` : ""}
                    </div>
                    <div class="bib-venue-row">
                      <span class="bib-venue">${escapeHtml(p.venue)}</span>
                      ${linkBtnHtml}
                    </div>
                  </div>
                </li>`;
                })
                .join("")}
            </ul>
          </div>
        `);
      }
      if (eList.length) {
        parts.push(`
          <div class="src-group">
            <div class="src-group-label">核心实验与观测实证 · Empirical Evidence</div>
            <div class="dossier-evidence-grid">
              ${eList
                .map(
                  (e) => `
                <div class="dossier-evidence-item">
                  <div class="dossier-metric">${escapeHtml(e.metric)}</div>
                  <p class="dossier-detail">${escapeHtml(e.detail)}</p>
                </div>`
                )
                .join("")}
            </div>
          </div>
        `);
      }
      if (nList.length) {
        parts.push(`
          <div class="src-group">
            <div class="src-group-label">史料考辨与传闻辨伪 · Historiographical Notes</div>
            <div class="dossier-notes-list">
              ${nList
                .map(
                  (n) => `
                <div class="dossier-note-card">
                  <div class="dossier-note-head">
                    <span class="dossier-tag">${escapeHtml(n.tag || "史料考辨")}</span>
                    <span class="dossier-note-title">${escapeHtml(n.title)}</span>
                  </div>
                  <p class="dossier-note-text">${escapeHtml(n.text)}</p>
                </div>`
                )
                .join("")}
            </div>
          </div>
        `);
      }
      if (sList.length) {
        parts.push(`
          <div class="src-group">
            <div class="src-group-label">权威物理学史参考 · Secondary Literature</div>
            <ul class="dossier-bib-list secondary">
              ${sList
                .map(
                  (s) => `
                <li class="dossier-bib-item">
                  <span class="bib-year">${escapeHtml(s.year)}</span>
                  <div class="bib-body">
                    <div class="bib-main">
                      <span class="bib-author">${escapeHtml(s.author)}</span>
                      <span class="bib-sec-title">${escapeHtml(s.title)}</span>
                    </div>
                    <div class="bib-venue">${escapeHtml(s.venue)}</div>
                  </div>
                </li>`
                )
                .join("")}
            </ul>
          </div>
        `);
      }

      card.innerHTML = `
        <header class="src-ch-head">
          <div>
            <div class="src-ch-meta">
              <span class="src-ch-label">${escapeHtml(ch.chapterLabel)}</span>
              <span class="src-ch-era">${escapeHtml(ch.era)}</span>
            </div>
            <h2 class="src-ch-title">${escapeHtml(ch.chapterTitle)}</h2>
          </div>
          <button type="button" class="src-goto-btn" data-chapter-id="${escapeHtml(ch.chapterId)}">前往本回正文 →</button>
        </header>
        <div class="src-ch-body">${parts.join("")}</div>
      `;

      card.querySelector(".src-goto-btn").addEventListener("click", () => openChapter(ch.chapterId));
      listEl.appendChild(card);
    });

    if (!renderedAny) {
      listEl.innerHTML = `<div class="sources-loading">当前筛选条件下暂无档案条目。</div>`;
    }
  }

  document.querySelectorAll(".src-type-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".src-type-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentSourceType = btn.dataset.srcType;
      renderSourcesView();
    });
  });

  document.querySelectorAll(".src-vol-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".src-vol-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentSourceVol = btn.dataset.srcVol;
      renderSourcesView();
    });
  });

  // View Switching
  function switchView(view, updateHash = true) {
    currentView = view;
    viewHome.hidden = view !== "home";
    viewReader.hidden = view !== "reader";
    viewGallery.hidden = view !== "gallery";
    if (viewSources) viewSources.hidden = view !== "sources";
    if (viewObservatory) viewObservatory.hidden = view !== "observatory";
    if (viewPapercraft) viewPapercraft.hidden = view !== "papercraft";
    document.body.classList.toggle("view-is-observatory", view === "observatory");
    document.body.classList.toggle("view-is-papercraft", view === "papercraft");

    navTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.view === view);
    });

    if (view === "gallery") renderGallery();
    if (view === "sources") renderSourcesView();
    if (observatory) {
      if (view === "observatory") observatory.activate();
      else observatory.deactivate();
    }
    if (papercraftFrame) {
      if (view === "papercraft") {
        if (!papercraftLoaded) {
          papercraftLoaded = true;
          papercraftFrame.src = papercraftFrame.dataset.src || "papercraft/index.html";
        } else {
          papercraftFrame.contentWindow?.postMessage({ type: "dsh-papercraft-resume" }, "*");
        }
      } else if (papercraftLoaded) {
        papercraftFrame.contentWindow?.postMessage({ type: "dsh-papercraft-pause" }, "*");
      }
    }
    if (view !== "reader") {
      stopChapterAudio();
      progressBar.style.transform = "scaleX(0)";
      delete document.body.dataset.volume;
    }
    if (updateHash) history.replaceState(null, "", `#${view}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  navTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const v = tab.dataset.view;
      if (v === "reader") openChapter(currentChapterId);
      else switchView(v);
    });
  });

  document.getElementById("brand-link").addEventListener("click", (e) => {
    e.preventDefault();
    switchView("home");
  });
  document.getElementById("btn-open-gallery").addEventListener("click", () => switchView("gallery"));
  document.getElementById("btn-open-papercraft")?.addEventListener("click", () => switchView("papercraft"));

  window.addEventListener("message", (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "dsh-open-chapter" && msg.chapterId) {
      openChapter(String(msg.chapterId));
    }
  });

  const heroPlate = document.querySelector(".museum-frame-hero, .hero-plate");
  if (heroPlate) {
    heroPlate.addEventListener("click", () => {
      openLightbox([{
        src: heroPlate.dataset.lightboxSrc,
        caption: heroPlate.dataset.lightboxCaption,
        chapterId: "01",
      }], 0);
    });
  }

  document.getElementById("btn-theme").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "night" ? "day" : "night";
    applyTheme(next);
  });
  document.getElementById("btn-font-dec").addEventListener("click", () => applyFontSize(currentFontSize - 1));
  document.getElementById("btn-font-inc").addEventListener("click", () => applyFontSize(currentFontSize + 1));

  // GPU scaleX Reading Progress + Outline Scroll Spy
  window.addEventListener("scroll", () => {
    if (currentView !== "reader") return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;

    const outlineLinks = document.querySelectorAll(".outline-link");
    if (outlineLinks.length) {
      let activeId = outlineLinks[0].dataset.target;
      outlineLinks.forEach((link) => {
        const el = document.getElementById(link.dataset.target);
        if (el && el.getBoundingClientRect().top <= 120) {
          activeId = link.dataset.target;
        }
      });
      outlineLinks.forEach((link) => {
        link.classList.toggle("active", link.dataset.target === activeId);
      });
    }
  }, { passive: true });

  // Full-Text & Gallery Instant Archive Search
  const searchModal = document.getElementById("search-modal");
  const searchInput = document.getElementById("search-input");
  const searchResults = document.getElementById("search-results");

  function openSearch() {
    searchModal.hidden = false;
    document.body.style.overflow = "hidden";
    searchInput.value = "";
    renderSearchResults("");
    ensureSearchIndex().then(() => {
      if (!searchModal.hidden && searchInput.value.trim()) {
        renderSearchResults(searchInput.value);
      }
    });
    setTimeout(() => searchInput.focus(), 20);
  }

  function closeSearch() {
    searchModal.hidden = true;
    document.body.style.overflow = "";
  }

  function highlightTerm(text, query) {
    const safe = escapeHtml(text);
    const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(escapedQ, "gi"), (m) => `<mark>${m}</mark>`);
  }

  function renderSearchResults(rawQuery) {
    const q = rawQuery.trim();
    if (!q) {
      searchResults.innerHTML = `
        <div class="search-empty">
          试试检索：<strong>牛顿</strong>、<strong>熵</strong>、<strong>八角分</strong>、<strong>赫维赛德</strong>、<strong>普里斯特利</strong>、<strong>772</strong>
        </div>
      `;
      return;
    }
    const lowerQ = q.toLowerCase();
    const hits = [];

    PUBLISHED_CHAPTERS.forEach((ch) => {
      const plain = (searchIndex && searchIndex.get(ch.id)) || "";
      const inTitle = ch.title.toLowerCase().includes(lowerQ) || (ch.hook && ch.hook.toLowerCase().includes(lowerQ));
      const idx = plain.toLowerCase().indexOf(lowerQ);
      if (inTitle || idx >= 0) {
        let snippet = ch.hook || plain.slice(0, 90);
        if (idx >= 0) {
          const start = Math.max(0, idx - 32);
          const end = Math.min(plain.length, idx + q.length + 56);
          snippet = (start > 0 ? "…" : "") + plain.slice(start, end) + (end < plain.length ? "…" : "");
        }
        hits.push({
          type: "chapter",
          tag: `${ch.volumeNum} · ${ch.label}`,
          title: ch.title,
          snippet,
          chapterId: ch.id,
        });
      }
    });

    DATA.gallery.forEach((g) => {
      if (g.caption.toLowerCase().includes(lowerQ)) {
        hits.push({
          type: "gallery",
          tag: `馆藏图录 · ${CATEGORY_NAMES[g.category] || "藏品"}`,
          title: g.caption.split("（")[0].split("：")[0],
          snippet: g.caption,
          item: g,
        });
      }
    });

    if (!hits.length) {
      searchResults.innerHTML = `<div class="search-empty">未在已成稿的 ${DATA.stats.publishedChapters} 回与 ${DATA.stats.galleryCount} 幅馆藏中找到“${escapeHtml(q)}”</div>`;
      return;
    }

    searchResults.innerHTML = "";
    hits.slice(0, 14).forEach((h) => {
      const btn = document.createElement("button");
      btn.className = "search-hit";
      btn.innerHTML = `
        <div class="search-hit-head">
          <span>${highlightTerm(h.title, q)}</span>
          <span class="search-hit-tag">${escapeHtml(h.tag)}</span>
        </div>
        <div class="search-hit-snippet">${highlightTerm(h.snippet, q)}</div>
      `;
      btn.addEventListener("click", () => {
        closeSearch();
        if (h.type === "chapter") openChapter(h.chapterId);
        else openLightbox([h.item], 0);
      });
      searchResults.appendChild(btn);
    });
  }

  document.getElementById("btn-search-open").addEventListener("click", openSearch);
  document.getElementById("btn-search-close").addEventListener("click", closeSearch);
  document.getElementById("search-backdrop").addEventListener("click", closeSearch);
  searchInput.addEventListener("input", (e) => renderSearchResults(e.target.value));

  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && searchModal.hidden && lightbox.hidden && document.activeElement.tagName !== "INPUT") {
      e.preventDefault();
      openSearch();
    } else if (e.key === "Escape" && !searchModal.hidden) {
      closeSearch();
    }
  });

  // Lightbox (+ 360° True 3D GLB Stage & 2.5D AI Depth Relief Stage)
  function setLightboxMode(mode, item) {
    const modelSrc = item ? getModelSrc(item.src) : null;
    const depthSrc = item ? getDepthSrc(item.src) : null;
    const canGlb = Boolean(modelSrc && glbStage && lbGlbContainer);
    const canDepth = Boolean(depthSrc && depthStage && depthStage.ready && lbDepthCanvas);

    let target = mode;
    if (target === "glb" && !canGlb) target = canDepth ? "depth" : "2d";
    if (target === "depth" && !canDepth) target = "2d";
    lbMode = target;

    // Stop inactive render loops
    if (target !== "depth" && depthStage) depthStage.stop();
    if (target !== "glb" && glbStage) glbStage.stop();

    if (lbDepthCanvas) lbDepthCanvas.hidden = true;
    if (lbGlbContainer) lbGlbContainer.hidden = true;
    lbImg.hidden = false;

    // Toolbar buttons visibility & state
    if (lbGlbToggleBtn) {
      lbGlbToggleBtn.hidden = !canGlb;
      lbGlbToggleBtn.classList.toggle("active", target === "glb");
      lbGlbToggleBtn.textContent = target === "glb" ? "360° 真 3D（展台中）" : "360° 真 3D 模型";
    }
    if (lbGlbResetBtn) {
      lbGlbResetBtn.hidden = target !== "glb";
    }
    if (lb3dToggleBtn) {
      lb3dToggleBtn.hidden = !canDepth;
      lb3dToggleBtn.classList.toggle("active", target === "depth");
      if (target === "depth") {
        lb3dToggleBtn.textContent = "切换平面原迹";
      } else {
        lb3dToggleBtn.textContent = canGlb ? "2.5D 浮雕画" : "3D 立体鉴赏";
      }
    }
    lbZoomBtn.hidden = target === "glb";

    if (target === "glb") {
      lbStage.classList.remove("zoomed");
      lbZoomBtn.textContent = "放大细节";
      lbImg.hidden = true;
      lbGlbContainer.hidden = false;
      if (!glbStage.renderer) {
        lbGlbContainer.innerHTML = '<div class="lb-glb-loading">正在唤醒纯 Rust 360° 立体文物展台…</div>';
      }
      if (lb3dHint) {
        lb3dHint.textContent = "拖拽 360° 自由旋转 · 滚轮拉近可直视筒内凹面主镜 · 双击重置视角";
        lb3dHint.hidden = false;
      }
      glbStage.load(modelSrc).then((ok) => {
        if (!ok && lbMode === "glb" && !lightbox.hidden) {
          setLightboxMode(canDepth ? "depth" : "2d", item);
        }
      });
    } else if (target === "depth") {
      lbStage.classList.remove("zoomed");
      lbZoomBtn.textContent = "放大细节";
      if (lb3dHint) {
        lb3dHint.textContent = "移动鼠标或轻滑画面，感受 AI 深度立体跃出";
        lb3dHint.hidden = false;
      }
      depthStage.load(item.src, depthSrc).then((ok) => {
        if (!ok || lbMode !== "depth" || lightbox.hidden) return;
        lbImg.hidden = true;
        lbDepthCanvas.hidden = false;
      });
    } else {
      if (lb3dHint) lb3dHint.hidden = true;
    }
  }

  function openLightbox(items, index) {
    lightboxItems = items;
    lightboxIndex = index;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    renderLightbox();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lbMode = "2d";
    if (depthStage) depthStage.stop();
    if (glbStage) glbStage.stop();
    if (lbDepthCanvas) lbDepthCanvas.hidden = true;
    if (lbGlbContainer) lbGlbContainer.hidden = true;
    lbImg.hidden = false;
    if (lb3dHint) lb3dHint.hidden = true;
    lbStage.classList.remove("zoomed");
    lbZoomBtn.textContent = "放大细节";
    lbZoomBtn.hidden = false;
    document.body.style.overflow = "";
  }

  function renderLightbox() {
    const item = lightboxItems[lightboxIndex];
    if (!item) return;
    lbStage.classList.remove("zoomed");
    lbZoomBtn.textContent = "放大细节";
    lbImg.src = item.src;
    lbImg.alt = item.caption || "";
    lbCaption.innerHTML = renderInlineMath(item.caption || "");
    lbCounter.textContent = lightboxItems.length > 1 ? `${lightboxIndex + 1} / ${lightboxItems.length}` : "高清藏品";

    document.getElementById("lb-prev").hidden = lightboxItems.length <= 1;
    document.getElementById("lb-next").hidden = lightboxItems.length <= 1;

    if (item.chapterId && currentView !== "reader") {
      lbGotoBtn.hidden = false;
      lbGotoBtn.onclick = () => {
        closeLightbox();
        openChapter(item.chapterId);
      };
    } else {
      lbGotoBtn.hidden = true;
    }

    // Prefer true 360° 3D GLB stage when available, else AI 2.5D depth relief, else 2D plate
    if (getModelSrc(item.src)) {
      setLightboxMode("glb", item);
    } else if (getDepthSrc(item.src)) {
      setLightboxMode("depth", item);
    } else {
      setLightboxMode("2d", item);
    }
  }

  function toggleZoom() {
    if (lbMode === "glb") return;
    if (lbMode === "depth") {
      setLightboxMode("2d", lightboxItems[lightboxIndex]);
    }
    const zoomed = lbStage.classList.toggle("zoomed");
    lbZoomBtn.textContent = zoomed ? "还原尺寸" : "放大细节";
  }

  if (lbGlbToggleBtn) {
    lbGlbToggleBtn.addEventListener("click", () => {
      const item = lightboxItems[lightboxIndex];
      setLightboxMode(lbMode === "glb" ? "2d" : "glb", item);
    });
  }
  if (lbGlbResetBtn) {
    lbGlbResetBtn.addEventListener("click", () => {
      if (glbStage) glbStage.resetView();
    });
  }
  if (lb3dToggleBtn) {
    lb3dToggleBtn.addEventListener("click", () => {
      const item = lightboxItems[lightboxIndex];
      setLightboxMode(lbMode === "depth" ? "2d" : "depth", item);
    });
  }
  lbZoomBtn.addEventListener("click", toggleZoom);
  lbImg.addEventListener("click", toggleZoom);
  document.getElementById("lb-close").addEventListener("click", closeLightbox);
  document.getElementById("lb-prev").addEventListener("click", () => {
    lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
    renderLightbox();
  });
  document.getElementById("lb-next").addEventListener("click", () => {
    lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
    renderLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft" && lightboxItems.length > 1) {
      lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
      renderLightbox();
    }
    if (e.key === "ArrowRight" && lightboxItems.length > 1) {
      lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
      renderLightbox();
    }
  });

  // Boot
  initStaticViews();

  function handleHash() {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash.startsWith("chapter-")) openChapter(hash.replace("chapter-", ""), false);
    else if (hash === "gallery") switchView("gallery", false);
    else if (hash === "sources") switchView("sources", false);
    else if (hash === "observatory") switchView("observatory", false);
    else if (hash === "papercraft") switchView("papercraft", false);
    else if (hash === "reader") openChapter(currentChapterId, false);
    else switchView("home", false);
  }

  if (document.readyState === "complete") handleHash();
  else window.addEventListener("load", handleHash);
})();
