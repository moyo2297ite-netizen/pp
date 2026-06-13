import * as THREE from 'three';

/**
 * LaneMesh — الشكل المرئي للمسار
 *
 * يتكون من:
 * 1. أرضية المسار (خشب بألوان متناوبة)
 * 2. الجدارين الجانبيين
 * 3. خطوط التوجيه (arrows) على المسار
 * 4. منطقة الفاول (خط بداية الرمي)
 */
export class LaneMesh {

  /**
   * @param {Lane} physicsLane - كائن Lane من الفيزياء
   */
  constructor(physicsLane) {
    this.physicsLane = physicsLane;

    // Group يحتوي كل أجزاء المسار
    this.group = new THREE.Group();

    this._buildFloor();
    this._buildWalls();
    this._buildFoulLine();
    this._buildArrows();
  }

  // ─── الأرضية ──────────────────────────────────────────────────

  /**
   * ألواح خشبية متناوبة اللون تمتد طول المسار
   * عدد الألواح: 39 لوحاً (معيار USBC)
   */
  _buildFloor() {
    const { length, width } = this.physicsLane;
    const boardCount = 39;
    const boardW     = width / boardCount;

    // لونان للخشب يتناوبان
    const colorA = new THREE.Color(0xd4a96a);   // فاتح
    const colorB = new THREE.Color(0xc49050);   // داكن قليلاً

    for (let i = 0; i < boardCount; i++) {
      const geo = new THREE.PlaneGeometry(boardW - 0.001, length);
      const mat = new THREE.MeshStandardMaterial({
        color:     i % 2 === 0 ? colorA : colorB,
        roughness: 0.4,
        metalness: 0.05,
      });
      const board = new THREE.Mesh(geo, mat);
      board.rotation.x  = -Math.PI / 2;
      board.position.x  = -width / 2 + boardW * (i + 0.5);
      board.position.y  = 0;
      board.position.z  = length / 2;
      board.receiveShadow = true;
      this.group.add(board);
    }
  }

  // ─── الجدران الجانبية ─────────────────────────────────────────

  _buildWalls() {
    const { length, width } = this.physicsLane;
    const wallH   = 0.05;
    const wallD   = 0.08;
    const wallMat = new THREE.MeshStandardMaterial({
      color:     0x8b7355,
      roughness: 0.6,
    });

    [-1, 1].forEach(side => {
      const geo  = new THREE.BoxGeometry(wallD, wallH, length);
      const wall = new THREE.Mesh(geo, wallMat);
      wall.position.set(side * (width / 2 + wallD / 2), wallH / 2, length / 2);
      wall.receiveShadow = true;
      wall.castShadow    = true;
      this.group.add(wall);
    });
  }

  // ─── خط الفاول ────────────────────────────────────────────────

  _buildFoulLine() {
    const { width } = this.physicsLane;
    const geo = new THREE.PlaneGeometry(width, 0.03);
    const mat = new THREE.MeshStandardMaterial({
      color:     0x111111,
      roughness: 0.8,
    });
    const line = new THREE.Mesh(geo, mat);
    line.rotation.x  = -Math.PI / 2;
    line.position.set(0, 0.001, 0);   // أعلى الأرضية بقليل لتجنب Z-fighting
    this.group.add(line);
  }

  /**
   * سهام التوجيه — 7 مثلثات على المسار
   * تُستخدم كمرجع بصري لاتجاه الرمية
   * موضعها: 6-8 أقدام من خط الفاول (≈ 2م)
   */
  _buildArrows() {
    const { width } = this.physicsLane;
    const arrowZ    = 2.0;
    const arrowMat  = new THREE.MeshStandardMaterial({
      color:     0xcc4400,
      roughness: 0.5,
    });

    // 7 سهام موزّعة على العرض
    const positions = [-3, -2, -1, 0, 1, 2, 3].map(
      i => i * (width / 8)
    );

    for (const x of positions) {
      // مثلث صغير
      const shape = new THREE.Shape();
      shape.moveTo(0,     0.06);
      shape.lineTo(-0.03, 0);
      shape.lineTo( 0.03, 0);
      shape.closePath();

      const geo    = new THREE.ShapeGeometry(shape);
      const arrow  = new THREE.Mesh(geo, arrowMat);
      arrow.rotation.x  = -Math.PI / 2;
      arrow.position.set(x, 0.002, arrowZ);
      this.group.add(arrow);
    }
  }

  // ─── إضافة وإزالة ────────────────────────────────────────────

  addTo(scene)      { scene.add(this.group);    }
  removeFrom(scene) { scene.remove(this.group); }

  dispose() {
    this.group.traverse(child => {
      if (child.isMesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
  }
}
