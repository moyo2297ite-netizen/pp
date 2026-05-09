/**
 * Ball Class - Represents the bowling ball
 */
import * as THREE from 'three';
import { Vector3 } from '../physics/Vector3.js';
import { BALL, COLORS } from '../utils/constants.js';

export class Ball {
    constructor(scene) {
        this.scene = scene;
        this.type = 'ball';
        this.isStatic = false;

        // Physics properties
        this.mass = BALL.MASS;
        this.radius = BALL.RADIUS;
        this.position = new Vector3(BALL.INITIAL_POS.x, BALL.INITIAL_POS.y, BALL.INITIAL_POS.z);
        this.velocity = new Vector3();
        this.angularVelocity = new Vector3();
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
        this.momentOfInertia = (2 / 5) * this.mass * (this.radius ** 2);

        // State
        this.knocked = false;
        this.inGutter = false;

        // Create 3D mesh
        this.mesh = this.createMesh();
        this.scene.add(this.mesh);

        // Initial position
        this.updateMeshPosition();
    }

    /**
     * Create Three.js mesh for the ball
     */
    createMesh() {
        const geometry = new THREE.SphereGeometry(this.radius, 32, 32);
        const material = new THREE.MeshStandardMaterial({
            color: COLORS.BALL,
            roughness: 0.4,
            metalness: 0.6,
            emissive: 0x1a1a2e
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        return mesh;
    }

    /**
     * Update mesh position and rotation based on physics
     */
    updateMeshPosition() {
        this.mesh.position.set(this.position.x, this.position.y, this.position.z);
        this.mesh.quaternion.set(
            this.quaternion.x,
            this.quaternion.y,
            this.quaternion.z,
            this.quaternion.w
        );
    }

    /**
     * Apply initial throw velocity and spin
     */
    throw(velocity, angularVelocity) {
        this.velocity.copy(velocity);
        this.angularVelocity.copy(angularVelocity);
    }

    /**
     * Reset ball to initial state
     */
    reset() {
        this.position.set(BALL.INITIAL_POS.x, BALL.INITIAL_POS.y, BALL.INITIAL_POS.z);
        this.velocity.set(0, 0, 0);
        this.angularVelocity.set(0, 0, 0);
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
        this.knocked = false;
        this.inGutter = false;
        this.updateMeshPosition();
    }

    /**
     * Get ball speed
     */
    getSpeed() {
        return this.velocity.length();
    }

    /**
     * Get ball spin speed
     */
    getSpinSpeed() {
        return this.angularVelocity.length();
    }

    /**
     * Check if ball is moving
     */
    isMoving() {
        return this.getSpeed() > 0.05;
    }

    /**
     * Update visual representation
     */
    update() {
        this.updateMeshPosition();
    }

    /**
     * Clean up resources
     */
    dispose() {
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
        this.scene.remove(this.mesh);
    }
}