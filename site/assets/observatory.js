/* ============================================================
   DSH 穹顶观星台 · Celestial Dome Observatory + NASA Deep-Space Theater
   - WebGL Real-Time ESO 360° Milky Way Panorama (J2000 Eq->Galactic shader)
   - Real J2000 star catalog + 30 constellations + solar system ephemerides
   - NASA / JWST / Hubble / Chandra / EHT / Cassini HD plates on Star Cards
   - Dedicated NASA Deep-Space Theater gallery with full-screen Lightbox hook
   ============================================================ */
(() => {
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normDeg(d) {
    let x = d % 360;
    return x < 0 ? x + 360 : x;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dateToJD(date) {
    return date.getTime() / 86400000 + 2440587.5;
  }

  function gmstDeg(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    const gmst =
      280.46061837 +
      360.98564736629 * (jd - 2451545.0) +
      0.000387933 * T * T -
      (T * T * T) / 38710000.0;
    return normDeg(gmst);
  }

  function lstDeg(jd, lonDeg) {
    return normDeg(gmstDeg(jd) + lonDeg);
  }

  function eqToHoriz(raHours, decDeg, latDeg, lst) {
    const ha = normDeg(lst - raHours * 15.0) * DEG;
    const dec = decDeg * DEG;
    const lat = latDeg * DEG;

    const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
    const alt = Math.asin(clamp(sinAlt, -1, 1));
    const cosAlt = Math.max(1e-6, Math.cos(alt));

    let cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (cosAlt * Math.cos(lat));
    cosAz = clamp(cosAz, -1, 1);
    let az = Math.acos(cosAz) * RAD;
    if (Math.sin(ha) > 0) az = 360 - az;

    return { az, alt: alt * RAD };
  }

  function galacticToEq(lDeg, bDeg) {
    const l = lDeg * DEG;
    const b = bDeg * DEG;
    const decNGP = 27.12825 * DEG;
    const raNGP = 192.85948 * DEG;
    const lNCP = 122.93192 * DEG;

    const sinDec = Math.sin(b) * Math.sin(decNGP) + Math.cos(b) * Math.cos(decNGP) * Math.cos(lNCP - l);
    const dec = Math.asin(clamp(sinDec, -1, 1));
    const y = Math.cos(b) * Math.sin(lNCP - l);
    const x = Math.sin(b) * Math.cos(decNGP) - Math.cos(b) * Math.sin(decNGP) * Math.cos(lNCP - l);
    const ra = normDeg((Math.atan2(y, x) + raNGP) * RAD) / 15.0;
    return { ra, dec: dec * RAD };
  }

  function solveKepler(M, e) {
    let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
    for (let i = 0; i < 4; i++) {
      E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    }
    return E;
  }

  const PLANET_ELEMENTS = [
    {
      id: "mercury",
      name: "水星",
      latin: "Mercury",
      color: "#d4c8b8",
      mag: -0.2,
      chapterId: "16",
      chapterLabel: "第四卷 · 第16回",
      desc: "离太阳最近的行星。水星近日点每世纪多出来的 43 角秒进动，困扰牛顿力学半个多世纪，直到 1915 年被爱因斯坦的广义相对论一笔算平。",
      el: (d) => ({
        N: 48.3313 + 3.24587e-5 * d,
        i: 7.0047 + 5.0e-8 * d,
        w: 29.1241 + 1.01444e-5 * d,
        a: 0.387098,
        e: 0.205635 + 5.59e-10 * d,
        M: 168.6562 + 4.0923344368 * d,
      }),
    },
    {
      id: "venus",
      name: "金星",
      latin: "Venus",
      color: "#fff3d1",
      mag: -4.1,
      chapterId: "03",
      chapterLabel: "第一卷 · 第3回",
      desc: "夜空中除日月外最耀眼的星辰。1610 年伽利略用望远镜拍案看到金星像月亮一样有圆缺盈亏，成为击碎托勒密地心说的决定性实证。",
      el: (d) => ({
        N: 76.6799 + 2.4659e-5 * d,
        i: 3.3946 + 2.75e-8 * d,
        w: 54.891 + 1.38374e-5 * d,
        a: 0.72333,
        e: 0.006773 - 1.302e-9 * d,
        M: 48.0052 + 1.6021302244 * d,
      }),
    },
    {
      id: "mars",
      name: "火星",
      latin: "Mars",
      color: "#f29268",
      mag: 0.3,
      chapterId: "02",
      chapterLabel: "第一卷 · 第2回",
      desc: "赤红的战神之星。开普勒拿着第谷留下的火星观测簿苦战近十年，死磕那 8 角分微小误差，最终砸碎正圆迷信，写下行星椭圆轨道定律。",
      el: (d) => ({
        N: 49.5574 + 2.11081e-5 * d,
        i: 1.8497 - 1.78e-8 * d,
        w: 286.5016 + 2.92961e-5 * d,
        a: 1.523688,
        e: 0.093405 + 2.516e-9 * d,
        M: 18.6021 + 0.5240207766 * d,
      }),
    },
    {
      id: "jupiter",
      name: "木星",
      latin: "Jupiter",
      color: "#f3dfb8",
      mag: -2.4,
      chapterId: "03",
      chapterLabel: "第一卷 · 第3回",
      desc: "太阳系最大的气态巨行星。1610 年 1 月 7 日，伽利略在帕多瓦庭院里第一次看见四颗卫星绕着木星转动，证明天上并不只有一个旋转中心。",
      el: (d) => ({
        N: 100.4542 + 2.76854e-5 * d,
        i: 1.303 - 1.557e-7 * d,
        w: 273.8777 + 1.64505e-5 * d,
        a: 5.20256,
        e: 0.048498 + 4.469e-9 * d,
        M: 19.895 + 0.0830853001 * d,
      }),
    },
    {
      id: "saturn",
      name: "土星",
      latin: "Saturn",
      color: "#e6cf9b",
      mag: 0.4,
      chapterId: "03",
      chapterLabel: "第一卷 · 第3回",
      desc: "戴着光环的远方巨人。1610 年伽利略透过粗糙的镜筒把土星光环误看成“长着一对耳朵的三体星”，直到半世纪后才由惠更斯看清光环真容。",
      el: (d) => ({
        N: 113.6634 + 2.3898e-5 * d,
        i: 2.4886 - 1.081e-7 * d,
        w: 339.3939 + 2.97661e-5 * d,
        a: 9.55475,
        e: 0.055546 - 9.499e-9 * d,
        M: 316.967 + 0.0334442282 * d,
      }),
    },
  ];

  function computeSolarSystem(jd) {
    const d = jd - 2451543.5;
    const oblecl = (23.4393 - 3.563e-7 * d) * DEG;

    const wS = 282.9404 + 4.70935e-5 * d;
    const eS = 0.016709 - 1.151e-9 * d;
    const MS = normDeg(356.047 + 0.9856002585 * d) * DEG;
    const ES = MS + eS * Math.sin(MS) * (1 + eS * Math.cos(MS));
    const xvS = Math.cos(ES) - eS;
    const yvS = Math.sqrt(1 - eS * eS) * Math.sin(ES);
    const vS = Math.atan2(yvS, xvS);
    const rS = Math.hypot(xvS, yvS);
    const lonS = vS + wS * DEG;
    const xs = rS * Math.cos(lonS);
    const ys = rS * Math.sin(lonS);
    const xeS = xs;
    const yeS = ys * Math.cos(oblecl);
    const zeS = ys * Math.sin(oblecl);
    const sunRa = normDeg(Math.atan2(yeS, xeS) * RAD) / 15.0;
    const sunDec = Math.atan2(zeS, Math.hypot(xeS, yeS)) * RAD;

    const Nm = normDeg(125.1228 - 0.0529538083 * d) * DEG;
    const im = 5.1454 * DEG;
    const wm = normDeg(318.0634 + 0.1643573223 * d) * DEG;
    const am = 60.2666;
    const em = 0.0549;
    const Mm = normDeg(115.3654 + 13.0649929509 * d) * DEG;
    const Em = solveKepler(Mm, em);
    const xvm = am * (Math.cos(Em) - em);
    const yvm = am * Math.sqrt(1 - em * em) * Math.sin(Em);
    const vm = Math.atan2(yvm, xvm);
    const rm = Math.hypot(xvm, yvm);
    const xhm = rm * (Math.cos(Nm) * Math.cos(vm + wm) - Math.sin(Nm) * Math.sin(vm + wm) * Math.cos(im));
    const yhm = rm * (Math.sin(Nm) * Math.cos(vm + wm) + Math.cos(Nm) * Math.sin(vm + wm) * Math.cos(im));
    const zhm = rm * (Math.sin(vm + wm) * Math.sin(im));
    const lonM = Math.atan2(yhm, xhm);
    const latM = Math.atan2(zhm, Math.hypot(xhm, yhm));
    const Ls = normDeg(wS + MS * RAD);
    const Lm = normDeg((Nm + wm + Mm) * RAD);
    const D = (Lm - Ls) * DEG;
    const lonMCorr = lonM + (-1.274 * Math.sin(Mm - 2 * D) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(MS)) * DEG;
    const xme = Math.cos(latM) * Math.cos(lonMCorr);
    const yme = Math.cos(latM) * Math.sin(lonMCorr);
    const zme = Math.sin(latM);
    const xeqM = xme;
    const yeqM = yme * Math.cos(oblecl) - zme * Math.sin(oblecl);
    const zeqM = yme * Math.sin(oblecl) + zme * Math.cos(oblecl);
    const moonRa = normDeg(Math.atan2(yeqM, xeqM) * RAD) / 15.0;
    const moonDec = Math.atan2(zeqM, Math.hypot(xeqM, yeqM)) * RAD;
    const phaseAngle = normDeg((lonMCorr - lonS) * RAD);
    const moonIllum = (1 - Math.cos(phaseAngle * DEG)) / 2;

    const bodies = [
      {
        id: "sun",
        kind: "sun",
        name: "太阳",
        latin: "Sol",
        ra: sunRa,
        dec: sunDec,
        mag: -26.7,
        color: "#ffe49e",
        dist: "约 8.3 光分（1 AU）",
        chapterId: "01",
        chapterLabel: "第一卷 · 第1回",
        desc: "哥白尼在《天体运行论》手稿正中亲笔写下 Sol，将太阳推上天体运转的中心；1919 年爱丁顿正是在日全食中借太阳边缘的弯曲星光验证了广义相对论。",
      },
      {
        id: "moon",
        kind: "moon",
        name: "月球",
        latin: "Luna",
        ra: moonRa,
        dec: moonDec,
        mag: -12.6,
        color: "#f2ebd9",
        illum: moonIllum,
        phaseAngle,
        dist: "约 1.28 光秒（38.4 万公里）",
        chapterId: "04",
        chapterLabel: "第一卷 · 第4回",
        desc: "1609 年伽利略在望远镜里看见月球布满坑洼与山影，打破了天体完美光滑的教条；1666 年牛顿又将明月的圆周坠落与苹果落地写成同一条万有引力定律。",
      },
    ];

    for (const p of PLANET_ELEMENTS) {
      const el = p.el(d);
      const N = el.N * DEG;
      const i = el.i * DEG;
      const w = el.w * DEG;
      const M = normDeg(el.M) * DEG;
      const E = solveKepler(M, el.e);
      const xv = el.a * (Math.cos(E) - el.e);
      const yv = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
      const v = Math.atan2(yv, xv);
      const r = Math.hypot(xv, yv);

      const xh = r * (Math.cos(N) * Math.cos(v + w) - Math.sin(N) * Math.sin(v + w) * Math.cos(i));
      const yh = r * (Math.sin(N) * Math.cos(v + w) + Math.cos(N) * Math.sin(v + w) * Math.cos(i));
      const zh = r * (Math.sin(v + w) * Math.sin(i));

      const xg = xh + xs;
      const yg = yh + ys;
      const zg = zh;

      const xeq = xg;
      const yeq = yg * Math.cos(oblecl) - zg * Math.sin(oblecl);
      const zeq = yg * Math.sin(oblecl) + zg * Math.cos(oblecl);

      const ra = normDeg(Math.atan2(yeq, xeq) * RAD) / 15.0;
      const dec = Math.atan2(zeq, Math.hypot(xeq, yeq)) * RAD;
      const distAU = Math.hypot(xg, yg, zg);

      bodies.push({
        id: p.id,
        kind: "planet",
        name: p.name,
        latin: p.latin,
        ra,
        dec,
        mag: p.mag,
        color: p.color,
        dist: `距地约 ${distAU.toFixed(2)} 天文单位`,
        chapterId: p.chapterId,
        chapterLabel: p.chapterLabel,
        desc: p.desc,
      });
    }

    return bodies;
  }

  function bvToColor(bv) {
    if (bv < -0.1) return "#b7d5ff";
    if (bv < 0.15) return "#e5efff";
    if (bv < 0.45) return "#faf8f2";
    if (bv < 0.85) return "#ffecc4";
    if (bv < 1.35) return "#ffd296";
    return "#ffad70";
  }

  function formatRA(raH) {
    const h = Math.floor(raH);
    const m = Math.floor((raH - h) * 60);
    return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
  }

  function formatDec(decD) {
    const sign = decD >= 0 ? "+" : "−";
    const a = Math.abs(decD);
    const d = Math.floor(a);
    const m = Math.floor((a - d) * 60);
    return `${sign}${d}° ${String(m).padStart(2, "0")}′`;
  }

  function azToCompass(az) {
    const dirs = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
    return dirs[Math.round(normDeg(az) / 45) % 8];
  }

  function lightDepartureNote(distLy, refYear) {
    if (typeof distLy !== "number" || !Number.isFinite(distLy) || distLy <= 0) return "";
    const yr = Math.round(refYear - distLy);
    if (yr > 0) return `此刻入眼的星光，出发于公元 ${yr} 年`;
    if (yr > -10000) return `此刻入眼的星光，出发于公元前 ${Math.abs(yr)} 年`;
    return `星光已在宇宙中跋涉约 ${Math.round(distLy).toLocaleString()} 年`;
  }

  function moonPhaseName(illum, angle) {
    if (illum < 0.04) return "朔月（新月）";
    if (illum > 0.96) return "望月（满月）";
    if (angle < 90) return "蛾眉月";
    if (angle < 110) return "上弦月";
    if (angle < 180) return "盈凸月";
    if (angle < 250) return "亏凸月";
    if (angle < 290) return "下弦月";
    return "残月";
  }

  // ============================================================
  // WebGL 360° ESO Real Milky Way Dome Renderer
  // Pixel-accurate inverse stereographic -> Horizon -> J2000 Eq -> Galactic UV
  // ============================================================
  class MilkyWayGLRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = null;
      this.ready = false;
      this.texture = null;
      this.program = null;
      this.uniforms = {};
      if (!canvas) return;

      const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false });
      if (!gl) return;
      this.gl = gl;

      const vsSrc = `
        attribute vec2 a_pos;
        void main() {
          gl_Position = vec4(a_pos, 0.0, 1.0);
        }
      `;
      const fsSrc = `
        precision highp float;
        uniform sampler2D u_tex;
        uniform vec2 u_res;
        uniform float u_viewAz;
        uniform float u_viewAlt;
        uniform float u_fov;
        uniform float u_lat;
        uniform float u_lst;
        uniform float u_starVis;
        uniform float u_sunAlt;
        uniform float u_panoOn;

        const float PI = 3.14159265359;
        const float TWO_PI = 6.28318530718;

        void main() {
          // Screen pixel coordinates matching 2D canvas (y=0 top, y=res.y bottom)
          float sx = gl_FragCoord.x;
          float sy = u_res.y - gl_FragCoord.y;

          float minDim = min(u_res.x, u_res.y);
          float scale = minDim / (4.0 * tan(u_fov * 0.25));

          float px = (sx - u_res.x * 0.5) / scale;
          float py = -(sy - u_res.y * 0.5) / scale;
          float r2 = px * px + py * py;
          float denom = 4.0 + r2;

          // Inverse stereographic in camera local frame (Right, Up, Forward)
          float cR = (4.0 * px) / denom;
          float cU = (4.0 * py) / denom;
          float cF = (4.0 - r2) / denom;

          // Camera basis in Horizon frame (x=East, y=North, z=Up)
          float sAz = sin(u_viewAz), cAz = cos(u_viewAz);
          float sAlt = sin(u_viewAlt), cAlt = cos(u_viewAlt);

          vec3 F = vec3(cAlt * sAz, cAlt * cAz, sAlt);
          vec3 R = vec3(cAz, -sAz, 0.0);
          vec3 U = vec3(-sAlt * sAz, -sAlt * cAz, cAlt);

          vec3 H = normalize(cR * R + cU * U + cF * F);

          // Sky dome base gradient
          float ny = clamp(sy / u_res.y, 0.0, 1.0);
          vec3 skyCol;
          if (u_sunAlt < -12.0) {
            skyCol = mix(vec3(0.016, 0.031, 0.070), vec3(0.055, 0.105, 0.190), pow(ny, 1.35));
          } else if (u_sunAlt < 0.0) {
            float f = (u_sunAlt + 12.0) / 12.0;
            vec3 topC = mix(vec3(0.025, 0.055, 0.12), vec3(0.08, 0.16, 0.30), f);
            vec3 botC = mix(vec3(0.11, 0.17, 0.27), vec3(0.38, 0.29, 0.27), f);
            skyCol = mix(topC, botC, pow(ny, 1.25));
          } else {
            skyCol = mix(vec3(0.10, 0.22, 0.38), vec3(0.40, 0.54, 0.70), ny);
          }

          // Smooth continuous 360° mountain silhouette & horizon mask (zero banding at any pitch/FOV)
          float pixAz = atan(H.x, H.y);
          float ridgeH = max(0.0, 0.012 * sin(pixAz * 5.0 + 0.4) + 0.007 * cos(pixAz * 13.0) + 0.004 * sin(pixAz * 23.0));
          if (H.z < ridgeH) {
            float depth = clamp((ridgeH - H.z) * 18.0, 0.0, 1.0);
            vec3 groundCol = mix(vec3(0.032, 0.048, 0.078), vec3(0.015, 0.024, 0.042), depth);
            // Delicate brass rim right along the true horizon (H.z ≈ 0)
            float rim = exp(-abs(H.z) * 260.0) * 0.45;
            vec3 brass = vec3(0.83, 0.69, 0.42);
            gl_FragColor = vec4(groundCol + brass * rim, 1.0);
            return;
          }

          if (u_panoOn < 0.5) {
            gl_FragColor = vec4(skyCol, 1.0);
            return;
          }

          // Horizon vector H = (East, North, Up) -> Hour Angle frame -> J2000 Equatorial
          float sLat = sin(u_lat), cLat = cos(u_lat);
          // sin(dec) = H.z * sin(lat) + H.y * cos(lat)
          float sinDec = H.z * sLat + H.y * cLat;
          // cos(dec) * cos(HA) = H.z * cos(lat) - H.y * sin(lat)
          float cosDecCosHA = H.z * cLat - H.y * sLat;
          // cos(dec) * sin(HA) = -H.x
          float cosDecSinHA = -H.x;

          // Rotate by LST: RA = LST - HA => cos(RA)=cos(LST)cos(HA)+sin(LST)sin(HA)
          float sL = sin(u_lst), cL = cos(u_lst);
          vec3 E = vec3(
            cL * cosDecCosHA + sL * cosDecSinHA,
            sL * cosDecCosHA - cL * cosDecSinHA,
            sinDec
          );

          // Exact IAU J2000 Equatorial -> Galactic rotation matrix (rows = Gal X, Y, Z)
          vec3 G = vec3(
            dot(vec3(-0.05487556, -0.87343709, -0.48383502), E),
            dot(vec3( 0.49410943, -0.44482963,  0.74698224), E),
            dot(vec3(-0.86766615, -0.19807637,  0.45598378), E)
          );

          float l = atan(G.y, G.x); // -PI..PI
          float b = asin(clamp(G.z, -1.0, 1.0)); // -PI/2..PI/2

          // ESO Milky Way equirectangular convention: center u=0.5 is l=0, left is +l, top is +b
          float u = fract(0.5 - l / TWO_PI);
          float v = clamp(0.5 - b / PI, 0.001, 0.999);

          vec3 tex = texture2D(u_tex, vec2(u, v)).rgb;

          // Observatory darkroom filmic grade: lift rich galactic dust & warm core without blowing out sky
          vec3 graded = pow(max(tex, vec3(0.0)), vec3(0.86)) * 1.48;
          // Slight warm-blue observatory color balance
          graded *= vec3(1.04, 1.01, 1.08);

          // Atmospheric horizon extinction + gentle galactic pole anti-pinch softening
          float horizFade = smoothstep(-0.01, 0.16, H.z);
          float poleFade = 1.0 - smoothstep(1.26, 1.54, abs(b));
          float blend = u_starVis * horizFade * poleFade;

          // Screen-like luminous composition onto deep sky dome
          vec3 outCol = skyCol + graded * blend * 0.92;
          // Gentle tone compression
          outCol = outCol / (vec3(1.0) + outCol * 0.18);

          gl_FragColor = vec4(outCol, 1.0);
        }
      `;

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          console.error("Observatory shader error:", gl.getShaderInfoLog(sh));
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error("Observatory program link error:", gl.getProgramInfoLog(prog));
        return;
      }
      this.program = prog;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, "a_pos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      ["u_tex", "u_res", "u_viewAz", "u_viewAlt", "u_fov", "u_lat", "u_lst", "u_starVis", "u_sunAlt", "u_panoOn"].forEach(
        (name) => {
          this.uniforms[name] = gl.getUniformLocation(prog, name);
        }
      );
    }

    loadPanorama(url) {
      if (!this.gl || !this.program) return;
      const img = new Image();
      img.onload = () => {
        const gl = this.gl;
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        this.texture = tex;
        this.ready = true;
      };
      img.src = url;
    }

    resize(w, h, dpr) {
      if (!this.gl) return;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    render(params) {
      if (!this.gl || !this.program) return false;
      const gl = this.gl;
      gl.useProgram(this.program);
      gl.uniform2f(this.uniforms.u_res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.uniforms.u_viewAz, params.viewAz * DEG);
      gl.uniform1f(this.uniforms.u_viewAlt, params.viewAlt * DEG);
      gl.uniform1f(this.uniforms.u_fov, params.fov * DEG);
      gl.uniform1f(this.uniforms.u_lat, params.lat * DEG);
      gl.uniform1f(this.uniforms.u_lst, params.lst * DEG);
      gl.uniform1f(this.uniforms.u_starVis, params.starVis);
      gl.uniform1f(this.uniforms.u_sunAlt, params.sunAlt);
      gl.uniform1f(this.uniforms.u_panoOn, this.ready && params.showPano ? 1.0 : 0.0);

      if (this.ready && this.texture) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.uniform1i(this.uniforms.u_tex, 0);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    }
  }

  class CelestialObservatory {
    constructor(options) {
      this.onOpenChapter = options.onOpenChapter || (() => {});
      this.onOpenLightbox = options.onOpenLightbox || null;

      this.root = document.getElementById("view-observatory");
      this.domeWrap = document.getElementById("obs-dome-panel");
      this.theaterWrap = document.getElementById("obs-theater-panel");
      this.glCanvas = document.getElementById("obs-gl-canvas");
      this.canvas = document.getElementById("obs-canvas");
      this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
      if (!this.root || !this.canvas || !this.ctx) return;

      this.glRenderer = new MilkyWayGLRenderer(this.glCanvas);

      // Mode switchers
      this.modeBtns = this.root.querySelectorAll("[data-obs-mode]");
      this.obsMode = "dome"; // "dome" | "theater"

      // Theater DOM
      this.elTheaterHero = document.getElementById("obs-theater-hero");
      this.elTheaterGrid = document.getElementById("obs-theater-grid");
      this.elTheaterFilters = document.querySelectorAll("[data-nasa-cat]");
      this.nasaCat = "all";

      // Dome HUD refs
      this.elLocation = document.getElementById("obs-location-select");
      this.elGeoBtn = document.getElementById("obs-btn-geo");
      this.elNight21Btn = document.getElementById("obs-btn-tonight");
      this.elNowBtn = document.getElementById("obs-btn-now");
      this.elTimeDisplay = document.getElementById("obs-time-display");
      this.elSpeedSelect = document.getElementById("obs-speed-select");
      this.elDayAlert = document.getElementById("obs-day-banner");
      this.elDaySwitchBtn = document.getElementById("obs-day-switch-btn");

      this.elTogglePano = document.getElementById("obs-toggle-pano");
      this.elToggleLines = document.getElementById("obs-toggle-lines");
      this.elToggleLabels = document.getElementById("obs-toggle-labels");
      this.elToggleGrid = document.getElementById("obs-toggle-grid");
      this.elToggleZen = document.getElementById("obs-btn-zen");
      this.elExitZen = document.getElementById("obs-exit-zen");
      this.elZoomIn = document.getElementById("obs-zoom-in");
      this.elZoomOut = document.getElementById("obs-zoom-out");

      this.elTimeline = document.getElementById("obs-history-bar");
      this.elNightNote = document.getElementById("obs-night-note");
      this.elCard = document.getElementById("obs-star-card");
      this.elCardClose = document.getElementById("obs-card-close");
      this.elCardBody = document.getElementById("obs-card-body");

      // Catalog state
      this.catalog = null;
      this.starById = new Map();
      this.bgStars = [];
      this.meteors = [];

      // Observation state
      this.active = false;
      this.rafId = null;
      this.lastTickMs = 0;

      this.lat = 29.563;
      this.lon = 106.5516;
      this.tz = 8;
      this.locationName = "重庆 · 两江夜空";

      this.simTime = new Date();
      this.timeSpeed = 1;
      this.activeNightId = "now";
      this.isEclipseMode = false;

      // View camera
      this.viewAz = 180;
      this.viewAlt = 34;
      this.fov = 78;
      this.velAz = 0;
      this.velAlt = 0;
      this.flyAnim = null;

      // Display layers
      this.showPano = true;
      this.showLines = true;
      this.showLabels = true;
      this.showGrid = false;
      this.zenMode = false;

      // Pointer state
      this.dragging = false;
      this.dragMoved = false;
      this.pointerStart = { x: 0, y: 0 };
      this.pointerLast = { x: 0, y: 0 };
      this.hoverItem = null;
      this.selectedItem = null;
      this.projectedHitList = [];
      this.solarBodies = [];
      this.lastEphemerisJD = null;

      this._buildFallbackStars();
      this._bindUI();
    }

    _buildFallbackStars() {
      const rand = mulberry32(16091687);
      for (let i = 0; i < 650; i++) {
        let ra, dec;
        if (i < 380) {
          const l = rand() * 360;
          const b = (rand() + rand() + rand() - 1.5) * 18;
          ({ ra, dec } = galacticToEq(l, b));
        } else {
          ra = rand() * 24;
          dec = Math.asin(2 * rand() - 1) * RAD;
        }
        this.bgStars.push({
          ra,
          dec,
          mag: 4.3 + rand() * 2.2,
          color: bvToColor(-0.1 + rand() * 1.5),
          phase: rand() * Math.PI * 2,
          speed: 0.9 + rand() * 2.0,
        });
      }
    }

    async ensureCatalog() {
      if (this.catalog) return this.catalog;
      const resp = await fetch("data/star-catalog.json");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      this.catalog = await resp.json();
      this.catalog.stars.forEach((s) => this.starById.set(s.id, s));

      // Load real ESO 360° Milky Way panorama into WebGL texture
      if (this.catalog.panorama && this.catalog.panorama.src) {
        this.glRenderer.loadPanorama(this.catalog.panorama.src);
      }

      if (this.elLocation) {
        this.elLocation.innerHTML = this.catalog.locations
          .map((loc) => `<option value="${loc.id}">${loc.name}</option>`)
          .join("");
        this.elLocation.value = "chongqing";
      }

      this._renderHistoryBar();
      this._renderTheater();

      const now = new Date();
      const solar = computeSolarSystem(dateToJD(now));
      const sun = solar[0];
      const sunPos = eqToHoriz(sun.ra, sun.dec, this.lat, lstDeg(dateToJD(now), this.lon));
      if (sunPos.alt > -4) {
        const tonight = new Date(now);
        tonight.setHours(21, 30, 0, 0);
        this.simTime = tonight;
        this._updateNightNote("now", "当前为白昼，已为你拨至今晚 21:30 的重庆真实星空（铺设 ESO 全天真实银河实拍底图）；点上方「NASA 深空剧场」可直览韦伯与哈勃超清大片。");
      } else {
        this.simTime = now;
        this._updateNightNote("now");
      }
      return this.catalog;
    }

    switchObsMode(mode) {
      this.obsMode = mode;
      this.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.obsMode === mode));
      const isTheater = mode === "theater";
      if (this.domeWrap) this.domeWrap.hidden = isTheater;
      if (this.theaterWrap) this.theaterWrap.hidden = !isTheater;
      document.body.classList.toggle("obs-theater-open", isTheater);

      if (isTheater) {
        this.exitZenMode();
        this._renderTheater();
      } else {
        setTimeout(() => this._resize(), 40);
      }
    }

    _renderTheater() {
      if (!this.catalog || !this.catalog.nasaGallery) return;
      const allPlates = this.catalog.nasaGallery;

      // Hero spotlight (JWST Cosmic Cliffs)
      if (this.elTheaterHero && !this.elTheaterHero.dataset.rendered) {
        const hero = allPlates[0];
        this.elTheaterHero.innerHTML = `
          <div class="nasa-hero-media" data-nasa-lb="0">
            <img src="${hero.image}" alt="${hero.title}" loading="eager" />
            <span class="nasa-hero-zoom-hint">点击全屏无损鉴赏</span>
          </div>
          <div class="nasa-hero-copy">
            <div class="nasa-kicker">FEATURED DEEP-SPACE PLATE · ${hero.year}</div>
            <h2>${hero.title}</h2>
            <div class="nasa-latin">${hero.latin}</div>
            <p class="nasa-hero-desc">${hero.caption}</p>
            <div class="nasa-meta-pills">
              <span>${hero.telescope}</span>
              <span>${hero.distance}</span>
              <span>${hero.credit}</span>
            </div>
            <div class="nasa-hero-actions">
              <button class="obs-btn obs-btn-zen" data-nasa-lb="0">全屏鉴赏原图</button>
              <button class="obs-btn" data-nasa-chapter="${hero.chapterId}">翻阅 · ${hero.chapterLabel}</button>
            </div>
          </div>
        `;
        this.elTheaterHero.dataset.rendered = "1";
        this.elTheaterHero.querySelectorAll("[data-nasa-lb]").forEach((el) => {
          el.addEventListener("click", () => this._openNasaLightbox(allPlates, 0));
        });
        const chBtn = this.elTheaterHero.querySelector("[data-nasa-chapter]");
        if (chBtn) {
          chBtn.addEventListener("click", () => this.onOpenChapter(chBtn.dataset.nasaChapter));
        }
      }

      if (!this.elTheaterGrid) return;
      const filtered =
        this.nasaCat === "all" ? allPlates : allPlates.filter((item) => item.category === this.nasaCat);

      this.elTheaterGrid.innerHTML = filtered
        .map(
          (item, idx) => `
          <article class="nasa-card">
            <div class="nasa-card-img-wrap" data-grid-lb="${idx}">
              <img src="${item.image}" alt="${item.title}" loading="lazy" />
              <span class="nasa-card-year">${item.year}</span>
              <span class="nasa-card-zoom">全屏细赏</span>
            </div>
            <div class="nasa-card-body">
              <div class="nasa-card-scope">${item.telescope}</div>
              <h3>${item.title}</h3>
              <div class="nasa-card-sub">${item.latin} · ${item.distance}</div>
              <p class="nasa-card-caption">${item.caption}</p>
              <div class="nasa-card-credit">${item.credit}</div>
              <div class="nasa-card-actions">
                ${
                  item.focusDso
                    ? `<button class="nasa-action-btn" data-locate-dso="${item.focusDso}">在穹顶中定位</button>`
                    : ""
                }
                ${
                  item.chapterId
                    ? `<button class="nasa-action-btn nasa-action-gold" data-open-ch="${item.chapterId}">${item.chapterLabel} →</button>`
                    : ""
                }
              </div>
            </div>
          </article>
        `
        )
        .join("");

      this.elTheaterGrid.querySelectorAll("[data-grid-lb]").forEach((el) => {
        el.addEventListener("click", () => {
          const idx = parseInt(el.dataset.gridLb, 10) || 0;
          this._openNasaLightbox(filtered, idx);
        });
      });

      this.elTheaterGrid.querySelectorAll("[data-open-ch]").forEach((btn) => {
        btn.addEventListener("click", () => this.onOpenChapter(btn.dataset.openCh));
      });

      this.elTheaterGrid.querySelectorAll("[data-locate-dso]").forEach((btn) => {
        btn.addEventListener("click", () => this.locateDsoOnDome(btn.dataset.locateDso));
      });
    }

    _openNasaLightbox(list, index) {
      if (!this.onOpenLightbox) return;
      const items = list.map((it) => ({
        src: it.image,
        caption: `${it.title}（${it.latin} · ${it.distance}）— ${it.telescope} · ${it.credit}。${it.caption}`,
        chapterId: it.chapterId || "",
      }));
      this.onOpenLightbox(items, index);
    }

    locateDsoOnDome(dsoId) {
      if (!this.catalog) return;
      const dso = this.catalog.deepSky.find((d) => d.id === dsoId);
      if (!dso) return;
      this.switchObsMode("dome");
      const jd = dateToJD(this.simTime);
      let lst = lstDeg(jd, this.lon);
      let pos = eqToHoriz(dso.ra, dso.dec, this.lat, lst);

      // If target is below horizon at current time, shift hour by finding when it transits high
      if (pos.alt < 8) {
        const targetLst = dso.ra * 15.0;
        const deltaH = normDeg(targetLst - lst) / 15.0;
        this.simTime = new Date(this.simTime.getTime() + deltaH * 3600000);
        this.lastEphemerisJD = null;
        this._refreshEphemeris();
        lst = lstDeg(dateToJD(this.simTime), this.lon);
        pos = eqToHoriz(dso.ra, dso.dec, this.lat, lst);
      }
      this.isEclipseMode = false;
      this.flyTo(pos.az, Math.max(14, pos.alt), 52);
      this.openObjectCard({ type: "deepSky", data: dso, pos });
    }

    _renderHistoryBar() {
      if (!this.elTimeline || !this.catalog) return;
      this.elTimeline.innerHTML = this.catalog.historicalNights
        .map(
          (n) => `
          <button class="obs-night-pill ${n.id === this.activeNightId ? "active" : ""}" data-night-id="${n.id}" title="${n.subtitle}">
            <span class="obs-pill-era">${n.era}</span>
            <span class="obs-pill-title">${n.title}</span>
          </button>
        `
        )
        .join("");

      this.elTimeline.querySelectorAll(".obs-night-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectHistoricalNight(btn.dataset.nightId);
        });
      });
    }

    _updateNightNote(nightId, customText) {
      if (!this.elNightNote || !this.catalog) return;
      const n = this.catalog.historicalNights.find((x) => x.id === nightId);
      if (!n) return;
      const text = customText || n.note;
      this.elNightNote.innerHTML = `
        <div class="obs-note-head">
          <span class="obs-note-era">${n.era}</span>
          <strong>${n.title}</strong>
          <span class="obs-note-sub">${n.subtitle}</span>
        </div>
        <p class="obs-note-body">${text}</p>
        ${
          n.chapterId && n.id !== "now"
            ? `<button class="obs-note-goto" data-goto-chapter="${n.chapterId}">翻阅对应回目：${n.chapterLabel} →</button>`
            : ""
        }
      `;
      const gotoBtn = this.elNightNote.querySelector("[data-goto-chapter]");
      if (gotoBtn) {
        gotoBtn.addEventListener("click", () => {
          this.exitZenMode();
          this.onOpenChapter(gotoBtn.dataset.gotoChapter);
        });
      }
    }

    selectHistoricalNight(nightId) {
      if (!this.catalog) return;
      const n = this.catalog.historicalNights.find((x) => x.id === nightId);
      if (!n) return;
      this.activeNightId = nightId;
      this.isEclipseMode = Boolean(n.eclipse);

      this.elTimeline.querySelectorAll(".obs-night-pill").forEach((b) => {
        b.classList.toggle("active", b.dataset.nightId === nightId);
      });

      const loc = this.catalog.locations.find((l) => l.id === n.locationId);
      if (loc) {
        this.lat = loc.lat;
        this.lon = loc.lon;
        this.tz = loc.tz;
        this.locationName = loc.name;
        if (this.elLocation) this.elLocation.value = loc.id;
      }

      if (n.isoUtc) {
        this.simTime = new Date(n.isoUtc);
        this.timeSpeed = 0;
        if (this.elSpeedSelect) this.elSpeedSelect.value = "0";
      } else {
        this.simTime = new Date();
        this.timeSpeed = 1;
        if (this.elSpeedSelect) this.elSpeedSelect.value = "1";
      }

      this.lastEphemerisJD = null;
      this._refreshEphemeris();
      this._updateNightNote(nightId);

      const jd = dateToJD(this.simTime);
      const lst = lstDeg(jd, this.lon);

      if (n.focusType === "deepSky" && n.focusId) {
        const dso = this.catalog.deepSky.find((d) => d.id === n.focusId);
        if (dso) {
          const pos = eqToHoriz(dso.ra, dso.dec, this.lat, lst);
          this.flyTo(pos.az, Math.max(12, pos.alt), 54);
          this.openObjectCard({ type: "deepSky", data: dso, pos });
        }
      } else if (n.focusType === "planet" && n.focusId) {
        const body = this.solarBodies.find((b) => b.id === n.focusId);
        if (body) {
          const pos = eqToHoriz(body.ra, body.dec, this.lat, lst);
          this.flyTo(pos.az, Math.max(14, pos.alt), 52);
          this.openObjectCard({ type: "solar", data: body, pos });
        }
      } else if (n.focusType === "eclipse") {
        const sun = this.solarBodies.find((b) => b.id === "sun");
        const hyades = this.catalog.deepSky.find((d) => d.id === "hyades");
        if (sun) {
          const pos = eqToHoriz(sun.ra, sun.dec, this.lat, lst);
          this.flyTo(pos.az, Math.max(18, pos.alt), 44);
          if (hyades) this.openObjectCard({ type: "deepSky", data: hyades, pos });
        }
      } else {
        this.flyTo(180, 36, 78);
        this.closeObjectCard();
      }
    }

    flyTo(targetAz, targetAlt, targetFov) {
      let dAz = normDeg(targetAz) - normDeg(this.viewAz);
      if (dAz > 180) dAz -= 360;
      if (dAz < -180) dAz += 360;
      this.flyAnim = {
        startMs: performance.now(),
        dur: 950,
        fromAz: this.viewAz,
        dAz,
        fromAlt: this.viewAlt,
        toAlt: clamp(targetAlt, -5, 86),
        fromFov: this.fov,
        toFov: clamp(targetFov || this.fov, 26, 112),
      };
      this.velAz = 0;
      this.velAlt = 0;
    }

    _bindUI() {
      // Dome vs NASA Theater mode switcher
      this.modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => this.switchObsMode(btn.dataset.obsMode));
      });

      // NASA Theater category filters
      this.elTheaterFilters.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.elTheaterFilters.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.nasaCat = btn.dataset.nasaCat;
          this._renderTheater();
        });
      });

      if (this.elLocation) {
        this.elLocation.addEventListener("change", () => {
          if (!this.catalog) return;
          const loc = this.catalog.locations.find((l) => l.id === this.elLocation.value);
          if (!loc) return;
          this.lat = loc.lat;
          this.lon = loc.lon;
          this.tz = loc.tz;
          this.locationName = loc.name;
          this.isEclipseMode = false;
        });
      }

      if (this.elGeoBtn) {
        this.elGeoBtn.addEventListener("click", () => {
          if (!navigator.geolocation) {
            alert("当前浏览器不支持定位功能，请直接从列表中选择观测地。");
            return;
          }
          this.elGeoBtn.disabled = true;
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              this.lat = pos.coords.latitude;
              this.lon = pos.coords.longitude;
              this.tz = -new Date().getTimezoneOffset() / 60;
              this.locationName = `我的位置 (${this.lat.toFixed(2)}°N, ${this.lon.toFixed(2)}°E)`;
              this.isEclipseMode = false;
              this.elGeoBtn.disabled = false;
              this._updateNightNote("now", `已锚定你此刻所在经纬度（${this.lat.toFixed(2)}°N, ${this.lon.toFixed(2)}°E），抬头所见即为你头顶的真实天球。`);
            },
            () => {
              this.elGeoBtn.disabled = false;
              alert("未能获取位置权限，继续保留当前观测地。");
            },
            { timeout: 6000 }
          );
        });
      }

      const jumpTonight = () => {
        const d = new Date();
        d.setHours(21, 30, 0, 0);
        this.simTime = d;
        this.isEclipseMode = false;
        this.activeNightId = "now";
        this.lastEphemerisJD = null;
        this._renderHistoryBar();
        this._updateNightNote("now", `已拨至今晚 21:30（${this.locationName}），拖动画布即可 360° 眺望真实银河与今夜星空。`);
      };
      if (this.elNight21Btn) this.elNight21Btn.addEventListener("click", jumpTonight);
      if (this.elDaySwitchBtn) this.elDaySwitchBtn.addEventListener("click", jumpTonight);

      if (this.elNowBtn) {
        this.elNowBtn.addEventListener("click", () => {
          this.simTime = new Date();
          this.timeSpeed = 1;
          this.isEclipseMode = false;
          if (this.elSpeedSelect) this.elSpeedSelect.value = "1";
          this.lastEphemerisJD = null;
        });
      }

      if (this.elSpeedSelect) {
        this.elSpeedSelect.addEventListener("change", () => {
          this.timeSpeed = parseFloat(this.elSpeedSelect.value) || 0;
        });
      }

      if (this.elTogglePano) {
        this.elTogglePano.addEventListener("click", () => {
          this.showPano = !this.showPano;
          this.elTogglePano.classList.toggle("active", this.showPano);
        });
      }
      if (this.elToggleLines) {
        this.elToggleLines.addEventListener("click", () => {
          this.showLines = !this.showLines;
          this.elToggleLines.classList.toggle("active", this.showLines);
        });
      }
      if (this.elToggleLabels) {
        this.elToggleLabels.addEventListener("click", () => {
          this.showLabels = !this.showLabels;
          this.elToggleLabels.classList.toggle("active", this.showLabels);
        });
      }
      if (this.elToggleGrid) {
        this.elToggleGrid.addEventListener("click", () => {
          this.showGrid = !this.showGrid;
          this.elToggleGrid.classList.toggle("active", this.showGrid);
        });
      }

      if (this.elZoomIn) {
        this.elZoomIn.addEventListener("click", () => {
          this.fov = clamp(this.fov * 0.82, 26, 112);
        });
      }
      if (this.elZoomOut) {
        this.elZoomOut.addEventListener("click", () => {
          this.fov = clamp(this.fov * 1.22, 26, 112);
        });
      }

      if (this.elToggleZen) this.elToggleZen.addEventListener("click", () => this.toggleZenMode());
      if (this.elExitZen) this.elExitZen.addEventListener("click", () => this.exitZenMode());
      if (this.elCardClose) this.elCardClose.addEventListener("click", () => this.closeObjectCard());

      this.canvas.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.dragMoved = false;
        this.flyAnim = null;
        this.pointerStart = { x: e.clientX, y: e.clientY };
        this.pointerLast = { x: e.clientX, y: e.clientY };
        this.canvas.setPointerCapture(e.pointerId);
      });

      this.canvas.addEventListener("pointermove", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (this.dragging) {
          const dx = e.clientX - this.pointerLast.x;
          const dy = e.clientY - this.pointerLast.y;
          if (Math.hypot(e.clientX - this.pointerStart.x, e.clientY - this.pointerStart.y) > 4) {
            this.dragMoved = true;
          }
          const scale = this.fov / Math.min(rect.width, rect.height);
          const dAz = -dx * scale * 0.88;
          const dAlt = dy * scale * 0.88;
          this.viewAz = normDeg(this.viewAz + dAz);
          this.viewAlt = clamp(this.viewAlt + dAlt, -10, 88);
          this.velAz = dAz * 0.55;
          this.velAlt = dAlt * 0.55;
          this.pointerLast = { x: e.clientX, y: e.clientY };
        } else {
          this.hoverItem = this._hitTest(mx, my);
          this.canvas.style.cursor = this.hoverItem ? "pointer" : "grab";
        }
      });

      this.canvas.addEventListener("pointerup", (e) => {
        if (!this.dragging) return;
        this.dragging = false;
        if (!this.dragMoved) {
          const rect = this.canvas.getBoundingClientRect();
          const hit = this._hitTest(e.clientX - rect.left, e.clientY - rect.top);
          if (hit) {
            this.selectedItem = hit;
            this.openObjectCard(hit);
          } else if (!this.zenMode) {
            this.closeObjectCard();
          }
        }
      });

      this.canvas.addEventListener("pointerleave", () => {
        this.hoverItem = null;
      });

      this.canvas.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const factor = e.deltaY > 0 ? 1.08 : 0.92;
          this.fov = clamp(this.fov * factor, 26, 112);
        },
        { passive: false }
      );

      document.addEventListener("keydown", (e) => {
        if (!this.active) return;
        if (e.key === "Escape" && this.zenMode) this.exitZenMode();
      });

      window.addEventListener("resize", () => {
        if (this.active && this.obsMode === "dome") this._resize();
      });
    }

    toggleZenMode() {
      this.zenMode = !this.zenMode;
      document.body.classList.toggle("obs-zen-active", this.zenMode);
      this.root.classList.toggle("is-zen", this.zenMode);
      if (this.zenMode) this.closeObjectCard();
      setTimeout(() => this._resize(), 60);
    }

    exitZenMode() {
      if (!this.zenMode) return;
      this.zenMode = false;
      document.body.classList.remove("obs-zen-active");
      this.root.classList.remove("is-zen");
      setTimeout(() => this._resize(), 60);
    }

    _hitTest(mx, my) {
      let best = null;
      let bestDist = 20;
      for (const item of this.projectedHitList) {
        const d = Math.hypot(mx - item.x, my - item.y);
        if (d < Math.max(14, item.hitRadius) && d < bestDist) {
          best = item;
          bestDist = d;
        }
      }
      return best;
    }

    openObjectCard(hit) {
      if (!this.elCard || !this.elCardBody) return;
      const refYear = this.simTime.getUTCFullYear();
      let html = "";
      let photoData = null;

      if (hit.type === "star") {
        const s = hit.data;
        const conObj = this.catalog.constellations.find((c) => c.id === s.con);
        const conName = conObj ? `${conObj.zh}（${conObj.latin}）` : s.con;
        const departure = lightDepartureNote(s.dist, refYear);
        html = `
          <div class="obs-card-kicker">恒星档案 · J2000</div>
          <h3 class="obs-card-title">${s.name}</h3>
          <div class="obs-card-latin">${s.latin}</div>
          <p class="obs-card-poetic">${departure}</p>
          <dl class="obs-card-meta">
            <div><dt>所属星座</dt><dd>${conName}</dd></div>
            <div><dt>中国古星官</dt><dd>${s.asterism || "—"}</dd></div>
            <div><dt>视星等</dt><dd>${s.mag.toFixed(2)} 等</dd></div>
            <div><dt>距离地球</dt><dd>${s.dist} 光年</dd></div>
            <div><dt>赤道坐标</dt><dd>${formatRA(s.ra)} / ${formatDec(s.dec)}</dd></div>
            <div><dt>此刻方位</dt><dd>${azToCompass(hit.pos.az)} ${hit.pos.az.toFixed(0)}° · 仰角 ${hit.pos.alt.toFixed(1)}°</dd></div>
          </dl>
        `;
      } else if (hit.type === "deepSky") {
        const d = hit.data;
        if (d.image) {
          photoData = {
            src: d.image,
            caption: `${d.name}（${d.latin} · ${d.dist}）— ${d.credit || "NASA / ESA"}。${d.summary}`,
            chapterId: d.chapterId || "",
          };
        }
        const photoHtml = d.image
          ? `
            <figure class="obs-card-photo" id="obs-card-photo-btn" title="点击全屏放大鉴赏">
              <img src="${d.image}" alt="${d.name}" loading="eager" />
              <figcaption><span>${d.credit || "NASA / ESA"}</span><span class="obs-photo-zoom">全屏细赏</span></figcaption>
            </figure>
          `
          : "";
        html = `
          ${photoHtml}
          <div class="obs-card-kicker">深空与历史天体 · ${d.con}</div>
          <h3 class="obs-card-title">${d.name}</h3>
          <div class="obs-card-latin">${d.latin}</div>
          <p class="obs-card-desc">${d.summary}</p>
          <dl class="obs-card-meta">
            <div><dt>距离</dt><dd>${d.dist}</dd></div>
            <div><dt>赤道坐标</dt><dd>${formatRA(d.ra)} / ${formatDec(d.dec)}</dd></div>
            <div><dt>此刻方位</dt><dd>${azToCompass(hit.pos.az)} ${hit.pos.az.toFixed(0)}° · 仰角 ${hit.pos.alt.toFixed(1)}°</dd></div>
          </dl>
          ${
            d.chapterId
              ? `<button class="obs-card-goto" data-open-ch="${d.chapterId}">翻阅典藏书稿 · ${d.chapterLabel} →</button>`
              : ""
          }
        `;
      } else if (hit.type === "solar") {
        const b = hit.data;
        const imgInfo = this.catalog && this.catalog.solarImages ? this.catalog.solarImages[b.id] : null;
        if (imgInfo) {
          photoData = {
            src: imgInfo.image,
            caption: `${b.name}（${b.latin} · ${b.dist}）— ${imgInfo.credit}。${b.desc}`,
            chapterId: b.chapterId || "",
          };
        }
        const photoHtml = imgInfo
          ? `
            <figure class="obs-card-photo" id="obs-card-photo-btn" title="点击全屏放大鉴赏">
              <img src="${imgInfo.image}" alt="${b.name}" loading="eager" />
              <figcaption><span>${imgInfo.credit}</span><span class="obs-photo-zoom">全屏细赏</span></figcaption>
            </figure>
          `
          : "";
        const extra =
          b.kind === "moon"
            ? `<div><dt>此刻月相</dt><dd>${moonPhaseName(b.illum, b.phaseAngle)}（照亮 ${Math.round(b.illum * 100)}%）</dd></div>`
            : "";
        html = `
          ${photoHtml}
          <div class="obs-card-kicker">太阳系天体 · 实时历算</div>
          <h3 class="obs-card-title">${b.name}</h3>
          <div class="obs-card-latin">${b.latin}</div>
          <p class="obs-card-desc">${b.desc}</p>
          <dl class="obs-card-meta">
            <div><dt>距离</dt><dd>${b.dist}</dd></div>
            ${extra}
            <div><dt>赤道坐标</dt><dd>${formatRA(b.ra)} / ${formatDec(b.dec)}</dd></div>
            <div><dt>此刻方位</dt><dd>${azToCompass(hit.pos.az)} ${hit.pos.az.toFixed(0)}° · 仰角 ${hit.pos.alt.toFixed(1)}°</dd></div>
          </dl>
          ${
            b.chapterId
              ? `<button class="obs-card-goto" data-open-ch="${b.chapterId}">翻阅典藏书稿 · ${b.chapterLabel} →</button>`
              : ""
          }
        `;
      }

      this.elCardBody.innerHTML = html;
      this.elCard.hidden = false;

      const photoBtn = this.elCardBody.querySelector("#obs-card-photo-btn");
      if (photoBtn && photoData && this.onOpenLightbox) {
        photoBtn.addEventListener("click", () => {
          this.onOpenLightbox([photoData], 0);
        });
      }

      const btn = this.elCardBody.querySelector("[data-open-ch]");
      if (btn) {
        btn.addEventListener("click", () => {
          this.exitZenMode();
          this.onOpenChapter(btn.dataset.openCh);
        });
      }
    }

    closeObjectCard() {
      if (this.elCard) this.elCard.hidden = true;
      this.selectedItem = null;
    }

    async activate() {
      this.active = true;
      await this.ensureCatalog();
      document.body.classList.toggle("obs-theater-open", this.obsMode === "theater");
      if (this.obsMode === "dome") this._resize();
      this.lastTickMs = performance.now();
      if (!this.rafId) {
        const loop = (now) => {
          if (!this.active) {
            this.rafId = null;
            return;
          }
          if (this.obsMode === "dome") {
            this._tick(now);
            this._render(now);
          }
          this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
      }
    }

    deactivate() {
      this.active = false;
      this.exitZenMode();
      document.body.classList.remove("obs-theater-open");
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, rect.width);
      this.height = Math.max(360, rect.height);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.glRenderer.resize(this.width, this.height, dpr);
    }

    _refreshEphemeris() {
      const jd = dateToJD(this.simTime);
      if (this.lastEphemerisJD === null || Math.abs(jd - this.lastEphemerisJD) > 0.005) {
        this.solarBodies = computeSolarSystem(jd);
        this.lastEphemerisJD = jd;
      }
    }

    _tick(now) {
      const dt = Math.min(0.1, (now - this.lastTickMs) / 1000);
      this.lastTickMs = now;

      if (this.timeSpeed !== 0) {
        this.simTime = new Date(this.simTime.getTime() + dt * 1000 * this.timeSpeed);
      }

      if (this.flyAnim) {
        const p = clamp((now - this.flyAnim.startMs) / this.flyAnim.dur, 0, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        this.viewAz = normDeg(this.flyAnim.fromAz + this.flyAnim.dAz * ease);
        this.viewAlt = this.flyAnim.fromAlt + (this.flyAnim.toAlt - this.flyAnim.fromAlt) * ease;
        this.fov = this.flyAnim.fromFov + (this.flyAnim.toFov - this.flyAnim.fromFov) * ease;
        if (p >= 1) this.flyAnim = null;
      } else if (!this.dragging) {
        if (Math.abs(this.velAz) > 0.005 || Math.abs(this.velAlt) > 0.005) {
          this.viewAz = normDeg(this.viewAz + this.velAz);
          this.viewAlt = clamp(this.viewAlt + this.velAlt, -10, 88);
          this.velAz *= 0.91;
          this.velAlt *= 0.91;
        }
      }

      if (Math.random() < dt * 0.14 && this.meteors.length < 2) {
        const startX = (0.15 + Math.random() * 0.7) * this.width;
        const startY = (0.08 + Math.random() * 0.42) * this.height;
        const angle = (22 + Math.random() * 35) * DEG * (Math.random() < 0.5 ? 1 : -1) + Math.PI * 0.5;
        this.meteors.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle) * (420 + Math.random() * 220),
          vy: Math.sin(angle) * (420 + Math.random() * 220),
          age: 0,
          life: 0.65 + Math.random() * 0.45,
        });
      }
      this.meteors = this.meteors.filter((m) => {
        m.age += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        return m.age < m.life;
      });

      this._refreshEphemeris();
      this._updateTimeDisplay();
    }

    _updateTimeDisplay() {
      if (!this.elTimeDisplay) return;
      const localMs = this.simTime.getTime() + this.tz * 3600000;
      const d = new Date(localMs);
      const yyyy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(d.getUTCDate()).padStart(2, "0");
      const hh = String(d.getUTCHours()).padStart(2, "0");
      const mi = String(d.getUTCMinutes()).padStart(2, "0");
      const tzStr = this.tz >= 0 ? `UTC+${this.tz}` : `UTC${this.tz}`;
      this.elTimeDisplay.textContent = `${yyyy}-${mm}-${dd} ${hh}:${mi} (${tzStr})`;
    }

    _project(azDeg, altDeg) {
      const az = azDeg * DEG;
      const alt = altDeg * DEG;
      const az0 = this.viewAz * DEG;
      const alt0 = this.viewAlt * DEG;

      const x = Math.cos(alt) * Math.sin(az);
      const y = Math.cos(alt) * Math.cos(az);
      const z = Math.sin(alt);

      const fx = Math.cos(alt0) * Math.sin(az0);
      const fy = Math.cos(alt0) * Math.cos(az0);
      const fz = Math.sin(alt0);

      const rx = Math.cos(az0);
      const ry = -Math.sin(az0);
      const rz = 0;

      const ux = -Math.sin(alt0) * Math.sin(az0);
      const uy = -Math.sin(alt0) * Math.cos(az0);
      const uz = Math.cos(alt0);

      const dotF = x * fx + y * fy + z * fz;
      if (dotF < -0.65) return null;

      const dotR = x * rx + y * ry + z * rz;
      const dotU = x * ux + y * uy + z * uz;

      const k = 2 / (1 + dotF);
      const minDim = Math.min(this.width, this.height);
      const scale = minDim / (4 * Math.tan((this.fov * DEG) / 4));

      const sx = this.width * 0.5 + dotR * k * scale;
      const sy = this.height * 0.5 - dotU * k * scale;

      if (sx < -160 || sx > this.width + 160 || sy < -160 || sy > this.height + 160) return null;
      return { x: sx, y: sy, k, scale };
    }

    _render(now) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const jd = dateToJD(this.simTime);
      const lst = lstDeg(jd, this.lon);
      const tSec = now * 0.001;

      const sunBody = this.solarBodies[0];
      const sunPos = sunBody ? eqToHoriz(sunBody.ra, sunBody.dec, this.lat, lst) : { az: 0, alt: -30 };
      const effectiveSunAlt = this.isEclipseMode ? -16 : sunPos.alt;

      if (this.elDayAlert) {
        this.elDayAlert.hidden = effectiveSunAlt <= -2 || this.zenMode;
      }

      let starVisibility = 1.0;
      if (effectiveSunAlt < -12) starVisibility = 1.0;
      else if (effectiveSunAlt < 0) starVisibility = clamp(1 - ((effectiveSunAlt + 12) / 12) * 0.65, 0.3, 1);
      else starVisibility = 0.24;

      // 1. Render real ESO Milky Way panorama on underlying WebGL layer
      const glDrawn = this.glRenderer.render({
        viewAz: this.viewAz,
        viewAlt: this.viewAlt,
        fov: this.fov,
        lat: this.lat,
        lst,
        starVis: starVisibility,
        sunAlt: effectiveSunAlt,
        showPano: this.showPano,
      });

      if (glDrawn) {
        ctx.clearRect(0, 0, w, h);
      } else {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, "#040812");
        skyGrad.addColorStop(1, "#13233c");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Optional Equatorial Grid
      if (this.showGrid) {
        this._drawEquatorialGrid(ctx, lst);
      }

      // 3. Subtle twinkling faint stars (more prominent if pano is off)
      if (starVisibility > 0.25 && (!this.showPano || !this.glRenderer.ready)) {
        for (const s of this.bgStars) {
          const pos = eqToHoriz(s.ra, s.dec, this.lat, lst);
          if (pos.alt < 0.5) continue;
          const pt = this._project(pos.az, pos.alt);
          if (!pt) continue;
          const horizonFade = clamp(pos.alt / 10, 0.15, 1);
          const twinkle = 0.72 + 0.28 * Math.sin(tSec * s.speed + s.phase);
          const r = clamp((6.8 - s.mag) * 0.42, 0.5, 1.45);
          ctx.globalAlpha = clamp((6.9 - s.mag) * 0.26, 0.12, 0.72) * starVisibility * horizonFade * twinkle;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 4. Project catalog stars
      const projectedStars = new Map();
      this.projectedHitList = [];

      if (this.catalog) {
        for (const s of this.catalog.stars) {
          const pos = eqToHoriz(s.ra, s.dec, this.lat, lst);
          const pt = this._project(pos.az, pos.alt);
          if (pt) projectedStars.set(s.id, { star: s, pos, pt });
        }

        // 5. Constellation lines
        if (this.showLines) {
          ctx.save();
          ctx.strokeStyle = `rgba(218, 184, 118, ${0.32 * Math.max(0.45, starVisibility)})`;
          ctx.lineWidth = 0.9;
          for (const con of this.catalog.constellations) {
            let sumX = 0,
              sumY = 0,
              cnt = 0;
            for (const [idA, idB] of con.lines) {
              const a = projectedStars.get(idA);
              const b = projectedStars.get(idB);
              if (!a || !b) continue;
              if (a.pos.alt < -2 && b.pos.alt < -2) continue;
              if (Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y) > w * 0.85) continue;
              ctx.beginPath();
              ctx.moveTo(a.pt.x, a.pt.y);
              ctx.lineTo(b.pt.x, b.pt.y);
              ctx.stroke();
              if (a.pos.alt > 2) {
                sumX += a.pt.x;
                sumY += a.pt.y;
                cnt++;
              }
            }
            if (this.showLabels && !this.zenMode && cnt >= 2) {
              const cx = sumX / cnt;
              const cy = sumY / cnt;
              if (cx > 24 && cx < w - 24 && cy > 24 && cy < h - 24) {
                ctx.font = '11px "Noto Serif SC", Georgia, serif';
                ctx.fillStyle = `rgba(222, 188, 120, ${0.62 * Math.max(0.55, starVisibility)})`;
                ctx.textAlign = "center";
                ctx.fillText(con.zh, cx, cy);
              }
            }
          }
          ctx.restore();
        }

        // 6. Catalog Stars
        for (const entry of projectedStars.values()) {
          const { star: s, pos, pt } = entry;
          if (pos.alt < -0.5) continue;
          const horizonFade = clamp((pos.alt + 1) / 8, 0.2, 1);
          const magFactor = clamp((5.0 - s.mag) / 6.2, 0.18, 1.35);
          const radius = 1.0 + Math.pow(magFactor, 1.55) * 3.0;
          const color = bvToColor(s.bv);
          const twinkle = 0.88 + 0.12 * Math.sin(tSec * (1.8 + (s.ra % 1.5)) + s.dec);

          if (s.mag < 2.1) {
            const haloR = radius * (s.mag < 0.5 ? 5.6 : 3.6);
            const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, haloR);
            g.addColorStop(0, color);
            g.addColorStop(0.28, `rgba(220, 232, 255, ${0.30 * starVisibility * horizonFade})`);
            g.addColorStop(1, "rgba(10, 20, 40, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, haloR, 0, Math.PI * 2);
            ctx.fill();
          }

          if (s.mag < 1.1 && starVisibility > 0.4) {
            const spike = radius * 4.2 * twinkle;
            ctx.save();
            ctx.strokeStyle = `rgba(246, 240, 224, ${0.36 * starVisibility * horizonFade})`;
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(pt.x - spike, pt.y);
            ctx.lineTo(pt.x + spike, pt.y);
            ctx.moveTo(pt.x, pt.y - spike);
            ctx.lineTo(pt.x, pt.y + spike);
            ctx.stroke();
            ctx.restore();
          }

          ctx.globalAlpha = clamp(starVisibility * horizonFade * twinkle + 0.12, 0.25, 1);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          if (this.showLabels && !this.zenMode && (s.mag < 1.55 || (this.fov < 58 && s.mag < 2.45))) {
            ctx.font = '11px "Noto Serif SC", Georgia, serif';
            ctx.fillStyle = `rgba(244, 238, 224, ${0.84 * Math.max(0.55, starVisibility) * horizonFade})`;
            ctx.textAlign = "left";
            ctx.fillText(s.name, pt.x + radius + 5, pt.y + 3.5);
          }

          this.projectedHitList.push({
            type: "star",
            data: s,
            pos,
            x: pt.x,
            y: pt.y,
            hitRadius: Math.max(10, radius + 7),
          });
        }

        // 7. Deep-Sky & NASA-Linked Objects
        for (const dso of this.catalog.deepSky) {
          const pos = eqToHoriz(dso.ra, dso.dec, this.lat, lst);
          if (pos.alt < -1) continue;
          const pt = this._project(pos.az, pos.alt);
          if (!pt) continue;
          const isHighlighted =
            (this.selectedItem && this.selectedItem.data && this.selectedItem.data.id === dso.id) ||
            (this.activeNightId === "tycho1572" && dso.id === "sn1572") ||
            (this.activeNightId === "kepler1604" && dso.id === "sn1604") ||
            (this.activeNightId === "song1054" && dso.id === "m1") ||
            (this.activeNightId === "hubble1923" && dso.id === "m31") ||
            (this.activeNightId === "eht2019" && dso.id === "m87");

          ctx.save();
          if (dso.kind === "supernova" && isHighlighted) {
            const pulse = 1 + 0.14 * Math.sin(tSec * 3.2);
            const burstR = 26 * pulse;
            const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, burstR);
            g.addColorStop(0, "#ffffff");
            g.addColorStop(0.25, "rgba(255, 232, 165, 0.92)");
            g.addColorStop(0.6, "rgba(212, 175, 106, 0.32)");
            g.addColorStop(1, "rgba(212, 175, 106, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, burstR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 240, 200, 0.85)";
            ctx.lineWidth = 1.1;
            for (let a = 0; a < 3; a++) {
              const ang = (a * Math.PI) / 3;
              const len = a === 0 ? 22 : 16;
              ctx.beginPath();
              ctx.moveTo(pt.x - Math.cos(ang) * len, pt.y - Math.sin(ang) * len);
              ctx.lineTo(pt.x + Math.cos(ang) * len, pt.y + Math.sin(ang) * len);
              ctx.stroke();
            }
          } else if (dso.kind === "blackhole") {
            const g = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, 13);
            g.addColorStop(0, "rgba(0, 0, 0, 0.95)");
            g.addColorStop(0.45, "rgba(232, 166, 78, 0.78)");
            g.addColorStop(1, "rgba(212, 130, 60, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 12);
            g.addColorStop(0, "rgba(218, 234, 255, 0.52)");
            g.addColorStop(1, "rgba(120, 160, 220, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          if (!this.zenMode || isHighlighted) {
            ctx.save();
            ctx.strokeStyle = isHighlighted ? "rgba(244, 212, 132, 0.95)" : "rgba(212, 175, 106, 0.52)";
            ctx.lineWidth = isHighlighted ? 1.35 : 0.9;
            ctx.setLineDash(isHighlighted ? [] : [2.5, 3]);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isHighlighted ? 13 : 8.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            if (this.showLabels && !this.zenMode) {
              ctx.font = '600 11px "Noto Serif SC", Georgia, serif';
              ctx.fillStyle = isHighlighted ? "#f7de9c" : "rgba(236, 206, 138, 0.88)";
              ctx.textAlign = "left";
              const labelY = dso.id === "hyades" ? pt.y - 12 : pt.y + 4;
              ctx.fillText(dso.name, pt.x + (isHighlighted ? 17 : 12), labelY);
            }
          }

          this.projectedHitList.push({
            type: "deepSky",
            data: dso,
            pos,
            x: pt.x,
            y: pt.y,
            hitRadius: 16,
          });
        }
      }

      // 8. Solar System Bodies
      for (const b of this.solarBodies) {
        const pos = eqToHoriz(b.ra, b.dec, this.lat, lst);
        if (pos.alt < -2) continue;
        const pt = this._project(pos.az, pos.alt);
        if (!pt) continue;

        if (b.kind === "sun") {
          if (this.isEclipseMode) {
            const corona = ctx.createRadialGradient(pt.x, pt.y, 11, pt.x, pt.y, 68);
            corona.addColorStop(0, "rgba(255, 244, 210, 0.95)");
            corona.addColorStop(0.22, "rgba(240, 212, 148, 0.48)");
            corona.addColorStop(0.55, "rgba(182, 200, 232, 0.14)");
            corona.addColorStop(1, "rgba(10, 20, 40, 0)");
            ctx.fillStyle = corona;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 68, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(-0.35);
            ctx.scale(2.1, 0.55);
            const stream = ctx.createRadialGradient(0, 0, 8, 0, 0, 42);
            stream.addColorStop(0, "rgba(255, 236, 186, 0.5)");
            stream.addColorStop(1, "rgba(255, 236, 186, 0)");
            ctx.fillStyle = stream;
            ctx.beginPath();
            ctx.arc(0, 0, 42, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = "#060b14";
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 11.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 238, 195, 0.85)";
            ctx.lineWidth = 1.1;
            ctx.stroke();

            if (!this.zenMode) {
              ctx.font = '600 11.5px "Noto Serif SC", Georgia, serif';
              ctx.fillStyle = "#f7de9c";
              ctx.textAlign = "left";
              ctx.fillText("1919 日全食 · 星光偏折 1.75″", pt.x + 19, pt.y + 4);
            }
          } else {
            const g = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, 38);
            g.addColorStop(0, "#fffdf2");
            g.addColorStop(0.3, "rgba(255, 224, 140, 0.85)");
            g.addColorStop(1, "rgba(255, 200, 100, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 38, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b.kind === "moon") {
          if (this.isEclipseMode) continue;
          const rM = 7.5;
          const glow = ctx.createRadialGradient(pt.x, pt.y, rM * 0.6, pt.x, pt.y, rM * 3.8);
          glow.addColorStop(0, `rgba(244, 236, 214, ${0.22 + b.illum * 0.25})`);
          glow.addColorStop(1, "rgba(244, 236, 214, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rM * 3.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#1b2434";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rM, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rM, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = "#f4ecd8";
          const offset = (1 - b.illum) * rM * 2 * (b.phaseAngle < 180 ? -1 : 1);
          ctx.beginPath();
          ctx.arc(pt.x - offset, pt.y, rM, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (this.showLabels && !this.zenMode) {
            ctx.font = '11px "Noto Serif SC", Georgia, serif';
            ctx.fillStyle = "#f4ecd8";
            ctx.textAlign = "left";
            ctx.fillText("月球", pt.x + 12, pt.y + 4);
          }
        } else {
          const rP = b.id === "venus" || b.id === "jupiter" ? 4.4 : 3.4;
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, rP * 4.5);
          g.addColorStop(0, b.color);
          g.addColorStop(0.35, "rgba(255, 235, 190, 0.35)");
          g.addColorStop(1, "rgba(10, 20, 40, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rP * 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rP, 0, Math.PI * 2);
          ctx.fill();

          if (b.id === "jupiter" && (this.activeNightId === "galileo1610" || this.fov < 58)) {
            ctx.fillStyle = "#fff5d6";
            [-14, -9, 10, 17].forEach((dx) => {
              ctx.beginPath();
              ctx.arc(pt.x + dx, pt.y - dx * 0.22, 1.35, 0, Math.PI * 2);
              ctx.fill();
            });
          }

          if (this.showLabels && !this.zenMode) {
            ctx.font = '600 11.5px "Noto Serif SC", Georgia, serif';
            ctx.fillStyle = b.color;
            ctx.textAlign = "left";
            ctx.fillText(b.name, pt.x + rP + 6, pt.y + 4);
          }
        }

        this.projectedHitList.push({
          type: "solar",
          data: b,
          pos,
          x: pt.x,
          y: pt.y,
          hitRadius: 15,
        });
      }

      // 9. Meteors
      if (starVisibility > 0.5) {
        for (const m of this.meteors) {
          const alpha = Math.sin((m.age / m.life) * Math.PI) * 0.85;
          const tailLen = 0.08;
          const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * tailLen, m.y - m.vy * tailLen);
          grad.addColorStop(0, `rgba(255, 248, 226, ${alpha})`);
          grad.addColorStop(1, "rgba(212, 175, 106, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.vx * tailLen, m.y - m.vy * tailLen);
          ctx.stroke();
        }
      }

      this._drawHorizon(ctx);

      if (this.hoverItem) {
        this._drawHoverTooltip(ctx, this.hoverItem);
      }
    }

    _drawEquatorialGrid(ctx, lst) {
      ctx.save();
      ctx.strokeStyle = "rgba(182, 204, 236, 0.14)";
      ctx.lineWidth = 0.7;
      for (let dec = -60; dec <= 60; dec += 30) {
        ctx.beginPath();
        let started = false;
        for (let ra = 0; ra <= 24; ra += 0.35) {
          const pos = eqToHoriz(ra, dec, this.lat, lst);
          const pt = this._project(pos.az, pos.alt);
          if (!pt || pos.alt < -4) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(pt.x, pt.y);
            started = true;
          } else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      for (let ra = 0; ra < 24; ra += 2) {
        ctx.beginPath();
        let started = false;
        for (let dec = -75; dec <= 85; dec += 4) {
          const pos = eqToHoriz(ra, dec, this.lat, lst);
          const pt = this._project(pos.az, pos.alt);
          if (!pt || pos.alt < -4) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(pt.x, pt.y);
            started = true;
          } else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawHorizon(ctx) {
      const w = this.width;
      const h = this.height;

      // Draw true horizon brass circle sequentially by azimuth (never sort by X!)
      ctx.save();
      ctx.strokeStyle = "rgba(212, 175, 106, 0.42)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      let prev = null;
      for (let step = 0; step <= 180; step++) {
        const az = step * 2;
        const pt = this._project(az, 0);
        if (!pt || pt.x < -120 || pt.x > w + 120 || pt.y < -120 || pt.y > h + 120) {
          prev = null;
          continue;
        }
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 90) {
          ctx.moveTo(pt.x, pt.y);
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
        prev = pt;
      }
      ctx.stroke();
      ctx.restore();

      const cardinals = [
        { az: 0, label: "北 N" },
        { az: 45, label: "东北" },
        { az: 90, label: "东 E" },
        { az: 135, label: "东南" },
        { az: 180, label: "南 S" },
        { az: 225, label: "西南" },
        { az: 270, label: "西 W" },
        { az: 315, label: "西北" },
      ];
      ctx.save();
      ctx.font = '600 11px "Noto Serif SC", Georgia, serif';
      ctx.textAlign = "center";
      for (const c of cardinals) {
        const pt = this._project(c.az, 0);
        if (!pt || pt.x < 24 || pt.x > w - 24 || pt.y < 24 || pt.y > h - 18) continue;
        ctx.fillStyle = c.az % 90 === 0 ? "rgba(232, 198, 126, 0.90)" : "rgba(212, 175, 106, 0.54)";
        ctx.fillText(c.label, pt.x, pt.y + 15);
      }
      ctx.restore();
    }

    _drawHoverTooltip(ctx, item) {
      const refYear = this.simTime.getUTCFullYear();
      let line1 = item.data.name;
      let line2 = "";

      if (item.type === "star") {
        line1 = `${item.data.name} · ${item.data.dist} 光年`;
        line2 = lightDepartureNote(item.data.dist, refYear);
      } else if (item.type === "deepSky") {
        line1 = `${item.data.name} · ${item.data.dist}`;
        line2 = item.data.image ? "点击查看 NASA 高清实拍与对应回目" : "点击打开典藏星卡与对应回目";
      } else if (item.type === "solar") {
        line1 = `${item.data.name} · ${item.data.dist}`;
        line2 = "点击查看 NASA 高清实拍与实时方位";
      }

      ctx.save();
      ctx.strokeStyle = "rgba(244, 212, 132, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.hitRadius + 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '600 12px "Noto Serif SC", Georgia, serif';
      const w1 = ctx.measureText(line1).width;
      ctx.font = '11px "Noto Serif SC", Georgia, serif';
      const w2 = line2 ? ctx.measureText(line2).width : 0;
      const boxW = Math.max(w1, w2) + 22;
      const boxH = line2 ? 44 : 26;

      let bx = item.x + 16;
      let by = item.y - boxH / 2;
      if (bx + boxW > this.width - 12) bx = item.x - boxW - 16;
      by = clamp(by, 14, this.height - boxH - 14);

      ctx.fillStyle = "rgba(8, 14, 26, 0.86)";
      ctx.strokeStyle = "rgba(212, 175, 106, 0.45)";
      ctx.lineWidth = 0.9;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = "#f5ebd6";
      ctx.font = '600 12px "Noto Serif SC", Georgia, serif';
      ctx.textAlign = "left";
      ctx.fillText(line1, bx + 11, by + 17);

      if (line2) {
        ctx.fillStyle = "rgba(218, 198, 152, 0.85)";
        ctx.font = '11px "Noto Serif SC", Georgia, serif';
        ctx.fillText(line2, bx + 11, by + 35);
      }
      ctx.restore();
    }
  }

  window.CelestialObservatory = CelestialObservatory;
})();
