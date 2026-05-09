/**
 * Quaternion Class - Rotation Mathematics
 * Handles rotations without gimbal lock
 */

export class Quaternion {
    constructor(x = 0, y = 0, z = 0, w = 1) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
    }

    /**
     * Set quaternion values
     */
    set(x, y, z, w) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
        return this;
    }

    /**
     * Copy from another quaternion
     */
    copy(q) {
        this.x = q.x;
        this.y = q.y;
        this.z = q.z;
        this.w = q.w;
        return this;
    }

    /**
     * Clone this quaternion
     */
    clone() {
        return new Quaternion(this.x, this.y, this.z, this.w);
    }

    /**
     * Set from axis and angle
     * axis: Vector3, angle: radians
     */
    setFromAxisAngle(axis, angle) {
        const halfAngle = angle / 2;
        const s = Math.sin(halfAngle);
        
        this.x = axis.x * s;
        this.y = axis.y * s;
        this.z = axis.z * s;
        this.w = Math.cos(halfAngle);
        
        return this;
    }

    /**
     * Multiply two quaternions (q1 * q2)
     */
    multiplyQuaternions(q1, q2) {
        const ax = q1.x, ay = q1.y, az = q1.z, aw = q1.w;
        const bx = q2.x, by = q2.y, bz = q2.z, bw = q2.w;
        
        this.x = ax * bw + aw * bx + ay * bz - az * by;
        this.y = ay * bw + aw * by + az * bx - ax * bz;
        this.z = az * bw + aw * bz + ax * by - ay * bx;
        this.w = aw * bw - ax * bx - ay * by - az * bz;
        
        return this;
    }

    /**
     * Normalize quaternion
     */
    normalize() {
        const len = Math.sqrt(
            this.x * this.x + 
            this.y * this.y + 
            this.z * this.z + 
            this.w * this.w
        );
        
        if (len > 0) {
            this.x /= len;
            this.y /= len;
            this.z /= len;
            this.w /= len;
        }
        
        return this;
    }

    /**
     * Get conjugate (inverse for unit quaternion)
     */
    conjugate() {
        this.x *= -1;
        this.y *= -1;
        this.z *= -1;
        return this;
    }

    /**
     * Apply rotation to vector
     */
    rotateVector(v) {
        const x = v.x, y = v.y, z = v.z;
        const qx = this.x, qy = this.y, qz = this.z, qw = this.w;
        
        // Calculate qvq*
        const ix = qw * x + qy * z - qz * y;
        const iy = qw * y + qz * x - qx * z;
        const iz = qw * z + qx * y - qy * x;
        const iw = -qx * x - qy * y - qz * z;
        
        v.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
        v.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
        v.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
        
        return v;
    }

    /**
     * Create from Three.js Quaternion
     */
    static fromThree(threeQuat) {
        return new Quaternion(
            threeQuat.x,
            threeQuat.y,
            threeQuat.z,
            threeQuat.w
        );
    }

    /**
     * Convert to Three.js Quaternion
     */
    toThree() {
        return new THREE.Quaternion(this.x, this.y, this.z, this.w);
    }
}