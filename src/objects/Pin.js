/**
 * Pin Class - Represents a bowling pin
 */
import * as THREE from 'three';
import { Vector3 } from '../physics/Vector3.js';
import { PINS, COLORS } from '../utils/constants.js';

export class Pin {
    constructor(scene, index, position) {
        this.scene = scene;
        this.index = index;
        this.type = 'pin';
        this.isStatic = false;

        // Physics properties
        this.mass = PINS.MASS;
        this.radius = PINS.RADIUS;
        this.height = PINS.HEIGHT;
        this.position = new Vector3(position.x, position.y, position.z);
        this.initialPosition = new Vector3(position.x, position.y, position.z);
        this.velocity = new Vector3();
        this.angularVelocity = new Vector3();
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };

        // State
        this.knocked = false;
        this.active = true;

        // Create 3D mesh
        this.mesh = this.createMesh();
        this.scene.add(this.mesh);

        // Initial position
        this.updateMeshPosition();
    }

    /**
     * Create Three.js mesh for the pin
     */
    createMesh() {
        const geometry = new THREE.CylinderGeometry(
            this.radius,
            this.radius * 0.9,
            this.height,
            16
        );

        const material = new THREE.MeshStandardMaterial({
            color: COLORS.PIN,
            roughness: 0.3,
            metalness: 0.2
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        return mesh;
    }

    /**
     * Update mesh position and rotation
     */
    updateMeshPosition() {
        this.mesh.position.set(
            this.position.x,
            this.position.y + this.height / 2,
            this.position.z
        );
        this.mesh.quaternion.set(
            this.quaternion.x,
            this.quaternion.y,
            this.quaternion.z,
            this.quaternion.w
        );
    }

    /**
     * Reset pin to initial state
     */
    reset() {
        this.position.copy(this.initialPosition);
        this.velocity.set(0, 0, 0);
        this.angularVelocity.set(0, 0, 0);
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
        this.knocked = false;
        this.updateMeshPosition();
    }

    /**
     * Check if pin is moving
     */
    isMoving() {
        return this.velocity.length() > 0.05 || this.angularVelocity.length() > 0.1;
    }

    /**
     * Get distance from initial position
     */
    getDistance() {
        return this.position.distanceTo(this.initialPosition);
    }

    /**
     * Check if pin has fallen (knocked down)
     */
    hasFallen() {
        return this.getDistance() > this.radius * 2;
    }

    /**
     * Update visual representation
     */
    update() {
        this.updateMeshPosition();
        
        // Update knocked state
        if (this.hasFallen()) {
            this.knocked = true;
        }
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