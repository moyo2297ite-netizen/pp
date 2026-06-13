/**
 * Config — كل ثوابت المحاكاة في مكان واحد
 *
 * بدل أن تبحث عن الأرقام في كل الملفات،
 * كل شيء هنا — تغيّر رقماً وترى الفرق فوراً.
 */
export class Config {
  constructor(overrides = {}) {
    const cfg = this._merge(this._defaults(), overrides);
    Object.assign(this, cfg);
  }

  _defaults() {
    return {

      // ─── الفيزياء ──────────────────────────────────────────
      physics: {
        fixedDt:  1 / 120,   // خطوة الزمن الثابتة (120 إطار/ثانية)
        maxSteps: 8,          // أقصى خطوات في إطار واحد
        gravity:  -9.81,      // م/ث²
      },

      // ─── الكرة ─────────────────────────────────────────────
      ball: {
        mass:        6.35,    // كغ (14 رطل)
        radius:      0.109,   // متر
        restitution: 0.45,    // معامل الارتداد
        friction:    0.10,    // احتكاك مع المسار
      },

      // ─── الدبوس ────────────────────────────────────────────
      pin: {
        mass:        1.53,    // كغ
        height:      0.381,   // متر
        radius:      0.060,   // نصف القطر الأقصى
        restitution: 0.55,
        friction:    0.25,
      },

      // ─── المسار ────────────────────────────────────────────
      lane: {
        length:      22.0,   // متر
        width:       1.0668,  // متر
        frictionDry: 0.20,    // منطقة جافة
        frictionOily: 0.04,   // منطقة مزلّقة
      },

      // ─── الرندرة ───────────────────────────────────────────
      render: {
        ballColor: 0x1a1aff,   // أزرق
        pinColor:  0xf5f5f0,   // أبيض مائل للرمادي
        fov:       45,
        shadows:   true,
      },

      // ─── الـ Debug ─────────────────────────────────────────
      debug: {
        enabled:          false,
        showSpinIndicator: true,
        showAABB:          true,
        showVelocity:      true,
        showAngularVel:    true,
        showContacts:      true,
      },

    };
  }

  // دمج عميق للإعدادات المخصصة
  _merge(base, overrides) {
    const result = { ...base };
    for (const key of Object.keys(overrides)) {
      if (
        typeof overrides[key] === 'object' &&
        overrides[key] !== null &&
        !Array.isArray(overrides[key])
      ) {
        result[key] = this._merge(base[key] ?? {}, overrides[key]);
      } else {
        result[key] = overrides[key];
      }
    }
    return result;
  }
}
