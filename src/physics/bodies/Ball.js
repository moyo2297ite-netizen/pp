import { RigidBody } from '../RigidBody.js';
import { Mat3 }      from '../../utils/Mat3.js';
import { Vec3 }      from '../../utils/Vec3.js';

/**
 * Ball — كرة البولينغ
 *
 * الأبعاد الحقيقية:
 * - الكتلة: 4.5 ~ 7.25 كغ  (10-16 رطل)
 * - القطر:  21.8 سم
 *
 * ما يضيفه Ball فوق RigidBody:
 * - spin axis + spin rate  (دوران الكرة حول محورها الخاص)
 * - حالة التدحرج: SLIDING → ROLLING
 * - hook angle: ميل مسار الكرة بسبب الدوران
 */
export class Ball extends RigidBody {

  /**
   * @param {object} opts
   * @param {number} opts.mass        - الكتلة بالكيلوغرام (افتراضي 6.35 = 14 رطل)
   * @param {number} opts.radius      - نصف القطر بالمتر
   * @param {number} opts.restitution - معامل الارتداد مع الدبابيس (0.4 ~ 0.6)
   * @param {number} opts.friction    - احتكاك مع المسار (0.06 ~ 0.14 حسب نمط الزيت)
   */
  constructor({
    mass        = 6.35,
    radius      = 0.109,
    restitution = 0.45,
    friction    = 0.10
  } = {}) {
    super({ mass, restitution, friction });

    this.radius = radius;

    // inertia tensor الكرة الصماء: I = (2/5)mr² على كل محور
    this.setInertiaTensor(Mat3.sphereInertia(mass, radius));

    // ─── خصائص البولينغ المحددة ───────────────────────────────

    /**
     * حالة التدحرج — تبدأ دائماً بـ SLIDING
     *
     * SLIDING: السرعة السطحية ≠ السرعة الخطية
     *          → احتكاك كبير يُنشئ عزم دوران
     *
     * ROLLING:  السرعة السطحية = السرعة الخطية
     *          v = ω × r  →  v = ω * radius
     *          → احتكاك تدحرج فقط (صغير جداً)
     */
    this.rollingState = Ball.SLIDING;

    /**
     * rev per second — سرعة دوران الكرة حول محورها
     * اللاعب المحترف: 300-400 rpm ≈ 5-7 rev/s
     */
    this.revRate = 0;         // rev/s

    /**
     * محور الدوران الخاص بالكرة (بإحداثيات الكرة)
     * يُحدده اللاعب عند الرمي
     */
    this.spinAxis = Vec3.up();

    /**
     * زاوية انحناء المسار بالراديان
     * تنتج عن Magnus Effect + احتكاك المسار
     * موجبة = يميناً، سالبة = يساراً
     */
    this.hookAngle = 0;
  }

  // ─── حالات التدحرج ───────────────────────────────────────────
  static SLIDING = 'SLIDING';
  static ROLLING = 'ROLLING';

  /**
   * السرعة السطحية للكرة عند نقطة التلامس مع المسار
   * v_contact = velocity - ω × r_down
   * الفرق بينها وبين سرعة المسار (صفر) = سرعة الانزلاق
   */
  get contactVelocity() {
    const rDown = new Vec3(0, -this.radius, 0);   // من المركز للأسفل
    return this.velocity.add(this.angularVelocity.cross(rDown));
  }

  /**
   * هل وصلت الكرة لحالة التدحرج الكامل؟
   * شرط rolling: |v_contact| < threshold
   */
  checkRollingCondition(threshold = 0.01) {
    if (this.rollingState === Ball.ROLLING) return;
    if (this.contactVelocity.length() < threshold) {
      this.rollingState = Ball.ROLLING;
    }
  }

  /**
   * طاقة حركة الكرة الكلية (خطية + دورانية)
   * للمراقبة والتشخيص
   */
  get kineticEnergy() {
    const linear  = 0.5 * this.mass * this.velocity.lengthSq();
    const I       = (2 / 5) * this.mass * this.radius**2;
    const angular = 0.5 * I * this.angularVelocity.lengthSq();
    return linear + angular;
  }

  /** السرعة الخطية بالمتر/ثانية */
  get speed() { return this.velocity.length(); }

  /** السرعة بالكيلومتر/ساعة (للعرض) */
  get speedKmh() { return this.speed * 3.6; }
}
