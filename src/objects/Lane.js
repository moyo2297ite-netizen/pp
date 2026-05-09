/**
 * Lane Class - Represents the bowling lane
 */
import * as THREE from 'three';
import { LANE, COLORS } from '../utils/constants.js';

export class Lane {
    constructor(scene) {
        this.scene = scene;
        this.width = LANE.WIDTH;
        this.length = LANE.LENGTH;

        // Create lane meshes
        this.laneMesh = this.createLane();
        this.gutterMeshes = [];
        this.edgeMeshes = [];
        this.markingMeshes = [];

        this.scene.add(this.laneMesh);
    }

    /**
     * Create main lane mesh
     */
    createLane() {
        const geometry = new THREE.BoxGeometry(this.width, 0.05, this.length);
        
        // Create lane texture (wood grain)
        const canvas = this.createLaneTexture();
        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;

        const material = new THREE.MeshStandardMaterial({
            map: texture,
            roughness: 0.3,
            metalness: 0.1
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = -0.5;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        return mesh;
    }

    /**
     * Create lane texture with wood grain
     */
    createLaneTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');

        // Base color
        ctx.fillStyle = '#d4a574';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Wood grain effect
        for (let i = 0; i < 100; i++) {
            const y = Math.random() * canvas.height;
            const height = Math.random() * 2 + 1;
            const opacity = Math.random() * 0.3;
            ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
            ctx.fillRect(0, y, canvas.width, height);
        }

        // Lane markings
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
            const y = (i * 100) + 50;
            ctx.beginPath();
            ctx.moveTo(50, y);
            ctx.lineTo(206, y);
            ctx.stroke();
        }

        return canvas;
    }

    /**
     * Create gutters
     */
    createGutters() {
        const gutterGeometry = new THREE.BoxGeometry(0.2, 0.2, this.length);
        const gutterMaterial = new THREE.MeshStandardMaterial({
            color: COLORS.GUTTER,
            roughness: 0.7
        });

        // Left gutter
        const leftGutter = new THREE.Mesh(gutterGeometry, gutterMaterial);
        leftGutter.position.set(-this.width / 2 - 0.1, -0.35, 0);
        leftGutter.castShadow = true;
        this.gutterMeshes.push(leftGutter);
        this.scene.add(leftGutter);

        // Right gutter
        const rightGutter = new THREE.Mesh(gutterGeometry, gutterMaterial);
        rightGutter.position.set(this.width / 2 + 0.1, -0.35, 0);
        rightGutter.castShadow = true;
        this.gutterMeshes.push(rightGutter);
        this.scene.add(rightGutter);
    }

    /**
     * Create lane edges
     */
    createEdges() {
        const edgeMaterial = new THREE.MeshStandardMaterial({
            color: COLORS.EDGE,
            roughness: 0.5,
            metalness: 0.2
        });

        // Left edge
        const leftEdge = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.1, this.length),
            edgeMaterial
        );
        leftEdge.position.set(-this.width / 2 - 0.05, -0.45, 0);
        leftEdge.castShadow = true;
        this.edgeMeshes.push(leftEdge);
        this.scene.add(leftEdge);

        // Right edge
        const rightEdge = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.1, this.length),
            edgeMaterial
        );
        rightEdge.position.set(this.width / 2 + 0.05, -0.45, 0);
        rightEdge.castShadow = true;
        this.edgeMeshes.push(rightEdge);
        this.scene.add(rightEdge);
    }

    /**
     * Create lane markings (foul line, distance markers)
     */
    createMarkings() {
        const markingMaterial = new THREE.MeshStandardMaterial({
            color: 0xffff00,
            roughness: 0.5,
            emissive: 0x666600
        });

        // Foul line
        const foulGeometry = new THREE.BoxGeometry(this.width, 0.01, 0.1);
        const foulLine = new THREE.Mesh(foulGeometry, markingMaterial);
        foulLine.position.z = -15;
        this.markingMeshes.push(foulLine);
        this.scene.add(foulLine);

        // Distance markers
        for (let i = 0; i <= this.length; i += 10) {
            const markerGeometry = new THREE.BoxGeometry(0.05, 0.02, 0.05);
            const marker = new THREE.Mesh(markerGeometry, markingMaterial);
            marker.position.set(this.width / 2 - 0.1, -0.48, i - this.length / 2);
            this.markingMeshes.push(marker);
            this.scene.add(marker);
        }
    }

    /**
     * Initialize all lane elements
     */
    init() {
        this.createGutters();
        this.createEdges();
        this.createMarkings();
    }

    /**
     * Get lane boundaries
     */
    getBoundaries() {
        return {
            minX: -this.width / 2,
            maxX: this.width / 2,
            minZ: -this.length / 2,
            maxZ: this.length / 2
        };
    }

    /**
     * Clean up resources
     */
    dispose() {
        this.laneMesh.geometry.dispose();
        this.laneMesh.material.map.dispose();
        this.laneMesh.material.dispose();
        this.scene.remove(this.laneMesh);

        this.gutterMeshes.forEach(mesh => {
            mesh.geometry.dispose();
            mesh.material.dispose();
            this.scene.remove(mesh);
        });

        this.edgeMeshes.forEach(mesh => {
            mesh.geometry.dispose();
            mesh.material.dispose();
            this.scene.remove(mesh);
        });

        this.markingMeshes.forEach(mesh => {
            mesh.geometry.dispose();
            mesh.material.dispose();
            this.scene.remove(mesh);
        });
    }
}