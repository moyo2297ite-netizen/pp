/**
 * Vector3 Class - 3D Vector Mathematics
 * Handles position, velocity, and direction calculations
 */

export class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    /**
     * Set vector values
     */
    set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
    }

    /**
     * Copy values from another vector
     */
    copy(v) {
        this.x = v.x;
        this.y = v.y;
        this.z = v.z;
        return this;
    }

    /**
     * Clone this vector
     */
    clone() {
        return new Vector3(this.x, this.y, this.z);
    }

    /**
     * Add another vector
     */
    add(v) {
        this.x += v.x;
        this.y += v.y;
        this.z += v.z;
        return this;
    }

    /**
     * Add scaled vector
     */
    addScaledVector(v, scale) {
        this.x += v.x * scale;
        this.y += v.y * scale;
        this.z += v.z * scale;
        return this;
    }

    /**
     * Subtract another vector
     */
    sub(v) {
        this.x -= v.x;
        this.y -= v.y;
        this.z -= v.z;
        return this;
    }

    /**
     * Multiply by scalar
     */
    multiplyScalar(scalar) {
        this.x *= scalar;
        this.y *= scalar;
        this.z *= scalar;
        return this;
    }

    /**
     * Divide by scalar
     */
    divideScalar(scalar) {
        if (scalar !== 0) {
            this.multiplyScalar(1 / scalar);
        }
        return this;
    }

    /**
     * Get length (magnitude)
     */
    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }

    /**
     * Get squared length (faster, no sqrt)
     */
    lengthSq() {
        return this.x * this.x + this.y * this.y + this.z * this.z;
    }

    /**
     * Normalize vector (make length = 1)
     */
    normalize() {
        const len = this.length();
        if (len > 0) {
            this.divideScalar(len);
        }
        return this;
    }

    /**
     * Dot product with another vector
     */
    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    /**
     * Cross product with another vector
     */
    cross(v) {
        const x = this.y * v.z - this.z * v.y;
        const y = this.z * v.x - this.x * v.z;
        const z = this.x * v.y - this.y * v.x;
        
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
    }

    /**
     * Distance to another vector
     */
    distanceTo(v) {
        const dx = v.x - this.x;
        const dy = v.y - this.y;
        const dz = v.z - this.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    /**
     * Squared distance to another vector
     */
    distanceToSquared(v) {
        const dx = v.x - this.x;
        const dy = v.y - this.y;
        const dz = v.z - this.z;
        return dx * dx + dy * dy + dz * dz;
    }

    /**
     * Create from Three.js Vector3
     */
    static fromThree(threeVec) {
        return new Vector3(threeVec.x, threeVec.y, threeVec.z);
    }

    /**
     * Convert to Three.js Vector3
     */
    toThree() {
        return new THREE.Vector3(this.x, this.y, this.z);
    }
}