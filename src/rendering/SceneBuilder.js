/**
 * Scene Builder - Constructs all scene objects
 */
import * as THREE from 'three';
import { Lane } from '../objects/Lane.js';
import { Ball } from '../objects/Ball.js';
import { Pin } from '../objects/Pin.js';
import { PINS } from '../utils/constants.js';

export class SceneBuilder {
    constructor(scene, physicsEngine) {
        this.scene = scene;
        this.physicsEngine = physicsEngine;

        this.lane = null;
        this.ball = null;
        this.pins = [];
        this.environment = null;
    }

    /**
     * Build complete scene
     */
    build() {
        this.buildLane();
        this.buildBall();
        this.buildPins();
        this.buildEnvironment();

        return {
            lane: this.lane,
            ball: this.ball,
            pins: this.pins
        };
    }

    /**
     * Build lane
     */
    buildLane() {
        this.lane = new Lane(this.scene);
        this.lane.init();
    }

    /**
     * Build ball
     */
    buildBall() {
        this.ball = new Ball(this.scene);
        this.physicsEngine.addRigidBody(this.ball);
    }

    /**
     * Build pins
     */
    buildPins() {
        // Standard 10-pin setup
        const pinPositions = [
            // Head pin (1)
            { x: 0, y: 0.19, z: 25 },
            // Second row (2, 3)
            { x: -0.3, y: 0.19, z: 26 },
            { x: 0.3, y: 0.19, z: 26 },
            // Third row (4, 5, 6)
            { x: -0.6, y: 0.19, z: 27 },
            { x: 0, y: 0.19, z: 27 },
            { x: 0.6, y: 0.19, z: 27 },
            // Fourth row (7, 8, 9, 10)
            { x: -0.9, y: 0.19, z: 28 },
            { x: -0.3, y: 0.19, z: 28 },
            { x: 0.3, y: 0.19, z: 28 },
            { x: 0.9, y: 0.19, z: 28 }
        ];

        pinPositions.forEach((pos, index) => {
            const pin = new Pin(this.scene, index, pos);
            this.pins.push(pin);
            this.physicsEngine.addRigidBody(pin);
        });
    }

    /**
     * Build environment
     */
    buildEnvironment() {
        // Floor
        const floorGeometry = new THREE.PlaneGeometry(50, 100);
        const floorMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a2e,
            roughness: 0.8
        });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1;
        this.scene.add(floor);

        // Back wall
        const wallGeometry = new THREE.BoxGeometry(50, 20, 1);
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0x2d2d44,
            roughness: 0.9
        });
        const backWall = new THREE.Mesh(wallGeometry, wallMaterial);
        backWall.position.z = 40;
        this.scene.add(backWall);

        this.environment = { floor, backWall };
    }

    /**
     * Dispose all scene objects
     */
    dispose() {
        if (this.lane) this.lane.dispose();
        if (this.ball) this.ball.dispose();
        this.pins.forEach(pin => pin.dispose());
        if (this.environment) {
            this.environment.floor.geometry.dispose();
            this.environment.floor.material.dispose();
            this.environment.backWall.geometry.dispose();
            this.environment.backWall.material.dispose();
        }
    }
}