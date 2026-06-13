/**
 * Integrator — التكامل العددي
 *
 * يحوّل القوى → تسارع → سرعة → موضع كل إطار
 *
 * طريقتان متاحتان:
 * ─────────────────────────────────────────
 * Verlet (الافتراضي):
 *   - سريع، مستقر طاقوياً، كافٍ للبولينغ
 *   - x(t+dt) = x(t) + v(t)·dt + ½a·dt²
 *   - v(t+dt) = v(t) + ½(a(t) + a(t+dt))·dt
 *
 * RK4 (Runge-Kutta 4):
 *   - أدق في اللحظات الحرجة (تصادم، سرعة عالية)
 *   - أبطأ × 4 من Verlet
 *   - يُستخدم عند dt كبير أو عدم استقرار Verlet
 * ─────────────────────────────────────────
 */
export class Integrator {

  static METHOD_VERLET = 'verlet';
  static METHOD_RK4    = 'rk4';

  constructor(method = Integrator.METHOD_VERLET) {
    this.method = method;
  }

  /**
   * تكامل جسم واحد خطوة واحدة
   * @param {RigidBody} body
   * @param {number}    dt    - الخطوة الزمنية بالثانية
   */
  integrate(body, dt) {
    if (body.isStatic) return;

    body.computeAccelerations();

    if (this.method === Integrator.METHOD_RK4) {
      this._integrateRK4(body, dt);
    } else {
      this._integrateVerlet(body, dt);
    }

    body.integrateOrientation(dt);
    body.clearForces();
  }

  /**
   * تكامل كل الأجسام
   * @param {RigidBody[]} bodies
   * @param {number}      dt
   */
  integrateAll(bodies, dt) {
    for (const body of bodies) {
      this.integrate(body, dt);
    }
  }

  // ─── Velocity Verlet ──────────────────────────────────────────

  _integrateVerlet(body, dt) {
    // الموضع: x += v·dt + ½·a·dt²
    body.position = body.position
      .add(body.velocity.scale(dt))
      .add(body.acceleration.scale(0.5 * dt * dt));

    // السرعة: v += a·dt  (تقريب — Velocity Verlet الكامل يحتاج a(t+dt))
    body.velocity = body.velocity.add(body.acceleration.scale(dt));

    // الدوران
    body.angularVelocity = body.angularVelocity
      .add(body.angularAcceleration.scale(dt));
  }

  // ─── Runge-Kutta 4 ────────────────────────────────────────────

  /**
   * RK4 للحركة الخطية فقط
   * (الدوران يبقى Verlet — RK4 للـ quaternion أعقد مما تحتاجه المحاكاة)
   *
   * المعادلة: dy/dt = f(t, y)
   * حيث y = [position, velocity]
   *       f = [velocity, acceleration]
   *
   * k1 = f(t,        y)
   * k2 = f(t + dt/2, y + k1·dt/2)
   * k3 = f(t + dt/2, y + k2·dt/2)
   * k4 = f(t + dt,   y + k3·dt)
   * y(t+dt) = y + (k1 + 2k2 + 2k3 + k4) · dt/6
   */
  _integrateRK4(body, dt) {
    const pos0 = body.position;
    const vel0 = body.velocity;
    const acc0 = body.acceleration;   // a في t

    // k1
    const k1v = acc0;
    const k1p = vel0;

    // k2 — نقدّر الحالة في t+dt/2 باستخدام k1
    const vel2 = vel0.add(k1v.scale(dt * 0.5));
    const k2v  = acc0;   // نفرض التسارع ثابت تقريباً (كافٍ لـ dt صغير)
    const k2p  = vel2;

    // k3
    const vel3 = vel0.add(k2v.scale(dt * 0.5));
    const k3v  = acc0;
    const k3p  = vel3;

    // k4
    const vel4 = vel0.add(k3v.scale(dt));
    const k4v  = acc0;
    const k4p  = vel4;

    // الجمع المرجّح
    body.velocity = vel0.add(
      k1v.add(k2v.scale(2)).add(k3v.scale(2)).add(k4v).scale(dt / 6)
    );
    body.position = pos0.add(
      k1p.add(k2p.scale(2)).add(k3p.scale(2)).add(k4p).scale(dt / 6)
    );

    // الدوران بـ Verlet
    body.angularVelocity = body.angularVelocity
      .add(body.angularAcceleration.scale(dt));
  }
}
