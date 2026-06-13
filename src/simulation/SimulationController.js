import { World }          from '../physics/World.js';
import { Ball }           from '../physics/bodies/Ball.js';
import { Lane }           from '../physics/bodies/Lane.js';
import { Quaternion }     from '../utils/Quaternion.js';
import { Vec3 }           from '../utils/Vec3.js';
import { BallMesh }       from '../rendering/BallMesh.js';
import { PinMesh }        from '../rendering/PinMesh.js';
import { LaneMesh }       from '../rendering/LaneMesh.js';
import { DebugRenderer }  from '../rendering/DebugRenderer.js';
import { SceneManager }   from '../rendering/SceneManager.js';
import { Config }         from './Config.js';
// import { AudioManager } from '../audio/AudioManager.js';

/**
 * SimulationController — الجسر بين الفيزياء والرندرة
 *
 * مسؤول عن:
 * 1. إنشاء عالم الفيزياء وربطه بالمشهد
 * 2. تحديث الفيزياء كل إطار
 * 3. نقل الحالة من الفيزياء إلى الـ Meshes
 * 4. التحكم في play / pause / reset
 * 5. تمرير الأحداث (تصادم، سقوط دبوس)
 */
export class SimulationController {

  /**
   * @param {SceneManager} sceneManager
   * @param {Config}       config
   */
  constructor(sceneManager, config = new Config()) {
    this.scene  = sceneManager;
    this.config = config;

    // ─── الفيزياء ─────────────────────────────────────────────
    this._lane  = new Lane(config.lane);
    this._world = new World({
      fixedDt:  config.physics.fixedDt,
      maxSteps: config.physics.maxSteps,
      lane:     this._lane,
    });

    // ─── الرندرة ──────────────────────────────────────────────
    this._laneMesh = new LaneMesh(this._lane);
    this._laneMesh.addTo(this.scene.scene);

    this._ballMesh = null;    // يُنشأ عند throwBall()
    this._pinMeshes = [];

    this._debug = new DebugRenderer(this.scene.scene);
    this._debug.setVisible(config.debug.enabled);

    // ─── الحالة ───────────────────────────────────────────────
    this._paused     = false;
    this._contacts   = [];    // نقاط التلامس من آخر إطار

    // ─── أحداث الفيزياء ───────────────────────────────────────
    this._world.onContact = (manifold) => {
      this._contacts.push(manifold);
    };
    this._world.onPinFall = (pin) => {
      this.onPinFall?.(pin);
    };
    this._world.onBallStopped = () => {
      this.onBallStopped?.();
    };

    // ─── إعداد الدبابيس ───────────────────────────────────────
    this._setupPins();

    // ─── إعداد الصوتيات ───────────────────────────────────────
    // this.audio = new AudioManager();  
  }

  // ─── الإعداد ──────────────────────────────────────────────────

  _setupPins() {
    this._world.setupStandardPins();

    for (const pin of this._world.pins) {
      // إعطاء كل دبوس orientation حقيقي
      pin.orientation = Quaternion.identity();

      const mesh = new PinMesh(pin, { color: this.config.render.pinColor });
      mesh.addTo(this.scene.scene);
      this._pinMeshes.push(mesh);
    }
  }

  // ─── رمي الكرة ────────────────────────────────────────────────

  /**
   * @param {object} opts
   * @param {number} opts.speed      - السرعة الأولية م/ث
   * @param {number} opts.angle      - زاوية الرمي راديان (0=مستقيم)
   * @param {number} opts.revRate    - دوران الكرة rev/s
   * @param {number} opts.posX      - موضع الرمي الجانبي
   */
  throwBall({ speed = 7, angle = 0, revRate = 4, posX = 0 } = {}) {
    // أزل الكرة القديمة إن وجدت
    if (this._ballMesh) {
      this._ballMesh.removeFrom(this.scene.scene);
    }

    const ball = new Ball(this.config.ball);
    ball.position    = new Vec3(posX, ball.radius, 0.3);
    ball.orientation = Quaternion.identity();

    // السرعة الأولية
    ball.velocity = new Vec3(
      Math.sin(angle) * speed,
      0,
      Math.cos(angle) * speed
    );

    // الدوران الأولي (axis = Y مع ميل بسيط لإنشاء hook)
    ball.revRate      = revRate;
   ball.angularVelocity = new Vec3(0, 0, revRate * 2 * Math.PI);

    this._world.setBall(ball);

    this._ballMesh = new BallMesh(ball, { color: this.config.render.ballColor });
    this._ballMesh.addTo(this.scene.scene);
    this._ballMesh.showSpinIndicator(this.config.debug.showSpinIndicator);
  }

  // ─── الحلقة الرئيسية ─────────────────────────────────────────

  /**
   * يُستدعى من SceneManager كل إطار
   * @param {number} dt - الزمن الحقيقي بالثانية
   */
  update(dt) {
    if (this._paused) return;

    this._contacts = [];

    // 1. تحديث الفيزياء
    this._world.update(dt);

    // 2. نقل الحالة للـ Meshes
    this._ballMesh?.update();
    for (const mesh of this._pinMeshes) mesh.update();

    // 3. تتبع الكرة بالكاميرا
    if (this._world.ball) {
      const p = this._world.ball.position;
      this.scene.followBall({ x: p.x, y: p.y, z: p.z });
    }

    // 4. DebugRenderer
    if (this.config.debug.enabled) {
      this._debug.update(this._world.bodies, this._contacts);
    }
  }

  // ─── التحكم ───────────────────────────────────────────────────

  pause()  { this._paused = true;  }
  resume() { this._paused = false; }

  toggleDebug() {
    this.config.debug.enabled = !this.config.debug.enabled;
    this._debug.setVisible(this.config.debug.enabled);
  }

  /**
   * إعادة ضبط كل شيء — دبابيس جديدة وكرة جديدة
   */
  reset() {
    // أزل الـ meshes القديمة
    this._ballMesh?.removeFrom(this.scene.scene);
    this._pinMeshes.forEach(m => m.removeFrom(this.scene.scene));
    this._pinMeshes = [];

    this._world.reset();
    this._setupPins();
  }

  // ─── إحصاءات للدراسة ─────────────────────────────────────────

  get stats()       { return this._world.stats; }
  get ballSpeed()   { return this._world.ball?.speed ?? 0; }
  get ballEnergy()  { return this._world.ball?.kineticEnergy ?? 0; }
  get pinsDown()    { return this._world.pins.filter(p => p.isDown).length; }

  // Callbacks
  onPinFall     = null;
  onBallStopped = null;
}
