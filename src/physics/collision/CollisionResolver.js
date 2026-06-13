/**
 * CollisionResolver — حل التصادمات بطريقة الدفعة (Impulse)
 *
 * مبدأ العمل:
 * عند التصادم نطبق دفعة فورية (impulse) على الجسمين
 * تغير سرعتيهما بشكل يحفظ قانون بقاء الزخم مع فقد
 * طاقة محكوم بمعامل الارتداد (restitution).
 *
 * صيغة الدفعة:
 * j = -(1 + e) · v_rel · n̂
 *     ─────────────────────────────────────────
 *     (1/mA + 1/mB) + n̂·[(IA⁻¹(rA×n̂))×rA + (IB⁻¹(rB×n̂))×rB]·n̂
 *
 * حيث:
 * e     = min(eA, eB)   معامل الارتداد
 * v_rel = سرعة نقطة التلامس النسبية على طول المتجه العمودي
 * rA,rB = ذراع العزم (من مركز الكتلة لنقطة التلامس)
 * IA,IB = معكوس tensor العطالة في إحداثيات العالم
 */
export class CollisionResolver {

  /**
   * حل جميع التصادمات المكتشفة
   * @param {ContactManifold[]} contacts
   * @param {number} dt
   */
  resolveAll(contacts, dt) {
    for (const contact of contacts) {
      this._resolveContact(contact, dt);
    }
  }

  // ─── حل تصادم واحد ────────────────────────────────────────────

  _resolveContact(contact, dt) {
    const { bodyA, bodyB, normal, penetration, contactPoint } = contact;

    // ─── 1. تصحيح التغلغل (Positional Correction) ─────────────
    // نُزيح الجسمين لمنع التغلغل الكامل
    this._correctPenetration(bodyA, bodyB, normal, penetration);

    // ─── 2. حساب سرعة التقارب ──────────────────────────────────
    const rA     = contactPoint.sub(bodyA.position);
    const rB     = contactPoint.sub(bodyB.position);
    const vA     = bodyA.velocityAtPoint(contactPoint);
    const vB     = bodyB.velocityAtPoint(contactPoint);
    const vRel   = vA.sub(vB);
    const vRelN  = vRel.dot(normal);   // المركّبة العمودية

    // الأجسام تتباعد → لا داعي للحل
    if (vRelN >= 0) return;

    // ─── 3. حساب الدفعة الطبيعية (Normal Impulse) ─────────────
    const e      = Math.min(bodyA.restitution, bodyB.restitution);
    const j      = this._computeImpulseMagnitude(bodyA, bodyB, rA, rB, normal, vRelN, e);

    const impulse = normal.scale(j);
    this._applyImpulse(bodyA,  impulse, rA);
    this._applyImpulse(bodyB, impulse.negate(), rB);

    // ─── 4. الدفعة الاحتكاكية (Friction Impulse) ───────────────
    // بعد الدفعة الطبيعية، نحسب السرعة المماسية المتبقية
    const vRelAfter   = bodyA.velocityAtPoint(contactPoint)
                          .sub(bodyB.velocityAtPoint(contactPoint));
    const tangent     = this._computeTangent(vRelAfter, normal);
    if (!tangent.isZero()) {
      const vRelT     = vRelAfter.dot(tangent);
      const μ         = Math.sqrt(bodyA.friction * bodyB.friction);   // Coulomb
      const jT        = this._computeImpulseMagnitude(
                          bodyA, bodyB, rA, rB, tangent, vRelT, 0
                        );
      // Coulomb cone: جT لا يتجاوز μ·j
      const jTClamped = Math.max(-μ * j, Math.min(μ * j, -jT));
      const frictionImpulse = tangent.scale(jTClamped);
      this._applyImpulse(bodyA,  frictionImpulse, rA);
      this._applyImpulse(bodyB, frictionImpulse.negate(), rB);
    }
  }

  // ─── صيغة الدفعة ──────────────────────────────────────────────

  _computeImpulseMagnitude(bodyA, bodyB, rA, rB, n, vRelN, e) {
    const invMassSum = bodyA.invMass + bodyB.invMass;

    // مساهمة الدوران: n·[(I⁻¹(r×n))×r]·n
    const iA  = bodyA._worldInverseInertia();
    const iB  = bodyB._worldInverseInertia();
    const rAn = rA.cross(n);
    const rBn = rB.cross(n);
    const rotA = iA.mulVec(rAn).cross(rA).dot(n);
    const rotB = iB.mulVec(rBn).cross(rB).dot(n);

    const denom = invMassSum + rotA + rotB;
    if (Math.abs(denom) < 1e-10) return 0;

    return -(1 + e) * vRelN / denom;
  }

  // ─── تطبيق الدفعة على جسم ────────────────────────────────────

  _applyImpulse(body, impulse, r) {
    if (body.isStatic) return;
    body.velocity        = body.velocity.add(impulse.scale(body.invMass));
    const I              = body._worldInverseInertia();
    body.angularVelocity = body.angularVelocity.add(I.mulVec(r.cross(impulse)));
  }

  // ─── تصحيح التغلغل ───────────────────────────────────────────

  /**
   * Baumgarte Stabilization مبسّط
   * نزيح الجسمين بنسبة من التغلغل لمنع تراكمه
   */
  _correctPenetration(bodyA, bodyB, normal, penetration) {
    const SLOP       = 0.005;    // تسامح صغير لمنع الاهتزاز
    const PERCENT    = 0.4;      // نسبة التصحيح كل إطار
    const correction = Math.max(penetration - SLOP, 0) * PERCENT;
    const corrVec    = normal.scale(correction);

    const totalInvMass = bodyA.invMass + bodyB.invMass;
    if (totalInvMass < 1e-10) return;

    if (!bodyA.isStatic)
      bodyA.position = bodyA.position.add(corrVec.scale( bodyA.invMass / totalInvMass));
    if (!bodyB.isStatic)
      bodyB.position = bodyB.position.add(corrVec.scale(-bodyB.invMass / totalInvMass));
  }

  // ─── المماس ───────────────────────────────────────────────────

  /** المتجه المماسي = مكوّن السرعة العمودي على المتجه الطبيعي */
  _computeTangent(vRel, normal) {
    const vNorm    = normal.scale(vRel.dot(normal));
    const tangent  = vRel.sub(vNorm);
    return tangent.isZero() ? tangent : tangent.normalize();
  }
}
