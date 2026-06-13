import * as THREE from 'three';

/**
 * BallMesh — الشكل المرئي لكرة البولينغ
 *
 * يربط بين:
 * - كائن Ball (الفيزياء) → موضعه ودورانه
 * - THREE.Mesh (الرندرة) → ما يُرسم على الشاشة
 *
 * كل إطار: نسخ position و orientation من الفيزياء للـ Mesh
 */
export class BallMesh {

  /**
   * @param {Ball}   physicsBall - كائن Ball من الفيزياء
   * @param {object} opts
   * @param {number} opts.color  - لون الكرة (hex)
   */
  constructor(physicsBall, { color = 0x1a1aff } = {}) {
    this.physicsBall = physicsBall;

    // ─── الشكل ────────────────────────────────────────────────
    const radius   = physicsBall.radius;
    const geometry = new THREE.SphereGeometry(
      radius,
      32,     // شرائح أفقية — كلما زاد الكرة أنعم
      32      // شرائح رأسية
    );

    // ─── المادة ───────────────────────────────────────────────
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,    // شبه لامع كالكرة الحقيقية
      metalness: 0.1,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow    = true;
    this.mesh.receiveShadow = false;

    // ─── علامة محور الدوران ───────────────────────────────────
    /**
     * خط أحمر على الكرة يُظهر محور angularVelocity
     * مفيد لمراقبة spin و hook أثناء الدراسة
     */
    this._spinIndicator = this._createSpinIndicator(radius);
    this.mesh.add(this._spinIndicator);
  }

  // ─── التحديث كل إطار ─────────────────────────────────────────

  /**
   * انسخ الحالة الفيزيائية إلى الـ Mesh
   * يُستدعى من SimulationController كل إطار بعد World.update()
   */
  update() {
    const b = this.physicsBall;

    // الموضع
    this.mesh.position.set(b.position.x, b.position.y, b.position.z);

    // الدوران — نحوّل Quaternion الفيزياء إلى THREE.Quaternion
    this.mesh.quaternion.set(
      b.orientation.x,
      b.orientation.y,
      b.orientation.z,
      b.orientation.w
    );
  }

  // ─── إضافة وإزالة من المشهد ──────────────────────────────────

  addTo(scene)      { scene.add(this.mesh);    }
  removeFrom(scene) { scene.remove(this.mesh); }

  // ─── علامة الدوران ───────────────────────────────────────────

  _createSpinIndicator(radius) {
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, radius * 1.4, 0)
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0xff4444 });
    return new THREE.Line(geometry, material);
  }

  /** أظهر أو أخفِ علامة الدوران */
  showSpinIndicator(visible) {
    this._spinIndicator.visible = visible;
  }

  setColor(hex) {
    this.mesh.material.color.setHex(hex);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
