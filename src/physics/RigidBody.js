import { Vec3 } from '../utils/Vec3.js';
import { Quaternion } from '../utils/Quaternion.js';
import { Mat3 } from '../utils/Mat3.js';

/**
 * RigidBody — الجسم الصلب الأساسي
 *
 * يمثل أي جسم في العالم الفيزيائي.
 * Ball و Pin يرثان منه ويضيفان خصائصهما فقط.
 */
export class RigidBody {
  constructor({ mass = 1, restitution = 0.5, friction = 0.4 } = {}) {

    // ─── الهوية ───────────────────────────────────────────────
    this.id = RigidBody._nextId++;
    this.isStatic = false;       // true → لا يتأثر بالقوى (الأرض، الجدران)

    // ─── الكتلة والعطالة ──────────────────────────────────────
    this.mass    = mass;
    this.invMass = mass > 0 ? 1 / mass : 0;   // جسم ساكن → invMass = 0

    /**
     * inertia tensor: مقاومة الجسم للدوران حول كل محور.
     * كل شكل (كرة، أسطوانة) يحسبها بطريقة مختلفة.
     * نخزّنها كـ Mat3 ونحسب معكوسها مرة واحدة.
     */
    this.inertiaTensor    = Mat3.identity();
    this.invInertiaTensor = Mat3.identity();   // تُحسب بعد setInertiaTensor()

    // ─── الخصائص المادية ─────────────────────────────────────
    this.restitution = restitution;   // معامل الارتداد  0=لا ارتداد  1=مرن تام
    this.friction    = friction;      // معامل الاحتكاك

    // ─── الحالة الخطية ───────────────────────────────────────
    this.position     = Vec3.zero();
    this.velocity     = Vec3.zero();
    this.acceleration = Vec3.zero();

    // ─── الحالة الدورانية ─────────────────────────────────────
    this.orientation        = Quaternion.identity();   // اتجاه الجسم
    this.angularVelocity    = Vec3.zero();             // rad/s حول كل محور
    this.angularAcceleration = Vec3.zero();

    // ─── تراكم القوى (تُصفَّر كل إطار) ──────────────────────
    this._forceAccum  = Vec3.zero();
    this._torqueAccum = Vec3.zero();
  }

  // ─────────────────────────────────────────────────────────────
  // ضبط tensor العطالة (تستدعيها الأصناف الوارثة)
  // ─────────────────────────────────────────────────────────────

  setInertiaTensor(tensor) {
    this.inertiaTensor    = tensor;
    this.invInertiaTensor = tensor.inverse();
  }

  // ─────────────────────────────────────────────────────────────
  // تطبيق القوى
  // ─────────────────────────────────────────────────────────────

  /**
   * قوة تمر عبر مركز الكتلة → تسبب تسارعاً خطياً فقط
   */
  applyForce(force) {
    if (this.isStatic) return;
    this._forceAccum = this._forceAccum.add(force);
  }

  /**
   * قوة في نقطة محددة من الجسم → تسبب تسارعاً خطياً + عزم دوران
   * @param {Vec3} force  - القوة
   * @param {Vec3} point  - نقطة التطبيق (إحداثيات العالم)
   */
  applyForceAtPoint(force, point) {
    if (this.isStatic) return;
    this._forceAccum  = this._forceAccum.add(force);
    const r           = point.sub(this.position);
    this._torqueAccum = this._torqueAccum.add(r.cross(force));
  }

  /**
   * عزم دوران مباشر
   */
  applyTorque(torque) {
    if (this.isStatic) return;
    this._torqueAccum = this._torqueAccum.add(torque);
  }

  // ─────────────────────────────────────────────────────────────
  // التكامل — يستدعيه Integrator.js وليس هذا الملف مباشرة
  // ─────────────────────────────────────────────────────────────

  /**
   * احسب التسارع من القوى المتراكمة.
   * الـ Integrator يستخدم هذه القيمة لتحديث الحالة.
   */
  computeAccelerations() {
    // a = F / m
    this.acceleration = this._forceAccum.scale(this.invMass);

    // α = I⁻¹ · τ   (في إحداثيات العالم)
    const worldInvI        = this._worldInverseInertia();
    this.angularAcceleration = worldInvI.mulVec(this._torqueAccum);
  }

  /**
   * تحديث الـ orientation من angularVelocity
   * يُستدعى من الـ Integrator بعد تحديث angularVelocity
   */
  integrateOrientation(dt) {
    // dq/dt = 0.5 * ω_quat * q
    const wq = new Quaternion(0,
      this.angularVelocity.x,
      this.angularVelocity.y,
      this.angularVelocity.z
    );
    const dq = wq.multiply(this.orientation).scale(0.5 * dt);
    this.orientation = this.orientation.add(dq).normalize();
  }

  /**
   * صفّر القوى بعد كل إطار
   */
  clearForces() {
    this._forceAccum  = Vec3.zero();
    this._torqueAccum = Vec3.zero();
  }

  // ─────────────────────────────────────────────────────────────
  // مساعدات داخلية
  // ─────────────────────────────────────────────────────────────

  /**
   * tensor العطالة العكسي في إحداثيات العالم:
   * I_world⁻¹ = R · I_body⁻¹ · Rᵀ
   */
  _worldInverseInertia() {
    const R = this.orientation.toRotationMatrix();
    return R.multiply(this.invInertiaTensor).multiply(R.transpose());
  }

  /**
   * سرعة نقطة محددة على الجسم (خطية + دورانية)
   * مفيد جداً في حساب نقاط التصادم
   */
  velocityAtPoint(worldPoint) {
    const r = worldPoint.sub(this.position);
    return this.velocity.add(this.angularVelocity.cross(r));
  }

  // الطاقة الحركية الكلية (خطية + دورانية) — للتحقق والدراسة
  kineticEnergy() {
    const linear  = 0.5 * this.mass * this.velocity.lengthSq();
    const wI      = this._worldInverseInertia().inverse();
    const angular = 0.5 * this.angularVelocity.dot(wI.mulVec(this.angularVelocity));
    return linear + angular;
  }
}

RigidBody._nextId = 0;
