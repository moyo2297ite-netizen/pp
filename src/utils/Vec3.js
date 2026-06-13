/**
 * Vec3 — متجه ثلاثي الأبعاد
 *
 * كل العمليات تُعيد نسخة جديدة (immutable) لتجنب
 * الأخطاء الصعبة الاكتشاف عند مشاركة المراجع.
 */
export class Vec3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  // ─── منشئات ثابتة ────────────────────────────────────────────
  static zero()       { return new Vec3(0, 0, 0); }
  static one()        { return new Vec3(1, 1, 1); }
  static up()         { return new Vec3(0, 1, 0); }
  static right()      { return new Vec3(1, 0, 0); }
  static forward()    { return new Vec3(0, 0, -1); }

  // ─── العمليات الأساسية ────────────────────────────────────────
  add(v)              { return new Vec3(this.x + v.x, this.y + v.y, this.z + v.z); }
  sub(v)              { return new Vec3(this.x - v.x, this.y - v.y, this.z - v.z); }
  scale(s)            { return new Vec3(this.x * s,   this.y * s,   this.z * s);   }
  negate()            { return new Vec3(-this.x, -this.y, -this.z); }

  // ضرب عنصر بعنصر (ليس الضرب النقطي)
  mul(v)              { return new Vec3(this.x * v.x, this.y * v.y, this.z * v.z); }

  // ─── الطول ───────────────────────────────────────────────────
  lengthSq()          { return this.x**2 + this.y**2 + this.z**2; }
  length()            { return Math.sqrt(this.lengthSq()); }

  normalize() {
    const len = this.length();
    if (len < 1e-10) return Vec3.zero();   // تجنب القسمة على صفر
    return this.scale(1 / len);
  }

  // ─── الضرب النقطي والمتجهي ───────────────────────────────────

  /**
   * الضرب النقطي — dot product
   * a · b = |a||b|cos(θ)
   * يُستخدم لـ: قياس التوازي، إسقاط متجه على آخر، حساب الزاوية
   */
  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  /**
   * الضرب المتجهي — cross product
   * a × b = متجه عمودي على كليهما، اتجاهه قاعدة اليد اليمنى
   * يُستخدم لـ: حساب عزم الدوران، المتجهات العمودية
   */
  cross(v) {
    return new Vec3(
      this.y * v.z - this.z * v.y,
      this.z * v.x - this.x * v.z,
      this.x * v.y - this.y * v.x
    );
  }

  // ─── الإسقاط والانعكاس ───────────────────────────────────────

  /**
   * إسقاط هذا المتجه على المتجه n
   * proj = (this · n / |n|²) * n
   */
  projectOnto(n) {
    const s = this.dot(n) / n.lengthSq();
    return n.scale(s);
  }

  /**
   * انعكاس المتجه على سطح محدد بمتجه n
   * r = this - 2(this · n)n   (n يجب أن يكون موحّداً)
   */
  reflect(n) {
    return this.sub(n.scale(2 * this.dot(n)));
  }

  // ─── المسافة ─────────────────────────────────────────────────
  distanceTo(v)       { return this.sub(v).length(); }
  distanceSqTo(v)     { return this.sub(v).lengthSq(); }

  // ─── الاستيفاء ───────────────────────────────────────────────

  /**
   * Linear interpolation — استيفاء خطي
   * t=0 → this   t=1 → v
   * مفيد في CCD وحركة سلسة
   */
  lerp(v, t) {
    return new Vec3(
      this.x + (v.x - this.x) * t,
      this.y + (v.y - this.y) * t,
      this.z + (v.z - this.z) * t
    );
  }

  // ─── مساعدات ─────────────────────────────────────────────────
  clone()             { return new Vec3(this.x, this.y, this.z); }
  toArray()           { return [this.x, this.y, this.z]; }
  isZero(eps = 1e-10) { return this.lengthSq() < eps * eps; }

  toString() {
    return `Vec3(${this.x.toFixed(4)}, ${this.y.toFixed(4)}, ${this.z.toFixed(4)})`;
  }

  // ─── عمليات ثابتة ────────────────────────────────────────────
  static dot(a, b)    { return a.dot(b); }
  static cross(a, b)  { return a.cross(b); }
  static lerp(a, b, t){ return a.lerp(b, t); }

  /**
   * زاوية بين متجهين (بالراديان)
   */
  static angle(a, b) {
    const cos = a.dot(b) / (a.length() * b.length());
    return Math.acos(Math.max(-1, Math.min(1, cos)));   // clamp لتجنب NaN
  }
}
