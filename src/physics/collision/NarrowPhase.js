import { Vec3 } from '../../utils/Vec3.js';
import { Ball }  from '../bodies/Ball.js';
import { Pin }   from '../bodies/Pin.js';

/**
 * NarrowPhase — الكشف الدقيق عن نقاط التلامس
 *
 * يتعامل مع ثلاثة أنواع تصادم في البولينغ:
 *
 * 1. كرة ↔ دبوس      (sphere ↔ capped cylinder)
 * 2. دبوس ↔ دبوس     (cylinder ↔ cylinder) — الأصعب
 * 3. كرة ↔ أرضية     (sphere ↔ plane)
 *
 * النتيجة: مانيفولد التصادم يحتوي على:
 * - نقطة التلامس
 * - المتجه العمودي (normal)
 * - عمق التغلغل (penetration)
 */
export class NarrowPhase {

  /**
   * @param {{ a: RigidBody, b: RigidBody }[]} pairs - من BroadPhase
   * @returns {ContactManifold[]}
   */
  detectContacts(pairs) {
    const contacts = [];

    for (const { a, b } of pairs) {
      const manifold = this._dispatch(a, b);
      if (manifold) contacts.push(manifold);
    }

    return contacts;
  }

  // ─── التوجيه حسب نوع الجسمين ─────────────────────────────────

  _dispatch(a, b) {
    if (a instanceof Ball && b instanceof Pin)  return this._sphereCylinder(a, b);
    if (a instanceof Pin  && b instanceof Ball) return this._sphereCylinder(b, a);
    if (a instanceof Pin  && b instanceof Pin)  return this._cylinderCylinder(a, b);
    if (a instanceof Ball && !(b instanceof Ball) && !(b instanceof Pin))
      return this._spherePlane(a, b);
    return null;
  }

  // ─── 1. كرة ↔ دبوس ───────────────────────────────────────────

  /**
   * نُقرّب الدبوس بخطوط مقطعية (capsule):
   * نجد أقرب نقطة على محور الدبوس للكرة،
   * ثم نتحقق من التداخل بين الكرة وقرص بالقطر المناسب.
   */
  _sphereCylinder(ball, pin) {
    // محور الدبوس من قاعدته لقمته في إحداثيات العالم
    const pinUp    = this._pinAxis(pin);
    const base     = pin.position.clone();   // مركز القاعدة تقريباً
    const top      = base.add(pinUp.scale(pin.height));

    // أقرب نقطة على محور الدبوس لمركز الكرة
    const closest  = this._closestPointOnSegment(ball.position, base, top);

    // المتجه من أقرب نقطة على المحور إلى مركز الكرة
    const delta    = ball.position.sub(closest);
    const dist     = delta.length();

    // نصف قطر الدبوس عند هذه النقطة (تقريب ثابت)
    const pinR     = pin.radius;
    const minDist  = ball.radius + pinR;

    if (dist >= minDist || dist < 1e-8) return null;   // لا تلامس

    const normal      = dist > 1e-8 ? delta.normalize() : Vec3.up();
    const penetration = minDist - dist;
    const contact     = closest.add(normal.scale(pinR));

    return {
      bodyA:       ball,
      bodyB:       pin,
      normal,
      penetration,
      contactPoint: contact
    };
  }

  // ─── 2. دبوس ↔ دبوس ─────────────────────────────────────────

  /**
   * أقرب نقطتين بين قطعتين مستقيمتين (محورا الدبابيس)
   * إذا كانت المسافة بينهما < مجموع نصفي قطريهما → تصادم
   */
  _cylinderCylinder(pinA, pinB) {
    const axisA = this._pinAxis(pinA);
    const axisB = this._pinAxis(pinB);

    const baseA = pinA.position;
    const topA  = baseA.add(axisA.scale(pinA.height));
    const baseB = pinB.position;
    const topB  = baseB.add(axisB.scale(pinB.height));

    const { ptA, ptB } = this._closestSegSegPoints(baseA, topA, baseB, topB);

    const delta   = ptA.sub(ptB);
    const dist    = delta.length();
    const minDist = pinA.radius + pinB.radius;

    if (dist >= minDist || dist < 1e-8) return null;

    const normal      = dist > 1e-8 ? delta.normalize() : new Vec3(1, 0, 0);
    const penetration = minDist - dist;
    const contact     = ptA.add(ptB).scale(0.5);

    return {
      bodyA:       pinA,
      bodyB:       pinB,
      normal,
      penetration,
      contactPoint: contact
    };
  }

  // ─── 3. كرة ↔ أرضية ──────────────────────────────────────────

  _spherePlane(ball, plane) {
    const normal      = new Vec3(0, 1, 0);
    const penetration = ball.radius - ball.position.y;
    if (penetration <= 0) return null;

    return {
      bodyA:       ball,
      bodyB:       plane,
      normal,
      penetration,
      contactPoint: new Vec3(ball.position.x, 0, ball.position.z)
    };
  }

  // ─── مساعدات هندسية ───────────────────────────────────────────

  /** محور الدبوس الرأسي في إحداثيات العالم */
  _pinAxis(pin) {
    const localUp = { x: 0, y: 1, z: 0 };
    return new Vec3(...Object.values(pin.orientation.rotateVec(localUp))).normalize();
  }

  /**
   * أقرب نقطة على قطعة مستقيمة [A,B] لنقطة P
   */
  _closestPointOnSegment(p, a, b) {
    const ab = b.sub(a);
    const ap = p.sub(a);
    const t  = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq()));
    return a.add(ab.scale(t));
  }

  /**
   * أقرب نقطتين على قطعتين مستقيمتين
   * خوارزمية Dan Sunday
   */
  _closestSegSegPoints(p1, p2, p3, p4) {
    const d1  = p2.sub(p1);
    const d2  = p4.sub(p3);
    const r   = p1.sub(p3);
    const a   = d1.dot(d1);
    const e   = d2.dot(d2);
    const f   = d2.dot(r);

    let s, t;
    if (a < 1e-10 && e < 1e-10) {
      return { ptA: p1, ptB: p3 };
    }
    if (a < 1e-10) {
      s = 0; t = Math.max(0, Math.min(1, f / e));
    } else {
      const c = d1.dot(r);
      if (e < 1e-10) {
        t = 0; s = Math.max(0, Math.min(1, -c / a));
      } else {
        const b   = d1.dot(d2);
        const det = a*e - b*b;
        s = det > 1e-10 ? Math.max(0, Math.min(1, (b*f - c*e) / det)) : 0;
        t = (b*s + f) / e;
        if (t < 0)      { t = 0; s = Math.max(0, Math.min(1, -c / a)); }
        else if (t > 1) { t = 1; s = Math.max(0, Math.min(1, (b - c) / a)); }
      }
    }
    return {
      ptA: p1.add(d1.scale(s)),
      ptB: p3.add(d2.scale(t))
    };
  }
}
