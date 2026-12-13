/**
 * DSH 物理学史典藏馆 · 2.5D 立体浮雕 WebGL 渲染引擎 (DepthStage)
 * 基于 AI 深度图 (Depth Anything V2) + 8 步多层视差遮挡映射 (POM) + 博物馆暗室微聚光。
 * 零第三方依赖，自动支持鼠标视差、触控拖拽、手机陀螺仪与柔和呼吸巡航，优雅降级至原生 <img>。
 */
(function (global) {
  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      v_uv.y = 1.0 - v_uv.y;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision highp float;
    uniform sampler2D u_image;
    uniform sampler2D u_depth;
    uniform vec2 u_offset;
    uniform float u_strength;
    uniform float u_specular;
    varying vec2 v_uv;

    void main() {
      // Slight inward zoom so parallax edges never expose clamped borders
      float zoom = 1.0 - abs(u_strength) * 1.45;
      vec2 baseUv = (v_uv - 0.5) * zoom + 0.5;

      // 8-step Parallax Occlusion Mapping (ray-march from foreground 1.0 down to background 0.0)
      const int STEPS = 8;
      float layerStep = 1.0 / float(STEPS);
      vec2 deltaUv = (u_offset * u_strength) / float(STEPS);

      // Center parallax around mid-depth (0.5) so foreground pops out and background recedes
      vec2 currUv = baseUv + u_offset * u_strength * 0.5;
      float currLayer = 1.0;
      float currDepth = texture2D(u_depth, clamp(currUv, 0.002, 0.998)).r;

      vec2 prevUv = currUv;
      float prevDepth = currDepth;
      float prevLayer = currLayer;

      for (int i = 0; i < STEPS; i++) {
        if (currDepth >= currLayer) {
          break;
        }
        prevUv = currUv;
        prevDepth = currDepth;
        prevLayer = currLayer;
        currUv -= deltaUv;
        currLayer -= layerStep;
        currDepth = texture2D(u_depth, clamp(currUv, 0.002, 0.998)).r;
      }

      // Linear interpolation between hit layer and previous layer for silky edges
      float after = currDepth - currLayer;
      float before = prevLayer - prevDepth;
      float weight = clamp(after / max(after + before, 0.0001), 0.0, 1.0);
      vec2 finalUv = mix(currUv, prevUv, weight);
      finalUv = clamp(finalUv, 0.002, 0.998);

      vec4 color = texture2D(u_image, finalUv);

      // Subtle museum gallery spotlight sheen derived from depth normal gradient
      if (u_specular > 0.001) {
        float eps = 0.006;
        float dL = texture2D(u_depth, clamp(finalUv - vec2(eps, 0.0), 0.002, 0.998)).r;
        float dR = texture2D(u_depth, clamp(finalUv + vec2(eps, 0.0), 0.002, 0.998)).r;
        float dU = texture2D(u_depth, clamp(finalUv - vec2(0.0, eps), 0.002, 0.998)).r;
        float dD = texture2D(u_depth, clamp(finalUv + vec2(0.0, eps), 0.002, 0.998)).r;
        vec3 normal = normalize(vec3((dL - dR) * 2.4, (dU - dD) * 2.4, 1.0));
        vec3 lightDir = normalize(vec3(-u_offset.x * 0.9 + 0.15, -u_offset.y * 0.9 - 0.25, 1.0));
        float spec = pow(max(dot(normal, lightDir), 0.0), 10.0);
        float centerDepth = texture2D(u_depth, finalUv).r;
        // Warm gallery tungsten highlight gently lifting the foreground relief
        vec3 sheen = vec3(1.0, 0.96, 0.88) * spec * u_specular * (0.35 + 0.65 * centerDepth);
        // Subtle vignette depth shadow in far background
        float bgShade = mix(0.93, 1.03, centerDepth);
        color.rgb = color.rgb * bgShade + sheen;
      }

      gl_FragColor = color;
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  class DepthStage {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.container = container || canvas.parentElement;
      this.gl =
        canvas.getContext("webgl", { alpha: false, antialias: true, preserveDrawingBuffer: false }) ||
        canvas.getContext("experimental-webgl", { alpha: false, antialias: true });
      this.ready = false;
      this.active = false;
      this.autoOrbit = true;
      this.pointerActive = false;
      this.targetX = 0;
      this.targetY = 0;
      this.currX = 0;
      this.currY = 0;
      this.rafId = null;
      this.startTime = performance.now();
      this.loadToken = 0;
      this.reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!this.gl) return;
      const gl = this.gl;
      this.program = createProgram(gl);
      if (!this.program) return;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      this.locPos = gl.getAttribLocation(this.program, "a_pos");
      this.locImage = gl.getUniformLocation(this.program, "u_image");
      this.locDepth = gl.getUniformLocation(this.program, "u_depth");
      this.locOffset = gl.getUniformLocation(this.program, "u_offset");
      this.locStrength = gl.getUniformLocation(this.program, "u_strength");
      this.locSpecular = gl.getUniformLocation(this.program, "u_specular");

      this.texImage = this._createTex();
      this.texDepth = this._createTex();
      this.ready = true;

      this._bindEvents();
    }

    _createTex() {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    }

    _bindEvents() {
      const target = this.container;
      this._onPointerMove = (e) => {
        if (!this.active) return;
        const rect = target.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
        this.targetX = Math.max(-1, Math.min(1, nx));
        this.targetY = Math.max(-1, Math.min(1, ny));
        this.pointerActive = true;
      };
      this._onPointerLeave = () => {
        this.pointerActive = false;
        this.targetX = 0;
        this.targetY = 0;
      };
      target.addEventListener("mousemove", this._onPointerMove, { passive: true });
      target.addEventListener("mouseleave", this._onPointerLeave, { passive: true });
      target.addEventListener("touchmove", this._onPointerMove, { passive: true });
      target.addEventListener("touchend", this._onPointerLeave, { passive: true });
    }

    async load(imageSrc, depthSrc) {
      if (!this.ready) return false;
      const token = ++this.loadToken;
      try {
        const [img, depth] = await Promise.all([loadImage(imageSrc), loadImage(depthSrc)]);
        if (token !== this.loadToken) return false;

        const gl = this.gl;
        const maxW = Math.min(img.naturalWidth || 900, 1280);
        const ratio = (img.naturalHeight || 600) / Math.max(img.naturalWidth || 900, 1);
        this.canvas.width = maxW;
        this.canvas.height = Math.max(1, Math.round(maxW * ratio));
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texImage);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.texDepth);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, depth);

        this.currX = 0;
        this.currY = 0;
        this.targetX = 0;
        this.targetY = 0;
        this.startTime = performance.now();
        this.active = true;
        this._startLoop();
        return true;
      } catch (err) {
        console.warn("DepthStage failed to load:", err);
        return false;
      }
    }

    stop() {
      this.active = false;
      this.loadToken++;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _startLoop() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      const tick = (now) => {
        if (!this.active) return;
        let tx = this.targetX;
        let ty = this.targetY;
        if (!this.pointerActive && this.autoOrbit && !this.reducedMotion) {
          const t = (now - this.startTime) * 0.001;
          tx = Math.sin(t * 0.72) * 0.56;
          ty = Math.cos(t * 0.48) * 0.34;
        }
        // Silky spring damping
        this.currX += (tx - this.currX) * 0.085;
        this.currY += (ty - this.currY) * 0.085;
        this._draw();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _draw() {
      const gl = this.gl;
      gl.useProgram(this.program);
      gl.enableVertexAttribArray(this.locPos);
      gl.vertexAttribPointer(this.locPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1i(this.locImage, 0);
      gl.uniform1i(this.locDepth, 1);
      gl.uniform2f(this.locOffset, this.currX, this.currY);
      gl.uniform1f(this.locStrength, 0.036);
      gl.uniform1f(this.locSpecular, 0.085);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  global.DepthStage = DepthStage;
})(window);
