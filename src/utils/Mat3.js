import { Vec3 } from './Vec3.js';

/**
 * Mat3 — مصفوفة 3×3
 *
 * تُستخدم أساساً لـ:
 * - inertia tensor وعكسه
 * - تحويل inertia tensor إلى إحداثيات العالم: R·I·Rᵀ
 *
 * التخزين: row-major
 * m = [ m00 m01 m02 ]
 *     [ m10 m11 m12 ]
 *     [ m20 m21 m22 ]
 *
 * الـ array: [m00, m01, m02, m10, m11, m12, m20, m21, m22]
 */
export class Mat3 {
  /**
   * @param {number[]} e - مصفوفة من 9 عناصر (row-major)، الافتراضي صفر
   */
  constructor(e = null) {
    this.e = e ? [...e] : new Array(9).fill(0);
  }

  // ─── منشئات ثابتة ────────────────────────────────────────────
  static identity() {
    return new Mat3([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1
    ]);
  }

  static zero() { return new Mat3(); }

  /**
   * مصفوفة inertia tensor للكرة الصلبة الصماء:
   * I = (2/5) * m * r²  لكل محور
   */
  static sphereInertia(mass, radius) {
    const i = (2 / 5) * mass * radius * radius;
    return new Mat3([
      i, 0, 0,
      0, i, 0,
      0, 0, i
    ]);
  }

  /**
   * مصفوفة inertia tensor للأسطوانة (الدبوس) حول مركزها:
   * Ixx = Izz = (1/12)*m*(3r² + h²)
   * Iyy = (1/2)*m*r²   (حول محور الارتفاع)
   */
  static cylinderInertia(mass, radius, height) {
    const Iside = (1 / 12) * mass * (3 * radius**2 + height**2);
    const Iaxis = (1 / 2)  * mass * radius**2;
    return new Mat3([
      Iside, 0,     0,
      0,     Iaxis, 0,
      0,     0,     Iside
    ]);
  }

  // ─── وصول للعناصر ────────────────────────────────────────────
  get(row, col)          { return this.e[row * 3 + col]; }
  set(row, col, val)     { this.e[row * 3 + col] = val; return this; }

  // ─── العمليات ─────────────────────────────────────────────────

  /** ضرب مصفوفتين 3×3 */
  multiply(m) {
    const a = this.e, b = m.e, r = new Array(9);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        r[row*3 + col] =
          a[row*3+0] * b[0*3+col] +
          a[row*3+1] * b[1*3+col] +
          a[row*3+2] * b[2*3+col];
      }
    }
    return new Mat3(r);
  }

  /** ضرب المصفوفة في متجه: M·v */
  mulVec(v) {
    const e = this.e;
    return new Vec3(
      e[0]*v.x + e[1]*v.y + e[2]*v.z,
      e[3]*v.x + e[4]*v.y + e[5]*v.z,
      e[6]*v.x + e[7]*v.y + e[8]*v.z
    );
  }

  /** ضرب بعدد */
  scale(s) { return new Mat3(this.e.map(v => v * s)); }

  /** المنقولة — Rᵀ */
  transpose() {
    const e = this.e;
    return new Mat3([
      e[0], e[3], e[6],
      e[1], e[4], e[7],
      e[2], e[5], e[8]
    ]);
  }

  /**
   * المحدد — determinant
   * يُستخدم لحساب المعكوس والتحقق من قابلية العكس
   */
  determinant() {
    const [a,b,c, d,e,f, g,h,i] = this.e;
    return a*(e*i - f*h) - b*(d*i - f*g) + c*(d*h - e*g);
  }

  /**
   * المعكوس — inverse
   * لـ inertia tensor: يُحسب مرة واحدة ويُخزَّن
   */
  inverse() {
    const [a,b,c, d,e,f, g,h,i] = this.e;
    const det = this.determinant();

    if (Math.abs(det) < 1e-12) {
      console.warn('Mat3.inverse(): مصفوفة شبه منفردة، لا يمكن عكسها');
      return Mat3.identity();
    }

    const invDet = 1 / det;
    return new Mat3([
      (e*i - f*h) * invDet,  (c*h - b*i) * invDet,  (b*f - c*e) * invDet,
      (f*g - d*i) * invDet,  (a*i - c*g) * invDet,  (c*d - a*f) * invDet,
      (d*h - e*g) * invDet,  (b*g - a*h) * invDet,  (a*e - b*d) * invDet
    ]);
  }

  clone() { return new Mat3([...this.e]); }

  toString() {
    const f = n => n.toFixed(4).padStart(9);
    const e = this.e;
    return `Mat3:\n[${f(e[0])} ${f(e[1])} ${f(e[2])} ]\n`
         + `[${f(e[3])} ${f(e[4])} ${f(e[5])} ]\n`
         + `[${f(e[6])} ${f(e[7])} ${f(e[8])} ]`;
  }
}
