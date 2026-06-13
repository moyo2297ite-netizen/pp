import * as THREE from 'three';

/**
 * PinMesh — الشكل المرئي للدبوس
 *
 * الدبوس الحقيقي شكله معقد (مثل قنينة)
 * نُقرّبه بـ Lathe geometry — نرسم مقطع جانبي ثم ندوره 360°
 * النتيجة: شكل واقعي بكود بسيط
 */
export class PinMesh {

  /**
   * @param {Pin}    physicsPin  - كائن Pin من الفيزياء
   * @param {object} opts
   * @param {number} opts.color - لون الدبوس
   */
  constructor(physicsPin, { color = 0xf5f5f0 } = {}) {
    this.physicsPin = physicsPin;

    // ─── الشكل ────────────────────────────────────────────────
    const geometry = this._createPinGeometry(physicsPin.height, physicsPin.radius);

    // ─── المادة ───────────────────────────────────────────────
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.2,    // لامع كالدبوس الحقيقي
      metalness: 0.0,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow    = true;
    this.mesh.receiveShadow = true;

    // ─── الشريط الأحمر ────────────────────────────────────────
    /**
     * الدبابيس الحقيقية لها شريطان أحمران في الرقبة
     * نُضيفهما كـ mesh منفصل child للدبوس
     */
    const stripe = this._createStripe(physicsPin.height, physicsPin.radius);
    this.mesh.add(stripe);
  }

  // ─── التحديث كل إطار ─────────────────────────────────────────

  update() {
    const p = this.physicsPin;

    // الموضع
    this.mesh.position.set(p.position.x, p.position.y, p.position.z);

    // الدوران
    this.mesh.quaternion.set(
      p.orientation.x,
      p.orientation.y,
      p.orientation.z,
      p.orientation.w
    );

    // شفافية عند السقوط الكامل
    if (p.isDown) {
      this.mesh.material.opacity    = 0.5;
      this.mesh.material.transparent = true;
    }
  }

  // ─── إضافة وإزالة ────────────────────────────────────────────

  addTo(scene)      { scene.add(this.mesh);    }
  removeFrom(scene) { scene.remove(this.mesh); }

  // ─── بناء الشكل ───────────────────────────────────────────────

  /**
   * Lathe geometry — ندور مقطع جانبي حول المحور Y
   * النقاط تمثل نصف مقطع الدبوس من القاعدة للقمة
   *
   * @param {number} height - الارتفاع الكلي
   * @param {number} maxR   - أقصى نصف قطر
   */
  _createPinGeometry(height, maxR) {
    const h = height;
    const r = maxR;

    // نقاط المقطع الجانبي (x=نصف القطر, y=الارتفاع)
    // مُعايَرة لتشبه الدبوس الحقيقي
    const points = [
      new THREE.Vector2(r * 0.47,  0),           // قاعدة
      new THREE.Vector2(r * 0.50,  h * 0.04),    // انتفاخ القاعدة
      new THREE.Vector2(r * 0.48,  h * 0.08),
      new THREE.Vector2(r * 0.30,  h * 0.18),    // رقبة سفلية
      new THREE.Vector2(r * 0.22,  h * 0.25),
      new THREE.Vector2(r * 0.85,  h * 0.45),    // بطن الدبوس (أعرض نقطة)
      new THREE.Vector2(r * 1.00,  h * 0.52),
      new THREE.Vector2(r * 0.85,  h * 0.60),
      new THREE.Vector2(r * 0.40,  h * 0.72),    // رقبة علوية
      new THREE.Vector2(r * 0.28,  h * 0.78),
      new THREE.Vector2(r * 0.35,  h * 0.88),    // رأس الدبوس
      new THREE.Vector2(r * 0.30,  h * 0.96),
      new THREE.Vector2(r * 0.08,  h * 1.00),    // قمة
    ];

    return new THREE.LatheGeometry(points, 24);   // 24 قطاع دوراني
  }

  /**
   * شريط أحمر حول رقبة الدبوس
   */
  _createStripe(height, maxR) {
    const stripeY = height * 0.76;   // موضع الرقبة
    const stripeR = maxR * 0.30;
    const geo     = new THREE.TorusGeometry(stripeR, height * 0.012, 8, 24);
    const mat     = new THREE.MeshStandardMaterial({ color: 0xcc2200, roughness: 0.4 });
    const stripe  = new THREE.Mesh(geo, mat);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = stripeY;
    return stripe;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
