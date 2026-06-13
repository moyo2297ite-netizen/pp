import { Vec3 } from '../utils/Vec3.js';
import { Ball }  from './bodies/Ball.js';

/**
 * Forces — حساب وتطبيق كل القوى على الأجسام
 *
 * القوى المطبّقة في كل إطار:
 * 1. الجاذبية
 * 2. مقاومة الهواء (Drag)
 * 3. Magnus Effect (دوران الكرة → قوة جانبية)
 * 4. احتكاك المسار (مختلف في SLIDING وROLLING)
 */
export class Forces {

  /**
   * @param {object} opts
   * @param {Vec3}   opts.gravity  - عجلة الجاذبية (افتراضي 9.81 لأسفل)
   * @param {number} opts.airDensity - كثافة الهواء كغ/م³
   */
  constructor({
    gravity    = new Vec3(0, -9.81, 0),
    airDensity = 1.225
  } = {}) {
    this.gravity    = gravity;
    this.airDensity = airDensity;
  }

  /**
   * طبّق كل القوى على جميع الأجسام في العالم
   * يُستدعى من World.js كل إطار قبل الـ Integrator
   *
   * @param {RigidBody[]} bodies
   * @param {Lane}        lane
   * @param {number}      dt
   */
  applyAll(bodies, lane, dt) {
    for (const body of bodies) {
      if (body.isStatic) continue;

      this.applyGravity(body);

      if (body instanceof Ball) {
        this.applyDrag(body);
        this.applyMagnus(body);
        this.applyLaneFriction(body, lane);
        body.checkRollingCondition();
      }
    }
  }

  // ─── 1. الجاذبية ──────────────────────────────────────────────

  /**
   * F = m·g
   * بسيطة لكنها الأقوى تأثيراً — تعمل على كل جسم
   */
  applyGravity(body) {
    body.applyForce(this.gravity.scale(body.mass));
  }

  // ─── 2. مقاومة الهواء ────────────────────────────────────────

  /**
   * F_drag = -½ · ρ · Cd · A · v² · v̂
   *
   * للكرة:
   * - Cd ≈ 0.47  (معامل الانسياب للكرة)
   * - A  = π·r²  (المساحة المقطعية)
   *
   * الأثر صغير لكن يؤثر على الدقة في المسافات الطويلة
   */
  applyDrag(ball) {
    const v       = ball.velocity;
    const speed   = v.length();
    if (speed < 0.001) return;

    const Cd      = 0.47;
    const A       = Math.PI * ball.radius ** 2;
    const dragMag = 0.5 * this.airDensity * Cd * A * speed * speed;

    ball.applyForce(v.normalize().scale(-dragMag));
  }

  // ─── 3. Magnus Effect ────────────────────────────────────────

  /**
   * القوة الناتجة عن دوران الكرة في الهواء
   * F_magnus = ρ · V_ball · (ω × v) · Cm
   *
   * هذه هي المسؤولة عن انحناء الكرة (hook) في البولينغ
   * كلما زاد revRate → زاد التأثير
   *
   * @param {Ball} ball
   */
  applyMagnus(ball) {
    const speed = ball.velocity.length();
    if (speed < 0.5 || ball.angularVelocity.isZero()) return;

    // حجم الكرة
    const V  = (4 / 3) * Math.PI * ball.radius ** 3;
    const Cm = 0.25;   // معامل Magnus تجريبي للبولينغ

    // F = ρ · Cm · V · (ω × v)
    const lift = ball.angularVelocity.cross(ball.velocity);
    ball.applyForce(lift.scale(this.airDensity * Cm * V));
  }

  // ─── 4. احتكاك المسار ────────────────────────────────────────

  /**
   * الاحتكاك هو أعقد قوة في البولينغ — له مرحلتان:
   *
   * SLIDING: الكرة تنزلق → احتكاك حركي كبير
   *   - يُنشئ عزم دوران يسرّع دوران الكرة
   *   - يُبطئ السرعة الخطية
   *   - مستمر حتى تصل الكرة لـ ROLLING
   *
   * ROLLING: الكرة تتدحرج → احتكاك تدحرج صغير جداً
   *   - يُبطئ الكرة ببطء
   *   - لا يُنشئ عزم دوران يُذكر
   *
   * @param {Ball} ball
   * @param {Lane} lane
   */
  applyLaneFriction(ball, lane) {
    const μ = lane.frictionAt(ball.position.z, ball.position.x);

    if (ball.rollingState === Ball.SLIDING) {
      this._applySlidingFriction(ball, μ);
    } else {
      this._applyRollingFriction(ball, μ);
    }
  }

  _applySlidingFriction(ball, μ) {
    // سرعة نقطة التلامس مع المسار
    const vContact = ball.contactVelocity;
    if (vContact.isZero()) return;

    // القوة العمودية (Normal force) = mg في الحالة العادية
    const N       = ball.mass * Math.abs(this.gravity.y);
    const fMag    = μ * N;

    // اتجاه الاحتكاك: عكس اتجاه الانزلاق
    const fDir    = vContact.normalize().negate();
    const friction = fDir.scale(fMag);

    // 1) قوة تُبطئ الحركة الخطية
    ball.applyForce(friction);

    // 2) عزم يُسرّع دوران الكرة
    //    τ = r × F   حيث r = (0, -radius, 0)
    const rDown = new Vec3(0, -ball.radius, 0);
    ball.applyTorque(rDown.cross(friction));
  }

  _applyRollingFriction(ball, μ) {
    // احتكاك التدحرج صغير جداً ≈ 1-2% من الاحتكاك الحركي
    const rollingMu = μ * 0.015;
    const speed     = ball.velocity.length();
    if (speed < 0.001) return;

    const N    = ball.mass * Math.abs(this.gravity.y);
    const fMag = rollingMu * N;

    ball.applyForce(ball.velocity.normalize().scale(-fMag));
  }
}
