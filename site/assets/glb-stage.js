/**
 * GlbStage — Self-hosted Three.js 360-degree museum turntable viewer for Sculta .glb artifacts.
 * Lazy-loads Three.js ESM modules only when a reader opens a true 3D artifact (zero home-page overhead).
 */
(() => {
  class GlbStage {
    constructor(containerEl) {
      this.container = containerEl;
      this.mods = null;
      this.modsPromise = null;
      this.renderer = null;
      this.scene = null;
      this.camera = null;
      this.controls = null;
      this.currentRoot = null;
      this.pedestal = null;
      this.rafId = 0;
      this.running = false;
      this.loadToken = 0;
      this.defaultCamPos = null;
      this.defaultTarget = null;
      this.userInteracted = false;
      this.reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this._resizeHandler = () => this.resize();
      this._dblClickHandler = () => this.resetView();
    }

    async _ensureModules() {
      if (this.mods) return this.mods;
      if (!this.modsPromise) {
        this.modsPromise = Promise.all([
          import("three"),
          import("./vendor/three/loaders/GLTFLoader.js"),
          import("./vendor/three/controls/OrbitControls.js"),
          import("./vendor/three/environments/RoomEnvironment.js"),
        ]).then(([THREE, gltfMod, orbitMod, envMod]) => {
          this.mods = {
            THREE,
            GLTFLoader: gltfMod.GLTFLoader,
            OrbitControls: orbitMod.OrbitControls,
            RoomEnvironment: envMod.RoomEnvironment,
          };
          return this.mods;
        });
      }
      return this.modsPromise;
    }

    async _ensureRenderer() {
      const { THREE, OrbitControls, RoomEnvironment } = await this._ensureModules();
      if (this.renderer) return;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.className = "lb-glb-canvas";

      this.container.innerHTML = "";
      this.container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      // Procedural museum lightbox studio environment for realistic brass & speculum reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environmentIntensity = 0.88;
      roomEnv.dispose();
      pmrem.dispose();

      // Warm museum key spot + subtle cool astronomical rim light
      const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
      keyLight.position.set(2.4, 3.6, 2.8);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.radius = 4;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xa8c8ff, 0.72);
      rimLight.position.set(-2.8, 1.6, -2.4);
      scene.add(rimLight);

      const fillLight = new THREE.HemisphereLight(0xf6efe2, 0x1b1714, 0.48);
      scene.add(fillLight);

      // Subtle museum plinth disc + soft contact shadow receiver
      const plinthGeo = new THREE.CylinderGeometry(0.145, 0.158, 0.008, 64);
      const plinthMat = new THREE.MeshStandardMaterial({
        color: 0x1a1714,
        roughness: 0.78,
        metalness: 0.15,
      });
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = -0.004;
      plinth.receiveShadow = true;
      scene.add(plinth);

      // Delicate brass ring inlay on the turntable disc
      const rimGeo = new THREE.TorusGeometry(0.146, 0.0014, 12, 72);
      rimGeo.rotateX(Math.PI / 2);
      const rimMat = new THREE.MeshStandardMaterial({
        color: 0xc9a86a,
        roughness: 0.32,
        metalness: 0.85,
      });
      const plinthRim = new THREE.Mesh(rimGeo, rimMat);
      plinthRim.position.y = 0.0005;
      scene.add(plinthRim);

      this.pedestal = { plinth, plinthRim };

      const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 20);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.065;
      controls.enablePan = false;
      controls.minPolarAngle = 0.12;
      controls.maxPolarAngle = Math.PI * 0.56;
      controls.autoRotate = !this.reduceMotion;
      controls.autoRotateSpeed = 0.9;

      controls.addEventListener("start", () => {
        this.userInteracted = true;
        controls.autoRotate = false;
      });

      renderer.domElement.addEventListener("dblclick", this._dblClickHandler);
      window.addEventListener("resize", this._resizeHandler);

      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.controls = controls;
    }

    async load(glbUrl) {
      const token = ++this.loadToken;
      try {
        await this._ensureRenderer();
        if (token !== this.loadToken) return false;
      } catch (err) {
        console.error("GlbStage init failed:", err);
        return false;
      }

      const { THREE, GLTFLoader } = this.mods;

      // Clear previous artifact mesh
      if (this.currentRoot) {
        this.scene.remove(this.currentRoot);
        this.currentRoot.traverse((obj) => {
          if (obj.isMesh) {
            if (obj.geometry) obj.geometry.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m && m.dispose && m.dispose());
          }
        });
        this.currentRoot = null;
      }

      this.resize();

      return new Promise((resolve) => {
        const loader = new GLTFLoader();
        loader.load(
          glbUrl,
          (gltf) => {
            if (token !== this.loadToken) {
              resolve(false);
              return;
            }
            const root = gltf.scene;
            root.traverse((obj) => {
              if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
              }
            });

            // Normalize base center to (0, 0, 0) resting cleanly on pedestal y = 0
            const box = new THREE.Box3().setFromObject(root);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            root.position.set(-center.x, -box.min.y, -center.z);

            const maxDim = Math.max(size.x, size.y, size.z, 0.1);
            const horizRadius = Math.max(size.x, size.z) * 0.56;
            if (this.pedestal) {
              const scaleP = Math.max(0.95, horizRadius / 0.135);
              this.pedestal.plinth.scale.set(scaleP, 1, scaleP);
              this.pedestal.plinthRim.scale.set(scaleP, 1, scaleP);
            }

            this.scene.add(root);
            this.currentRoot = root;

            // Classic museum 3/4 hero angle showcasing front aperture, side Newtonian eyepiece & ball-socket mount
            const target = new THREE.Vector3(0, size.y * 0.48, 0);
            const dist = maxDim * 1.92;
            this.defaultTarget = target.clone();
            this.defaultCamPos = new THREE.Vector3(dist * 0.78, size.y * 0.74, -dist * 0.64);

            this.controls.minDistance = maxDim * 0.55;
            this.controls.maxDistance = maxDim * 4.2;
            this.userInteracted = false;
            this.controls.autoRotate = !this.reduceMotion;
            this.resetView();

            this.resize();
            this.start();
            resolve(true);
          },
          undefined,
          (err) => {
            console.error("Failed to load GLB:", glbUrl, err);
            resolve(false);
          }
        );
      });
    }

    resetView() {
      if (!this.camera || !this.controls || !this.defaultCamPos || !this.defaultTarget) return;
      this.camera.position.copy(this.defaultCamPos);
      this.controls.target.copy(this.defaultTarget);
      this.controls.update();
    }

    resize() {
      if (!this.renderer || !this.camera || !this.container) return;
      const rect = this.container.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width || window.innerWidth * 0.78));
      const h = Math.max(260, Math.round(rect.height || window.innerHeight * 0.72));
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    }

    start() {
      if (this.running) return;
      this.running = true;
      const tick = () => {
        if (!this.running) return;
        this.rafId = requestAnimationFrame(tick);
        if (this.controls) this.controls.update();
        if (this.renderer && this.scene && this.camera) {
          this.renderer.render(this.scene, this.camera);
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      this.running = false;
      this.loadToken++;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    }
  }

  window.GlbStage = GlbStage;
})();
