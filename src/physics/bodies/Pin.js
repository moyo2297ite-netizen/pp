import { RigidBody } from '../RigidBody.js';
import { Mat3 }      from '../../utils/Mat3.js';
import { Vec3 }      from '../../utils/Vec3.js';

/**
 * Pin — دبوس البولينغ
 *
 * الأبعاد الحقيقية (USBC standard):
 * - الكتلة:    1.53 كغ
 * - الارتفاع:  38.1 سم
 * - أقصى قطر: 12.0 سم (عند الرقبة السفلية)
 * - قطر القاعدة: 5.7 سم
 *
 * نُمثّله فيزيائياً كأسطوانة رفيعة (تقريب كافٍ للمحاكاة)
 * مع مركز كتلة أعلى من المنتصف الهندسي
 */
export class Pin extends RigidBody {

  /**
   * @param {object} opts
   * @param {number} opts.mass        - الكتلة (افتراضي 1.53 كغ)
   * @param {number} opts.height      - الارتفاع بالمتر
   * @param {number} opts.radius      - نصف القطر الأقصى
   * @param {number} opts.restitution - معامل الارتداد
   * @param {number} opts.friction    - معامل الاحتكاك
   */
  constructor({
    mass        = 1.53,
    height      = 0.381,
    radius      = 0.060,
    restitution = 0.55,
    friction    = 0.25
  } = {}) {
    super({ mass, restitution, friction });

    this.height = height;
    this.radius = radius;

    // inertia tensor أسطوانة
    this.setInertiaTensor(Mat3.cylinderInertia(mass, radius, height));

    // ─── خصائص الدبوس ────────────────────────────────────────

    /**
     * مركز الكتلة الحقيقي للدبوس ليس في منتصفه الهندسي،
     * بل أعلى منه بسبب شكله (أعرض في الأسفل).
     * هذا يؤثر على كيفية سقوطه وزاوية دورانه.
     * القيمة: 0.148 متر من القاعدة (≈ 39% من الارتفاع)
     */
    this.centerOfMassOffset = 0.148;

    /** حالة الدبوس */
    this.state = Pin.STANDING;

    /**
     * زاوية الميل الكلية — إذا تجاوزت الحد → يسقط
     * تُحسب من orientation كل إطار
     */
    this.tiltAngle = 0;      // راديان

    /**
     * حد السقوط — إذا مال الدبوس أكثر من هذا فلن يعود
     * تجريبياً: ≈ 15° في حالة البولينغ الحقيقي
     */
    this.fallThreshold = Math.PI / 12;   // 15°

    /**
     * مؤشر لمنع إعادة حساب التصادم مع دبوس ساقط تماماً
     * بعد سقوطه الكامل يصبح static لتوفير الحسابات
     */
    this._settleTimer = 0;
  }

  // ─── حالات الدبوس ────────────────────────────────────────────
  static STANDING = 'STANDING';
  static FALLING  = 'FALLING';
  static DOWN     = 'DOWN';

  /**
   * تحديث حالة الدبوس بناءً على زاوية الميل الحالية
   * يُستدعى من World.js كل إطار
   */
  updateState(dt) {
    if (this.state === Pin.DOWN) return;

    // استخراج زاوية الميل من الـ quaternion
    // نقيس الانحراف عن المحور الرأسي (Y)
    const up      = { x: 0, y: 1, z: 0 };
    const rotated = this.orientation.rotateVec(up);
    this.tiltAngle = Math.acos(
      Math.max(-1, Math.min(1, rotated.y))   // clamp لتجنب NaN
    );

    if (this.tiltAngle > this.fallThreshold) {
      this.state = Pin.FALLING;
    }

    // بعد السقوط الكامل (سرعة صغيرة جداً) → يصبح ساكناً
    if (this.state === Pin.FALLING) {
      const speed = this.velocity.length() + this.angularVelocity.length();
      if (speed < 0.02) {
        this._settleTimer += dt;
        if (this._settleTimer > 0.3) {   // 300ms بعد السكون
          this.state    = Pin.DOWN;
          this.isStatic = true;          // لا يشارك في الحسابات بعد الآن
        }
      } else {
        this._settleTimer = 0;
      }
    }
  }

  get isStanding() { return this.state === Pin.STANDING; }
  get isFalling()  { return this.state === Pin.FALLING;  }
  get isDown()     { return this.state === Pin.DOWN;     }

  /**
   * أعد تهيئة الدبوس لبداية رمية جديدة
   */
  reset(position) {
    this.position         = position.clone();
    this.velocity         = Vec3.zero();
    this.angularVelocity  = Vec3.zero();
    this.orientation      = /* Quaternion */ null;   // سيُعيّن من الخارج
    this.state            = Pin.STANDING;
    this.isStatic         = false;
    this.tiltAngle        = 0;
    this._settleTimer     = 0;
    this.clearForces();
  }
}
