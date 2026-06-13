import { Forces }            from './Forces.js';
import { Integrator }        from './Integrator.js';
import { BroadPhase }        from './collision/BroadPhase.js';
import { NarrowPhase }       from './collision/NarrowPhase.js';
import { CollisionResolver } from './collision/CollisionResolver.js';
import { CCD }               from './collision/CCD.js';
import { Ball }              from './bodies/Ball.js';
import { Pin }               from './bodies/Pin.js';
import { Vec3 }              from '../utils/Vec3.js';
import { Quaternion } from '../utils/Quaternion.js'; 
/**
 * World — قلب المحاكاة الفيزيائية
 *
 * ترتيب كل إطار (Game Loop):
 * ──────────────────────────────────────────
 * 1. CCD  → اكتشاف التصادمات السريعة مسبقاً
 * 2. Forces → تطبيق الجاذبية، الاحتكاك، Magnus
 * 3. Integrator → تحديث المواضع والسرعات
 * 4. BroadPhase → قائمة الأزواج المرشّحة
 * 5. NarrowPhase → نقاط التلامس الدقيقة
 * 6. CollisionResolver → تطبيق الدفعات
 * 7. Pin.updateState → تحديث حالة الدبابيس
 * ──────────────────────────────────────────
 *
 * نستخدم Fixed Timestep لاستقرار المحاكاة:
 * dt الحقيقي قد يتفاوت، لكن الفيزياء تُحسب بخطوات ثابتة.
 */
export class World {

  /**
   * @param {object} opts
   * @param {number} opts.fixedDt    - الخطوة الزمنية بالثانية (افتراضي 1/120)
   * @param {number} opts.maxSteps   - أقصى خطوات في إطار واحد (تجنب الانهيار)
   * @param {Lane}   opts.lane
   */
  constructor({
    fixedDt  = 1 / 120,
    maxSteps = 8,
    lane
  } = {}) {
    this.fixedDt  = fixedDt;
    this.maxSteps = maxSteps;
    this.lane     = lane;

    // الأجسام
    this.ball = null;
    this.pins = [];

    // الأنظمة الفيزيائية
    this.forces    = new Forces();
    this.integrator = new Integrator();
    this.broad     = new BroadPhase();
    this.narrow    = new NarrowPhase();
    this.resolver  = new CollisionResolver();
    this.ccd       = new CCD();

    // تراكم الوقت للـ Fixed Timestep
    this._accumulator = 0;

    // إحصاءات للتشخيص والدراسة
    this.stats = {
      frame:         0,
      contacts:      0,
      ccdActivations: 0,
      pinsDown:      0,
    };

    // Callbacks — أحداث يشترك فيها النظام الخارجي
    this.onContact     = null;   // (manifold) => void
    this.onPinFall     = null;   // (pin)      => void
    this.onBallStopped = null;   // ()         => void
  }

  // ─── الإعداد ──────────────────────────────────────────────────

  setBall(ball) { this.ball = ball; }

  addPin(pin)   { this.pins.push(pin); }

  /** تهيئة 10 دبابيس بمواضعهم القياسية */
  setupStandardPins() {
  const pinPositions = World._standardPinPositions();
  for (const pos of pinPositions) {
    const pin       = new Pin();
    pin.position    = pos;
    pin.orientation = Quaternion.identity();
    this.addPin(pin);
  }
}

  get bodies() {
    return this.ball
      ? [this.ball, ...this.pins]
      : [...this.pins];
  }

  // ─── الحلقة الرئيسية ─────────────────────────────────────────

  /**
   * المدخل الرئيسي — يُستدعى من requestAnimationFrame
   * @param {number} realDt - الزمن الحقيقي منذ آخر إطار (بالثانية)
   */
  update(realDt) {
    // تقييد التراكم لمنع "حلقة الموت"
    const clampedDt = Math.min(realDt, 0.1);
    this._accumulator += clampedDt;

    let steps = 0;
    while (this._accumulator >= this.fixedDt && steps < this.maxSteps) {
      this._step(this.fixedDt);
      this._accumulator -= this.fixedDt;
      steps++;
    }

    this.stats.frame++;
  }

  // ─── خطوة فيزيائية واحدة ─────────────────────────────────────

  _step(dt) {
    if (!this.ball && this.pins.length === 0) return;

    // 1. CCD — للكرة فقط إذا كانت سريعة
    if (this.ball) {
      const ccdResult = this.ccd.detect(this.ball, this.pins, dt);
      if (ccdResult) {
        this.ccd.rewindToCOI(this.ball, ccdResult.toi, dt);
        this.stats.ccdActivations++;
      }
    }

    // 2. القوى
    this.forces.applyAll(this.bodies, this.lane, dt);

    // 3. التكامل
    this.integrator.integrateAll(this.bodies, dt);
    // تصادم الدبابيس مع الأرضية
for (const pin of this.pins) {
  if (pin.isStatic) continue;
  if (pin.position.y < 0) {
    pin.position.y = 0;
    pin.velocity.y = 0;
    pin.angularVelocity.x *= 0.5;
    pin.angularVelocity.z *= 0.5;
  }
}

    // 4. تصادم مع الجدران والأرضية
    if (this.ball && this.lane) {
      this._resolveLaneBoundaries();
    }

    // 5. BroadPhase
    const pairs = this.broad.getCandidatePairs(this.bodies);

    // 6. NarrowPhase
    const contacts = this.narrow.detectContacts(pairs);
    this.stats.contacts = contacts.length;

    // 7. حل التصادمات
    if (contacts.length > 0) {
      this.resolver.resolveAll(contacts, dt);
      contacts.forEach(c => this.onContact?.(c));
    }

    // 8. تحديث حالة الدبابيس
    for (const pin of this.pins) {
      const wasStanding = pin.isStanding;
      pin.updateState(dt);
      if (wasStanding && !pin.isStanding) {
        this.stats.pinsDown++;
        this.onPinFall?.(pin);
      }
    }
    // إذا تجاوزت الكرة نهاية المسار
if (this.ball && this.ball.position.z > this.lane.length) {
  this.ball.velocity    = Vec3.zero();
  this.ball.angularVelocity = Vec3.zero();
  this.onBallStopped?.();
}
// أوقف الدبابيس التي تجاوزت حدود المسار
for (const pin of this.pins) {
  if (pin.isStatic) continue;
  if (Math.abs(pin.position.x) > this.lane.width || 
      pin.position.z > this.lane.length + 1) {
    pin.velocity         = Vec3.zero();
    pin.angularVelocity  = Vec3.zero();
    pin.isStatic         = true;
  }
}

    // 9. هل توقفت الكرة؟
    if (this.ball && this._isBallStopped()) {
      this.onBallStopped?.();
    }
  }

  // ─── تصادم مع حدود المسار ────────────────────────────────────

  _resolveLaneBoundaries() {
    const ball = this.ball;

    // الأرضية
    const floor = this.lane.getFloorContact(ball.position, ball.radius);
    if (floor) {
      const n   = new Vec3(floor.normal.x, floor.normal.y, floor.normal.z);
      ball.position.y += floor.penetration;
      const vn  = ball.velocity.dot(n);
      if (vn < 0) {
        ball.velocity = ball.velocity.sub(n.scale((1 + ball.restitution) * vn));
      }
    }

    // الجدران الجانبية
    const wall = this.lane.getWallContact(ball.position, ball.radius);
    if (wall) {
      const n  = new Vec3(wall.normal.x, wall.normal.y, wall.normal.z);
      ball.position = ball.position.add(n.scale(wall.penetration));
      const vn = ball.velocity.dot(n);
      if (vn < 0) {
        ball.velocity = ball.velocity.sub(n.scale((1 + ball.restitution) * vn));
      }
    }
  }

  // ─── مساعدات ─────────────────────────────────────────────────

  // _isBallStopped() {
  //   const ball  = this.ball;
  //   const speed = ball.velocity.length() + ball.angularVelocity.length();
  //   return speed < 0.05;
  // }
_isBallStopped() {
  const speed = this.ball.velocity.length() + this.ball.angularVelocity.length();
  return speed < 0.05;
}
  /**
   * المواضع القياسية للـ 10 دبابيس (إحداثيات المتر)
   * ترتيب المثلث: صف1=1، صف2=2، صف3=3، صف4=4
   * الفجوة بين الدبابيس: 30.5 سم
   */
  static _standardPinPositions() {
    const gap  = 0.305;
    const yPin = 0.0;   // ارتفاع مركز القاعدة عن الأرضية
    const zBase = 18.0;  // بداية منطقة الدبابيس

    return [
      // الصف الأول (أمام)
      new Vec3(0,         yPin, zBase),
      // الصف الثاني
      new Vec3(-gap/2,    yPin, zBase + gap * 0.866),
      new Vec3( gap/2,    yPin, zBase + gap * 0.866),
      // الصف الثالث
      new Vec3(-gap,      yPin, zBase + gap * 1.732),
      new Vec3(0,         yPin, zBase + gap * 1.732),
      new Vec3( gap,      yPin, zBase + gap * 1.732),
      // الصف الرابع
      new Vec3(-gap*1.5,  yPin, zBase + gap * 2.598),
      new Vec3(-gap*0.5,  yPin, zBase + gap * 2.598),
      new Vec3( gap*0.5,  yPin, zBase + gap * 2.598),
      new Vec3( gap*1.5,  yPin, zBase + gap * 2.598),
    ];
  }

  /** إعادة ضبط العالم لرمية جديدة */
  reset() {
    this.ball         = null;
    this.pins         = [];
    this._accumulator = 0;
    this.stats        = { frame: 0, contacts: 0, ccdActivations: 0, pinsDown: 0 };
  }
}
