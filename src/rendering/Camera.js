/**
 * Camera Class - Handles camera setup and positioning
 */
import * as THREE from 'three';
import { CAMERA } from '../utils/constants.js';

export class Camera {
    constructor(width, height) {
        this.width = width;
        this.height = height;

        this.camera = new THREE.PerspectiveCamera(
            CAMERA.FOV,
            width / height,
            CAMERA.NEAR,
            CAMERA.FAR
        );

        this.camera.position.set(
            CAMERA.POSITION.x,
            CAMERA.POSITION.y,
            CAMERA.POSITION.z
        );

        this.camera.lookAt(0, 0, 50);
    }

    /**
     * Update camera aspect ratio on window resize
     */
    onWindowResize(width, height) {
        this.width = width;
        this.height = height;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    /**
     * Get Three.js camera
     */
    getCamera() {
        return this.camera;
    }

    /**
     * Set camera position
     */
    setPosition(x, y, z) {
        this.camera.position.set(x, y, z);
    }

    /**
     * Look at target
     */
    lookAt(x, y, z) {
        this.camera.lookAt(x, y, z);
    }
}