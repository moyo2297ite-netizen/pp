/**
 * Lane — المسار الفيزيائي
 *
 * الأبعاد الحقيقية (USBC):
 * - الطول:  18.29 متر (من خط الرمي إلى المخاريط)
 * - العرض:  1.0668 متر
 *
 * يتحكم Lane في:
 * 1. معامل الاحتكاك حسب الموضع (نمط الزيت)
 * 2. حدود المسار (جوانب + حفرة)
 * 3. التحقق من خروج الكرة عن المسار
 */
export class Lane {

  constructor({
    length = 22.0,   // نستخدم 22m لتوفير مساحة قبل المخاريط للتسارع والتأثيرات الأخرى
    width  = 1.0668,
  } = {}) {
    this.length = length;
    this.width  = width;

    /**
     * نمط الزيت — OilPattern
     *
     * المسار يُقسَّم لمناطق طولية:
     * - الـ 15 قدم الأولى (≈4.5m): زيت كثيف → احتكاك منخفض جداً
     * - المنطقة الوسطى:            زيت متوسط
     * - الـ 5 أقدام الأخيرة:       جاف → احتكاك عالٍ → الكرة تلتقط وتنحني
     *
     * نُمثّله كـ gradient function بدلاً من جدول بحث للدقة
     */
    this.oilPattern = Lane._defaultOilPattern();

    // معاملات الاحتكاك المرجعية
    this.frictionDry  = 0.20;   // منطقة جافة
    this.frictionOily = 0.04;   // منطقة مزلّقة
  }

  // ─── الاحتكاك ─────────────────────────────────────────────────

  /**
   * معامل الاحتكاك عند موضع معين على المسار
   * @param {number} z - الموضع الطولي (0 = بداية المسار)
   * @param {number} x - الموضع الجانبي (0 = منتصف المسار)
   * @returns {number} μ
   */
  frictionAt(z, x) {
    const oilFactor = this.oilPattern(z, x);     // 0 = جاف، 1 = مشبّع بالزيت
    return this.frictionDry + (this.frictionOily - this.frictionDry) * oilFactor;
  }

  // ─── حدود المسار ──────────────────────────────────────────────

  /**
   * هل الكرة داخل حدود المسار؟
   * @param {Vec3} position
   */
  isInBounds(position) {
    return Math.abs(position.x) <= this.width  / 2 &&
           position.z >= 0 &&
           position.z <= this.length;
  }

  /**
   * هل الكرة وصلت لمنطقة الدبابيس؟
   * @param {Vec3} position
   */
  isAtPins(position) {
    return position.z >= this.length - 0.5;   // آخر 50 سم
  }

  /**
   * أقرب نقطة على جدار المسار للكرة
   * تُستخدم في collision detection مع الجدران
   * @param {Vec3} position
   * @returns {{ normal: Vec3, penetration: number } | null}
   */
  getWallContact(position, ballRadius) {
    const halfW = this.width / 2;

    if (position.x - ballRadius < -halfW) {
      return {
        normal:      { x: 1, y: 0, z: 0 },
        penetration: (-halfW) - (position.x - ballRadius)
      };
    }
    if (position.x + ballRadius > halfW) {
      return {
        normal:      { x: -1, y: 0, z: 0 },
        penetration: (position.x + ballRadius) - halfW
      };
    }
    return null;
  }

  /**
   * تقاطع الكرة مع أرضية المسار (المستوى y=0)
   */
  getFloorContact(position, ballRadius) {
    const penetration = ballRadius - position.y;
    if (penetration > 0) {
      return {
        normal:      { x: 0, y: 1, z: 0 },
        penetration
      };
    }
    return null;
  }

  // ─── نمط الزيت الافتراضي ──────────────────────────────────────

  /**
   * دالة تُعيد كمية الزيت (0→1) عند كل نقطة
   * تقريب للنمط الحقيقي المعتمد في البطولات
   */
  static _defaultOilPattern() {
    return (z, x) => {
      // الجزء الأمامي: زيت كثيف
      if (z < 4.5) {
        return 0.90 - 0.15 * Math.abs(x);   // أقل زيتاً عند الحواف
      }
      // المنطقة الوسطى: تناقص تدريجي
      if (z < 13.5) {
        const t = (z - 4.5) / 9.0;          // 0 → 1
        return (0.75 - 0.65 * t) * (1 - 0.2 * Math.abs(x));
      }
      // الجزء الخلفي: جاف تقريباً
      return 0.05;
    };
  }
}
