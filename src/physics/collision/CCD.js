import { Vec3 } from '../../utils/Vec3.js';

/**
 * CCD — Continuous Collision Detection
 *
 * المشكلة (Tunneling):
 * إذا كانت الكرة سريعة جداً، قد تعبر خلال دبوس بين إطارين
 * لأن الـ NarrowPhase يفحص الأوضاع فقط في بداية ونهاية كل إطار.
 *
 * مثال: كرة بسرعة 8 م/ث وdt = 16ms → تتحرك 12.8 سم في إطار واحد
 *       قطر الدبوس ≈ 12 سم → التغلغل ممكن جداً
 *
 * الحل: Swept Volume Test
 * نبني كبسولة (capsule) من موضع الكرة في t إلى موضعها في t+dt
 * ونتحقق من تقاطعها مع الأجسام
 *
 * الناتج: وقت التصادم الأول TOI ∈ [0,1]
 *         0 = في البداية، 1 = في النهاية
 *         نُوقف التكامل عند TOI ونحل التصادم هناك
 */
export class CCD {

  /**
   * @param {number} threshold - السرعة التي فوقها نفعّل CCD (م/ث)
   */
  constructor(threshold = 5.0) {
    this.threshold = threshold;
  }

  /**
   * تحقق من تصادم مستمر للكرة مع قائمة الأجسام
   *
   * @param {Ball}        ball   - الكرة المتحركة
   * @param {RigidBody[]} bodies - الأجسام الأخرى
   * @param {number}      dt     - خطوة الزمن
   * @returns {{ toi: number, bodyB: RigidBody } | null}
   *          أبكر تصادم أو null إذا لا شيء
   */
  detect(ball, bodies, dt) {
    // CCD ضرورية فقط فوق حد السرعة
    if (ball.velocity.length() < this.threshold) return null;

    const posStart = ball.position;
    const posEnd   = ball.position.add(ball.velocity.scale(dt));

    let earliest = null;

    for (const body of bodies) {
      if (body === ball || body.isStatic) continue;

      const toi = this._sweepSphereCylinder(
        posStart, posEnd, ball.radius,
        body
      );

      if (toi !== null) {
        if (!earliest || toi < earliest.toi) {
          earliest = { toi, bodyB: body };
        }
      }
    }

    return earliest;
  }

  /**
   * Swept sphere vs static cylinder (الدبوس يُفترض ثابتاً خلال dt)
   *
   * نجد أصغر t ∈ [0,1] تتلامس عنده الكرة مع الدبوس
   *
   * @returns {number|null} TOI أو null إذا لا تصادم
   */
  _sweepSphereCylinder(posA, posB, rSphere, pin) {
    // محور الدبوس
    const pinBase = pin.position;
    const pinUp   = new Vec3(0, 1, 0);   // تبسيط: الدبوس دائماً رأسي تقريباً
    const pinTop  = pinBase.add(pinUp.scale(pin.height));
    const rPin    = pin.radius;
    const rSum    = rSphere + rPin;

    // نبحث عن t يجعل المسافة من مركز الكبسولة لمحور الدبوس = rSum
    // نعمل في المستوى الأفقي (XZ) أولاً كتبسيط
    const dx  = posB.x - posA.x;
    const dz  = posB.z - posA.z;
    const cx  = posA.x - pinBase.x;
    const cz  = posA.z - pinBase.z;

    const a = dx*dx + dz*dz;
    const b = 2 * (cx*dx + cz*dz);
    const c = cx*cx + cz*cz - rSum*rSum;

    const disc = b*b - 4*a*c;
    if (disc < 0) return null;   // لا تقاطع أفقي

    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) / (2 * a);
    const t2 = (-b + sqrtDisc) / (2 * a);

    // نريد أصغر t موجب داخل [0,1]
    for (const t of [t1, t2].sort((a, b) => a - b)) {
      if (t < 0 || t > 1) continue;

      // تحقق من النطاق الرأسي للدبوس
      const hitY = posA.y + (posB.y - posA.y) * t;
      if (hitY + rSphere >= pinBase.y && hitY - rSphere <= pinBase.y + pin.height) {
        return t;
      }
    }

    return null;
  }

  /**
   * إذا اكتُشف TOI، نُعيد الكرة لموضعها عند التصادم
   * ونتوقف عن التكامل لبقية الإطار
   *
   * @param {Ball}   ball
   * @param {number} toi   - ∈ [0,1]
   * @param {number} dt
   */
  rewindToCOI(ball, toi, dt) {
    // الموضع عند لحظة التصادم الفعلية
    ball.position = ball.position.add(ball.velocity.scale(toi * dt));
    // الوقت المتبقي بعد التصادم يعالجه World في الإطار التالي
  }
}
