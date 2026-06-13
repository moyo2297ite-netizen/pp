import { Mat3 } from './Mat3.js';

/**
 * Quaternion — تمثيل الدوران
 *
 * لماذا Quaternion وليس Euler angles؟
 * - يتجنب Gimbal Lock (فقدان درجة حرية عند محاذاة محورين)
 * - الاستيفاء (slerp) سلس ودقيق
 * - أسرع في الحساب من المصفوفات
 *
 * الشكل: q = w + xi + yj + zk
 * حيث w الجزء الحقيقي و (x,y,z) الجزء المتجهي
 */
export class Quaternion {
  constructor(w = 1, x = 0, y = 0, z = 0) {
    this.w = w;
    this.x = x;
    this.y = y;
    this.z = z;
  }

  // ─── منشئات ثابتة ────────────────────────────────────────────
  static identity() { return new Quaternion(1, 0, 0, 0); }

  /**
   * دوران حول محور بزاوية (بالراديان)
   * @param {Vec3}   axis  - محور الدوران (يجب أن يكون موحّداً)
   * @param {number} angle - الزاوية بالراديان
   */
  static fromAxisAngle(axis, angle) {
    const half = angle * 0.5;
    const s    = Math.sin(half);
    return new Quaternion(
      Math.cos(half),
      axis.x * s,
      axis.y * s,
      axis.z * s
    );
  }

  /**
   * من زوايا أويلر (yaw, pitch, roll) بالراديان
   * الترتيب: ZYX
   */
  static fromEuler(yaw, pitch, roll) {
    const cy = Math.cos(yaw   * 0.5), sy = Math.sin(yaw   * 0.5);
    const cp = Math.cos(pitch * 0.5), sp = Math.sin(pitch * 0.5);
    const cr = Math.cos(roll  * 0.5), sr = Math.sin(roll  * 0.5);
    return new Quaternion(
      cr*cp*cy + sr*sp*sy,
      sr*cp*cy - cr*sp*sy,
      cr*sp*cy + sr*cp*sy,
      cr*cp*sy - sr*sp*cy
    );
  }

  // ─── العمليات ─────────────────────────────────────────────────

  add(q) {
    return new Quaternion(
      this.w + q.w,
      this.x + q.x,
      this.y + q.y,
      this.z + q.z
    );
  }

  scale(s) {
    return new Quaternion(this.w * s, this.x * s, this.y * s, this.z * s);
  }

  /**
   * ضرب Quaternions — تركيب دورانين
   * الترتيب مهم: this ثم q
   */
  multiply(q) {
    return new Quaternion(
      this.w*q.w - this.x*q.x - this.y*q.y - this.z*q.z,
      this.w*q.x + this.x*q.w + this.y*q.z - this.z*q.y,
      this.w*q.y - this.x*q.z + this.y*q.w + this.z*q.x,
      this.w*q.z + this.x*q.y - this.y*q.x + this.z*q.w
    );
  }

  /** المرافق — يمثل الدوران العكسي للـ quaternion الموحّد */
  conjugate() {
    return new Quaternion(this.w, -this.x, -this.y, -this.z);
  }

  lengthSq() { return this.w**2 + this.x**2 + this.y**2 + this.z**2; }
  length()   { return Math.sqrt(this.lengthSq()); }

  normalize() {
    const len = this.length();
    if (len < 1e-10) return Quaternion.identity();
    return this.scale(1 / len);
  }

  /**
   * تدوير متجه بهذا الـ quaternion
   * v' = q * v * q⁻¹
   */
  rotateVec(v) {
    const qv  = new Quaternion(0, v.x, v.y, v.z);
    const res = this.multiply(qv).multiply(this.conjugate());
    // نعيد Vec3 — نستورد هنا بشكل ديناميكي لتجنب circular dependency
    return { x: res.x, y: res.y, z: res.z };
  }

  /**
   * تحويل إلى مصفوفة دوران 3×3
   * يستخدمها RigidBody لتحويل inertia tensor إلى إحداثيات العالم
   */
  toRotationMatrix() {
    const { w, x, y, z } = this;
    return new Mat3([
      1 - 2*(y*y + z*z),     2*(x*y - w*z),     2*(x*z + w*y),
          2*(x*y + w*z), 1 - 2*(x*x + z*z),     2*(y*z - w*x),
          2*(x*z - w*y),     2*(y*z + w*x), 1 - 2*(x*x + y*y)
    ]);
  }

  /**
   * Spherical Linear Interpolation
   * استيفاء سلس بين دورانين — يُستخدم في الرندرة وتتبع الحركة
   * t=0 → this   t=1 → q
   */
  slerp(q, t) {
    let dot = this.w*q.w + this.x*q.x + this.y*q.y + this.z*q.z;

    // اختر الطريق الأقصر دائماً
    let qb = q;
    if (dot < 0) {
      dot = -dot;
      qb  = q.scale(-1);
    }

    // إذا كانا متقاربين جداً → interpolation خطي آمن
    if (dot > 0.9995) {
      return new Quaternion(
        this.w + t*(qb.w - this.w),
        this.x + t*(qb.x - this.x),
        this.y + t*(qb.y - this.y),
        this.z + t*(qb.z - this.z)
      ).normalize();
    }

    const theta0 = Math.acos(dot);
    const theta  = theta0 * t;
    const s0     = Math.cos(theta) - dot * Math.sin(theta) / Math.sin(theta0);
    const s1     = Math.sin(theta) / Math.sin(theta0);

    return new Quaternion(
      s0*this.w + s1*qb.w,
      s0*this.x + s1*qb.x,
      s0*this.y + s1*qb.y,
      s0*this.z + s1*qb.z
    );
  }

  /**
   * استخراج زوايا أويلر (للعرض والتشخيص فقط)
   * @returns {{ yaw, pitch, roll }} بالراديان
   */
  toEuler() {
    const { w, x, y, z } = this;
    return {
      roll:  Math.atan2(2*(w*x + y*z), 1 - 2*(x*x + y*y)),
      pitch: Math.asin(Math.max(-1, Math.min(1, 2*(w*y - z*x)))),
      yaw:   Math.atan2(2*(w*z + x*y), 1 - 2*(y*y + z*z))
    };
  }

  clone() { return new Quaternion(this.w, this.x, this.y, this.z); }

  toString() {
    return `Quat(w=${this.w.toFixed(4)}, x=${this.x.toFixed(4)}, y=${this.y.toFixed(4)}, z=${this.z.toFixed(4)})`;
  }
}
