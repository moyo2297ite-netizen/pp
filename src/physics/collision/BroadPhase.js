import { Ball } from '../bodies/Ball.js';
import { Pin }  from '../bodies/Pin.js';

/**
 * BroadPhase — الكشف السريع عن التصادمات المحتملة
 *
 * المشكلة: مقارنة كل جسم بكل جسم آخر = O(n²)
 * الحل:   AABB (Axis-Aligned Bounding Box)
 *
 * نبني صندوقاً محيطاً لكل جسم، ثم نتحقق فقط من
 * الأزواج التي تتداخل صناديقها.
 * الأزواج المتداخلة تذهب لـ NarrowPhase للفحص الدقيق.
 *
 * في البولينغ: 1 كرة + 10 دبابيس → 11 جسم
 * المقارنات الكاملة: 55 زوج
 * بعد BroadPhase: عادة 2-4 أزواج فقط
 */
export class BroadPhase {

  /**
   * أعد قائمة الأزواج المرشّحة للتصادم
   * @param {RigidBody[]} bodies
   * @returns {{ a: RigidBody, b: RigidBody }[]}
   */
  getCandidatePairs(bodies) {
    const pairs = [];
    const aabbs = bodies.map(b => ({ body: b, aabb: this._buildAABB(b) }));

    for (let i = 0; i < aabbs.length; i++) {
      for (let j = i + 1; j < aabbs.length; j++) {
        const A = aabbs[i];
        const B = aabbs[j];

        // كلاهما ساكن → لا تصادم ممكن
        if (A.body.isStatic && B.body.isStatic) continue;

        if (this._overlaps(A.aabb, B.aabb)) {
          pairs.push({ a: A.body, b: B.body });
        }
      }
    }

    return pairs;
  }

  // ─── AABB ─────────────────────────────────────────────────────

  /**
   * أنشئ صندوقاً محيطاً لجسم
   * للكرة: مبسّط جداً (كرة → مكعب بجانب 2r)
   * للدبوس: أطول قليلاً لحساب الدوران
   *
   * @param {RigidBody} body
   * @returns {{ min: Vec3, max: Vec3 }}
   */
  _buildAABB(body) {
    const p = body.position;

    if (body instanceof Ball) {
      const r = body.radius * 1.05;   // هامش 5%
      return {
        minX: p.x - r, maxX: p.x + r,
        minY: p.y - r, maxY: p.y + r,
        minZ: p.z - r, maxZ: p.z + r,
      };
    }

    if (body instanceof Pin) {
      const r  = body.radius * 1.2;
      const hh = body.height * 0.65;   // هامش للميل
      return {
        minX: p.x - r,  maxX: p.x + r,
        minY: p.y,       maxY: p.y + hh * 2,
        minZ: p.z - r,  maxZ: p.z + r,
      };
    }

    // افتراضي (أرضية، جدار)
    return {
      minX: p.x - 0.2, maxX: p.x + 0.2,
      minY: p.y - 0.2, maxY: p.y + 0.2,
      minZ: p.z - 0.2, maxZ: p.z + 0.2,
    };
  }

  _overlaps(A, B) {
    return A.minX <= B.maxX && A.maxX >= B.minX &&
           A.minY <= B.maxY && A.maxY >= B.minY &&
           A.minZ <= B.maxZ && A.maxZ >= B.minZ;
  }
}
