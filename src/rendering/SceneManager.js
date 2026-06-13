import * as THREE from 'three';

/**
 * SceneManager — إعداد وإدارة المشهد الثلاثي الأبعاد
 *
 * مسؤول عن:
 * - إنشاء الـ Scene, Camera, Renderer
 * - الإضاءة
 * - حلقة الرندرة (render loop)
 * - تغيير حجم النافذة
 */
export class SceneManager {

  /**
   * @param {HTMLCanvasElement} canvas - عنصر الـ canvas في الصفحة
   */
  constructor(canvas) {
    this.canvas = canvas;

    // ─── الـ Renderer ─────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha:     false,
    });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;   // ظلال ناعمة

    // ─── المشهد ───────────────────────────────────────────────
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a2e);
    this.scene.fog         = new THREE.Fog(0x1a1a2e, 20, 40);

    // ─── الكاميرا ─────────────────────────────────────────────
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
  // الموضع الابتدائي
this.camera.position.set(0, 3, -2);
this.camera.lookAt(0, 0, 5);
    // ─── الإضاءة ──────────────────────────────────────────────
    this._setupLights();

    // ─── تغيير حجم النافذة ───────────────────────────────────
    window.addEventListener('resize', () => this._onResize());

    // ─── حالة الحلقة ─────────────────────────────────────────
    this._running    = false;
    this._lastTime   = 0;
    this._onUpdateCb = null;
  }

  // ─── الإضاءة ──────────────────────────────────────────────────

  _setupLights() {
    // ضوء محيطي خافت
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambient);

    // ضوء رئيسي مع ظلال
    const main = new THREE.DirectionalLight(0xffffff, 0.9);
    main.position.set(3, 8, -2);
    main.castShadow            = true;
    main.shadow.mapSize.width  = 2048;
    main.shadow.mapSize.height = 2048;
    main.shadow.camera.near    = 0.5;
    main.shadow.camera.far     = 30;
    main.shadow.camera.left    = -5;
    main.shadow.camera.right   =  5;
    main.shadow.camera.top     =  25;
    main.shadow.camera.bottom  = -5;
    this.scene.add(main);

    // ضوء ملء خفيف
    const fill = new THREE.DirectionalLight(0x8888ff, 0.3);
    fill.position.set(-3, 4, 5);
    this.scene.add(fill);
  }

  // ─── إضافة وإزالة أجسام ──────────────────────────────────────

  add(object3D)    { this.scene.add(object3D);    }
  remove(object3D) { this.scene.remove(object3D); }

  // ─── تتبع الكرة بالكاميرا ────────────────────────────────────

  /**
   * يُحرّك الكاميرا لتبقى خلف الكرة أثناء حركتها
   * @param {THREE.Vector3} ballPosition
   */
 followBall(ballPosition) {
  const targetX = ballPosition.x * 0.3;
  const targetZ = ballPosition.z - 5;

  this.camera.position.x += (targetX - this.camera.position.x) * 0.05;
  this.camera.position.z += (targetZ - this.camera.position.z) * 0.05;
  this.camera.lookAt(ballPosition.x, 0, ballPosition.z + 10);
}
  // ─── حلقة الرندرة ─────────────────────────────────────────────

  /**
   * ابدأ حلقة الرندرة
   * @param {function} onUpdate - (dt) => void
   */
  start(onUpdate) {
    this._onUpdateCb = onUpdate;
    this._running    = true;
    this._lastTime   = performance.now();
    requestAnimationFrame(t => this._loop(t));
  }

  stop() { this._running = false; }

  _loop(timestamp) {
    if (!this._running) return;

    const dt = Math.min((timestamp - this._lastTime) / 1000, 0.05);
    this._lastTime = timestamp;

    this._onUpdateCb?.(dt);
    this.renderer.render(this.scene, this.camera);

    requestAnimationFrame(t => this._loop(t));
  }

  // ─── تغيير الحجم ──────────────────────────────────────────────

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}
