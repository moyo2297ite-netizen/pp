import * as THREE from 'three';
import { Ball }  from '../physics/bodies/Ball.js';
import { Pin }   from '../physics/bodies/Pin.js';

/**
 * DebugRenderer — تصور الفيزياء من الداخل
 *
 * يرسم فوق المشهد الطبيعي:
 * 1. AABB — صناديق التصادم المحيطة
 * 2. متجهات السرعة (velocity)
 * 3. متجهات الدوران (angularVelocity)
 * 4. نقاط التلامس (contact points)
 * 5. متجهات القوى (forces)
 * 6. حالة الدبابيس (STANDING / FALLING / DOWN)
 *
 * كل عنصر قابل للتشغيل والإيقاف منفرداً
 */
export class DebugRenderer {

  constructor(scene) {
    this.scene = scene;

    // ─── مفاتيح التشغيل ───────────────────────────────────────
    this.show = {
      aabb:          true,
      velocity:      true,
      angularVel:    true,
      contacts:      true,
      forces:        false,
      pinState:      true,
    };

    // ─── مجموعة تحتوي كل عناصر الـ Debug ─────────────────────
    this._group = new THREE.Group();
    this._group.name = 'DebugRenderer';
    this.scene.add(this._group);

    // ─── مواد ثابتة (نُعيد استخدامها) ────────────────────────
    this._mats = {
      aabbBall:   new THREE.LineBasicMaterial({ color: 0x00ff00 }),   // أخضر
      aabbPin:    new THREE.LineBasicMaterial({ color: 0xffff00 }),   // أصفر
      velocity:   new THREE.LineBasicMaterial({ color: 0x00aaff }),   // أزرق
      angularVel: new THREE.LineBasicMaterial({ color: 0xff6600 }),   // برتقالي
      contact:    new THREE.MeshBasicMaterial({ color: 0xff0000 }),   // أحمر
      standing:   new THREE.MeshBasicMaterial({ color: 0x00ff00 }),   // أخضر
      falling:    new THREE.MeshBasicMaterial({ color: 0xff8800 }),   // برتقالي
      down:       new THREE.MeshBasicMaterial({ color: 0xff0000 }),   // أحمر
    };

    // Geometries صغيرة قابلة للإعادة
    this._dotGeo     = new THREE.SphereGeometry(0.025, 6, 6);
    this._stateGeo   = new THREE.SphereGeometry(0.015, 6, 6);
  }

  // ─── التحديث كل إطار ─────────────────────────────────────────

  /**
   * امسح كل عناصر الإطار السابق وأعد رسمها
   * @param {RigidBody[]} bodies   - كل الأجسام
   * @param {ContactManifold[]} contacts - نقاط التلامس من NarrowPhase
   */
  update(bodies, contacts = []) {
    // امسح كل شيء من الإطار السابق
    this._clearGroup();

    for (const body of bodies) {
      if (this.show.aabb)       this._drawAABB(body);
      if (this.show.velocity)   this._drawVector(body.position, body.velocity,      0.3, this._mats.velocity);
      if (this.show.angularVel) this._drawVector(body.position, body.angularVelocity, 0.2, this._mats.angularVel);
      if (this.show.pinState && body instanceof Pin) this._drawPinState(body);
    }

    if (this.show.contacts) {
      for (const c of contacts) this._drawContact(c);
    }
  }

  // ─── AABB ─────────────────────────────────────────────────────

  _drawAABB(body) {
    const p   = body.position;
    let hx, hy, hz;

    if (body instanceof Ball) {
      hx = hy = hz = body.radius * 1.05;
    } else if (body instanceof Pin) {
      hx = hz = body.radius  * 1.2;
      hy      = body.height  * 0.65;
    } else {
      hx = hy = hz = 0.15;
    }

    const geo = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2);
    const box = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      body instanceof Ball ? this._mats.aabbBall : this._mats.aabbPin
    );
    box.position.set(p.x, p.y + (body instanceof Pin ? hy : 0), p.z);
    this._group.add(box);
  }

  // ─── متجه (سرعة / دوران / قوة) ──────────────────────────────

  /**
   * @param {Vec3}  origin  - نقطة البداية
   * @param {Vec3}  vector  - المتجه
   * @param {number} scale  - مقياس العرض
   * @param {THREE.Material} mat
   */
  _drawVector(origin, vector, scale, mat) {
    const len = Math.sqrt(vector.x**2 + vector.y**2 + vector.z**2);
    if (len < 0.01) return;

    const end = {
      x: origin.x + vector.x * scale,
      y: origin.y + vector.y * scale,
      z: origin.z + vector.z * scale,
    };

    const points = [
      new THREE.Vector3(origin.x, origin.y, origin.z),
      new THREE.Vector3(end.x,    end.y,    end.z),
    ];
    const geo    = new THREE.BufferGeometry().setFromPoints(points);
    const line   = new THREE.Line(geo, mat);
    this._group.add(line);

    // رأس السهم
    const arrowLen = Math.min(len * scale, 0.15);
    const dir      = new THREE.Vector3(
      vector.x / len, vector.y / len, vector.z / len
    );
    const arrow = new THREE.ArrowHelper(
      dir,
      new THREE.Vector3(end.x, end.y, end.z),
      arrowLen,
      mat.color.getHex(),
      arrowLen * 0.5,
      arrowLen * 0.3
    );
    this._group.add(arrow);
  }

  // ─── نقطة التلامس ────────────────────────────────────────────

  _drawContact(contact) {
    const cp  = contact.contactPoint;
    const dot = new THREE.Mesh(this._dotGeo, this._mats.contact);
    dot.position.set(cp.x, cp.y, cp.z);
    this._group.add(dot);

    // المتجه العمودي للتصادم
    this._drawVector(cp, contact.normal, 0.15, this._mats.contact);
  }

  // ─── حالة الدبوس ─────────────────────────────────────────────

  _drawPinState(pin) {
    const mat = pin.isDown     ? this._mats.down
              : pin.isFalling  ? this._mats.falling
              :                  this._mats.standing;

    const indicator = new THREE.Mesh(this._stateGeo, mat);
    indicator.position.set(
      pin.position.x,
      pin.position.y + pin.height + 0.05,
      pin.position.z
    );
    this._group.add(indicator);
  }

  // ─── التشغيل والإيقاف ────────────────────────────────────────

  toggle(key)         { this.show[key] = !this.show[key]; }
  setVisible(visible) { this._group.visible = visible;    }

  // ─── مسح الإطار السابق ───────────────────────────────────────

  _clearGroup() {
    while (this._group.children.length > 0) {
      const child = this._group.children[0];
      if (child.geometry) child.geometry.dispose();
      this._group.remove(child);
    }
  }

  dispose() {
    this._clearGroup();
    this.scene.remove(this._group);
    Object.values(this._mats).forEach(m => m.dispose());
    this._dotGeo.dispose();
    this._stateGeo.dispose();
  }
}
