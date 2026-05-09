/**
 * Physics Engine - Core Physics Calculations
 * Handles velocity, acceleration, friction, and collisions
 */

// import { Vector3 } from './Vector3.js';
// import { CollisionDetector } from './CollisionDetector.js';
// import { PHYSICS, LANE, BALL, PINS } from '../utils/constants.js';

// export class PhysicsEngine {
//     constructor() {
//         this.gravity = new Vector3(0, -PHYSICS.GRAVITY, 0);
//         this.friction = PHYSICS.FRICTION;
//         this.spinFriction = PHYSICS.SPIN_FRICTION;
//         this.restitution = PHYSICS.RESTITUTION;
        
//         this.rigidBodies = [];
//         this.collisions = [];
//     }

//     /**
//      * Add rigid body to physics world
//      */
//     addRigidBody(body) {
//         this.rigidBodies.push(body);
//     }

//     /**
//      * Remove rigid body from physics world
//      */
//     removeRigidBody(body) {
//         const index = this.rigidBodies.indexOf(body);
//         if (index > -1) {
//             this.rigidBodies.splice(index, 1);
//         }
//     }

//     /**
//      * Update physics for all bodies
//      */
//     update(deltaTime) {
//         // Apply forces
//         this.rigidBodies.forEach(body => {
//             this.updateBody(body, deltaTime);
//         });

//         // Detect collisions
//         this.detectCollisions();

//         // Resolve collisions
//         this.resolveCollisions();
//     }

//     /**
//      * Update single body
//      */
//     updateBody(body, deltaTime) {
//         if (body.isStatic) return;

//         // Apply friction to velocity
//         this.applyFriction(body, deltaTime);

//         // Update position based on velocity
//         body.position.addScaledVector(body.velocity, deltaTime);

//         // Update rotation based on angular velocity
//         this.updateRotation(body, deltaTime);

//         // Apply damping
//         body.velocity.multiplyScalar(PHYSICS.LINEAR_DAMPING);
//         body.angularVelocity.multiplyScalar(PHYSICS.ANGULAR_DAMPING);

//         // Check boundaries
//         this.checkBoundaries(body);
//     }

//     /**
//      * Apply friction to body
//      */
//     applyFriction(body, deltaTime) {
//         const speed = body.velocity.length();
        
//         if (speed > 0.01) {
//             const frictionForce = this.friction * body.mass;
//             const deceleration = frictionForce / body.mass;
//             const speedLoss = deceleration * deltaTime;
            
//             const newSpeed = Math.max(0, speed - speedLoss);
//             if (speed > 0) {
//                 body.velocity.multiplyScalar(newSpeed / speed);
//             }
//         }
//     }

//     /**
//      * Update body rotation
//      */
//     updateRotation(body, deltaTime) {
//         const angularSpeed = body.angularVelocity.length();
        
//         if (angularSpeed > 0.01) {
//             const axis = body.angularVelocity.clone().normalize();
//             const angle = angularSpeed * deltaTime;
            
//             // Create rotation quaternion
//             const rotationQuat = {
//                 x: axis.x * Math.sin(angle / 2),
//                 y: axis.y * Math.sin(angle / 2),
//                 z: axis.z * Math.sin(angle / 2),
//                 w: Math.cos(angle / 2)
//             };
            
//             // Apply rotation to quaternion
//             this.multiplyQuaternions(body.quaternion, rotationQuat, body.quaternion);
//         }
//     }

//     /**
//      * Multiply two quaternions
//      */
//     multiplyQuaternions(q1, q2, result) {
//         const ax = q1.x, ay = q1.y, az = q1.z, aw = q1.w;
//         const bx = q2.x, by = q2.y, bz = q2.z, bw = q2.w;
        
//         result.x = ax * bw + aw * bx + ay * bz - az * by;
//         result.y = ay * bw + aw * by + az * bx - ax * bz;
//         result.z = az * bw + aw * bz + ax * by - ay * bx;
//         result.w = aw * bw - ax * bx - ay * by - az * bz;
//     }

//     /**
//      * Check body boundaries
//      */
//     checkBoundaries(body) {
//         const laneHalfWidth = LANE.WIDTH / 2;
//         const gutterWidth = LANE.WIDTH / 2 + 0.1;

//         // Constrain to lane height
//         if (body.position.y < 0) {
//             body.position.y = 0;
//             body.velocity.y = 0;
//         }

//         // Check for gutters
//         if (Math.abs(body.position.x) > gutterWidth) {
//             body.inGutter = true;
//         }
//     }

//     /**
//      * Detect all collisions
//      */
//     detectCollisions() {
//         this.collisions = [];

//         // Ball to pins collision
//         for (let i = 0; i < this.rigidBodies.length; i++) {
//             for (let j = i + 1; j < this.rigidBodies.length; j++) {
//                 const body1 = this.rigidBodies[i];
//                 const body2 = this.rigidBodies[j];

//                 if (body1.type === 'ball' && body2.type === 'pin') {
//                     this.checkBallPinCollision(body1, body2);
//                 } else if (body1.type === 'pin' && body2.type === 'ball') {
//                     this.checkBallPinCollision(body2, body1);
//                 } else if (body1.type === 'pin' && body2.type === 'pin') {
//                     this.checkPinPinCollision(body1, body2);
//                 }
//             }
//         }
//     }

//     /**
//      * Check ball to pin collision
//      */
//     checkBallPinCollision(ball, pin) {
//         const collision = CollisionDetector.sphereToSphere(ball, pin);
        
//         if (collision && collision.colliding) {
//             collision.body1 = ball;
//             collision.body2 = pin;
//             this.collisions.push(collision);
//         }
//     }

//     /**
//      * Check pin to pin collision
//      */
//     checkPinPinCollision(pin1, pin2) {
//         const collision = CollisionDetector.sphereToSphere(pin1, pin2);
        
//         if (collision && collision.colliding) {
//             collision.body1 = pin1;
//             collision.body2 = pin2;
//             this.collisions.push(collision);
//         }
//     }

//     /**
//      * Resolve all collisions
//      */
//     resolveCollisions() {
//         this.collisions.forEach(collision => {
//             this.resolveCollision(collision);
//         });
//     }

//     /**
//      * Resolve single collision using impulse
//      */
//     resolveCollision(collision) {
//         const body1 = collision.body1;
//         const body2 = collision.body2;
//         const normal = collision.normal;

//         // Relative velocity
//         const relVel = new Vector3(
//             body2.velocity.x - body1.velocity.x,
//             body2.velocity.y - body1.velocity.y,
//             body2.velocity.z - body1.velocity.z
//         );

//         // Relative velocity along normal
//         const velAlongNormal = relVel.dot(normal);

//         // Don't resolve if moving apart
//         if (velAlongNormal > 0) {
//             return;
//         }

//         // Calculate impulse
//         const e = this.restitution;
//         const rSum = body1.mass + body2.mass;
//         const impulse = -(1 + e) * velAlongNormal / rSum;

//         // Apply impulse
//         const impulseVector = normal.clone().multiplyScalar(impulse);
//         body1.velocity.addScaledVector(impulseVector, -1 / body1.mass);
//         body2.velocity.addScaledVector(impulseVector, 1 / body2.mass);

//         // Separate overlapping bodies
//         const separationVector = normal.clone().multiplyScalar(collision.penetration / 2);
//         body1.position.sub(separationVector);
//         body2.position.add(separationVector);

//         // Mark pin as knocked
//         if (body2.type === 'pin') {
//             body2.knocked = true;
//         }
//     }

//     /**
//      * Get all rigid bodies
//      */
//     getBodies() {
//         return this.rigidBodies;
//     }

//     /**
//      * Clear all bodies
//      */
//     clear() {
//         this.rigidBodies = [];
//         this.collisions = [];
//     }
// }
/**
 * Physics Engine - Core Physics Calculations (improved)
 * - Implements sliding -> rolling (surface friction -> rolling resistance)
 * - Collision resolution with impulse including angular effects
 * - Tangential (friction) impulse at contact (produces spin)
 * - Positional correction to resolve penetration
 *
 * Important: bodies expected to have:
 * - position: Vector3
 * - velocity: Vector3
 * - angularVelocity: Vector3 (rad/s)
 * - quaternion: {x,y,z,w}
 * - mass, radius
 * - type: 'ball' | 'pin' | ...
 * Optional:
 * - momentOfInertia (scalar) ; if missing we compute an approximate for pins.
 */

import { Vector3 } from './Vector3.js';
import { CollisionDetector } from './CollisionDetector.js';
import { PHYSICS, LANE, BALL, PINS } from '../utils/constants.js';

export class PhysicsEngine {
    constructor() {
        this.gravity = new Vector3(0, -PHYSICS.GRAVITY, 0);
        this.friction = PHYSICS.FRICTION; // surface kinetic friction (used for sliding -> rolling)
        this.muCollision = 0.2; // friction coefficient at collision (tunable)
        this.restitution = PHYSICS.RESTITUTION;
        this.rollingResistance = 0.01; // small deceleration when pure rolling
        this.penetrationSlop = 0.01;
        this.positionCorrectionPercent = 0.8;

        this.rigidBodies = [];
        this.collisions = [];
    }

    addRigidBody(body) {
        this.rigidBodies.push(body);
    }

    removeRigidBody(body) {
        const idx = this.rigidBodies.indexOf(body);
        if (idx >= 0) this.rigidBodies.splice(idx, 1);
    }

    /**
     * Compute (scalar) inertia for object if not supplied.
     * For ball: expect body.momentOfInertia to be set (I = 2/5 m R^2)
     * For pin: approximate as I ≈ k * m * h^2 (k ~ 0.2-0.3)
     */
    getInertia(body) {
        if (body.momentOfInertia && body.momentOfInertia > 0) {
            return body.momentOfInertia;
        }
        // approximate for pin-like tall object
        if (body.height) {
            const k = 0.22;
            return k * body.mass * (body.height * body.height);
        }
        // fallback: sphere moment
        if (body.radius) {
            return (2 / 5) * body.mass * (body.radius * body.radius);
        }
        return 1.0; // safe fallback
    }

    update(deltaTime) {
        // 1. Pre-integrate: apply sliding->rolling logic and integrate velocities -> positions
        for (let body of this.rigidBodies) {
            this.updateBody(body, deltaTime);
        }

        // 2. Detect collisions (sphere-sphere)
        this.detectCollisions();

        // 3. Resolve collisions (impulse + tangential friction + positional correction)
        // Optionally iterate several passes if needed for stability
        const passes = 2;
        for (let p = 0; p < passes; p++) {
            this.resolveCollisions();
        }

        // 4. Damping / small-value clamps
        for (let body of this.rigidBodies) {
            // clamp tiny velocities
            if (body.velocity.length() < 1e-3) body.velocity.set(0, 0, 0);
            if (body.angularVelocity.length() < 1e-3) body.angularVelocity.set(0, 0, 0);
        }
    }

    updateBody(body, dt) {
        if (body.isStatic) return;

        // Sliding -> Rolling for ball (surface normal is up)
        if (body.type === 'ball') {
            this.handleBallSurfaceFriction(body, dt);
        }

        // Integrate linear motion
        body.position.addScaledVector(body.velocity, dt);

        // Integrate rotation (apply angular velocity to quaternion)
        const ang = body.angularVelocity.length();
        if (ang > 1e-6) {
            const axis = body.angularVelocity.clone().divideScalar(ang); // normalized
            const half = ang * dt * 0.5;
            const s = Math.sin(half);
            const dq = { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: Math.cos(half) };
            // q = dq * q
            this.multiplyQuaternions(dq, body.quaternion, body.quaternion);
            // normalize quaternion
            const qlen = Math.sqrt(body.quaternion.x*body.quaternion.x + body.quaternion.y*body.quaternion.y + body.quaternion.z*body.quaternion.z + body.quaternion.w*body.quaternion.w);
            if (qlen > 0) {
                body.quaternion.x /= qlen; body.quaternion.y /= qlen; body.quaternion.z /= qlen; body.quaternion.w /= qlen;
            }
        }

        // Apply simple linear/angular damping
        body.velocity.multiplyScalar(PHYSICS.LINEAR_DAMPING);
        body.angularVelocity.multiplyScalar(PHYSICS.ANGULAR_DAMPING);

        // Boundary check (gutters)
        const gutterLimit = LANE.WIDTH / 2 + 0.1;
        if (Math.abs(body.position.x) > gutterLimit) {
            body.inGutter = true;
        }
    }

    multiplyQuaternions(a, b, out) {
        const ax = a.x, ay = a.y, az = a.z, aw = a.w;
        const bx = b.x, by = b.y, bz = b.z, bw = b.w;
        out.x = ax * bw + aw * bx + ay * bz - az * by;
        out.y = ay * bw + aw * by + az * bx - ax * bz;
        out.z = az * bw + aw * bz + ax * by - ay * bx;
        out.w = aw * bw - ax * bx - ay * by - az * bz;
    }

    handleBallSurfaceFriction(ball, dt) {
        // surface normal up
        const up = new Vector3(0, 1, 0);
        // tangent component of velocity (project out vertical component)
        const v = ball.velocity.clone();
        const vNormalComp = up.clone().multiplyScalar(v.dot(up));
        const vTangent = v.clone().sub(vNormalComp);
        const vtSpeed = vTangent.length();

        // angular rolling speed approx at contact for forward rolling:
        // we estimate rolling angular component around X (forward roll) as angularVelocity.x
        // (This is a practical simplification: we map forward rolling to ω_x)
        const omega_forward = ball.angularVelocity.x || 0;
        const rollingSpeedEquivalent = Math.abs(omega_forward) * (ball.radius || BALL.RADIUS);

        // If sliding (vtSpeed > ω*R) apply kinetic friction which reduces vt and increases ω_forward
        if (vtSpeed > rollingSpeedEquivalent + 1e-3) {
            const mu_k = this.friction;
            const N = ball.mass * PHYSICS.GRAVITY;
            const Ff_mag = mu_k * N; // magnitude of kinetic friction
            // direction opposite to tangential motion
            const tdir = vtSpeed > 0 ? vTangent.clone().divideScalar(vtSpeed).multiplyScalar(-1) : new Vector3(0, 0, 0);

            // Δv (linear)
            const dvMag = (Ff_mag / ball.mass) * dt;
            if (dvMag > 0 && vtSpeed > 0) {
                const scale = Math.max(0, (vtSpeed - dvMag) / vtSpeed);
                // reduce tangential component
                const newVT = vTangent.clone().multiplyScalar(scale);
                // set velocity = normal component + new tangential
                ball.velocity = vNormalComp.clone().add(newVT);
            }

            // Δω: torque = Ff * R -> angular acceleration = torque / I
            const I = this.getInertia(ball);
            const torqueMag = Ff_mag * (ball.radius || BALL.RADIUS);
            const domega = torqueMag / I * dt;
            // Increase forward angular velocity in the direction consistent with rolling:
            // sign should be such that ω_x increases to satisfy v = ω R; we pick sign from v.z
            const sign = (vTangent.z >= 0) ? 1 : -1;
            ball.angularVelocity.x += sign * domega;
        } else {
            // Pure rolling (or stopped sliding) -> apply rolling resistance (small)
            // reduce forward translation and rotation slowly
            ball.velocity.multiplyScalar(1 - this.rollingResistance * dt);
            ball.angularVelocity.multiplyScalar(1 - this.rollingResistance * dt);
        }
    }

    detectCollisions() {
        this.collisions = [];
        const n = this.rigidBodies.length;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                const a = this.rigidBodies[i];
                const b = this.rigidBodies[j];
                // detect only spheres (ball and pin are approximated as spheres here)
                const col = CollisionDetector.sphereToSphere(a, b);
                if (col && col.colliding) {
                    col.body1 = a;
                    col.body2 = b;
                    this.collisions.push(col);
                }
            }
        }
    }

    resolveCollisions() {
        for (let col of this.collisions) {
            this.resolveCollision(col);
        }
    }

    resolveCollision(col) {
        const A = col.body1;
        const B = col.body2;
        const n = col.normal; // Vector3 normalized from A->B
        const rA = col.r1;
        const rB = col.r2;

        // Relative velocity at contact: v_rel = (vB + ωB x rB) - (vA + ωA x rA)
        const vA = A.velocity.clone();
        const vB = B.velocity.clone();

        // helper to compute cross(angular, r)
        const crossAngular = (ang, r) => {
            return new Vector3(
                ang.y * r.z - ang.z * r.y,
                ang.z * r.x - ang.x * r.z,
                ang.x * r.y - ang.y * r.x
            );
        };

        const wAxrA = crossAngular(A.angularVelocity, rA);
        const wBxrB = crossAngular(B.angularVelocity, rB);

        const contactVelA = vA.clone().add(wAxrA);
        const contactVelB = vB.clone().add(wBxrB);

        const vRel = contactVelB.clone().sub(contactVelA);
        const velAlongNormal = vRel.dot(n);

        // If bodies are separating, skip
        if (velAlongNormal > 0) {
            return;
        }

        // Inverse masses
        const invMassA = A.mass > 0 ? 1 / A.mass : 0;
        const invMassB = B.mass > 0 ? 1 / B.mass : 0;

        // Inertia (scalar) and inverse
        const IA = this.getInertia(A);
        const IB = this.getInertia(B);
        const invIA = IA > 0 ? 1 / IA : 0;
        const invIB = IB > 0 ? 1 / IB : 0;

        // Compute r x n for angular terms (vector), use its length squared as scalar contribution
        const rA_cross_n = crossAngular(rA, n);
        const rB_cross_n = crossAngular(rB, n);

        const angTerm = (rA_cross_n.lengthSq ? rA_cross_n.lengthSq() : (rA_cross_n.x*rA_cross_n.x + rA_cross_n.y*rA_cross_n.y + rA_cross_n.z*rA_cross_n.z)) * invIA
                      + (rB_cross_n.lengthSq ? rB_cross_n.lengthSq() : (rB_cross_n.x*rB_cross_n.x + rB_cross_n.y*rB_cross_n.y + rB_cross_n.z*rB_cross_n.z)) * invIB;

        // Effective mass denominator
        const denom = invMassA + invMassB + angTerm;

        // normal impulse scalar J
        const e = this.restitution;
        const J = denom > 0 ? (-(1 + e) * velAlongNormal) / denom : 0;

        // Apply normal impulse
        const impulse = n.clone().multiplyScalar(J);
        // vA -= impulse * invMassA ; vB += impulse * invMassB
        A.velocity.addScaledVector(impulse, -invMassA);
        B.velocity.addScaledVector(impulse, invMassB);

        // Apply angular velocity change: ω += I^{-1} * (r × (±impulse))
        // For A: torque = rA × ( -J n ) = - J * (rA × n)
        const torqueA = crossAngular(rA, impulse.clone().multiplyScalar(-1));
        A.angularVelocity.addScaledVector(torqueA, invIA);

        // For B: torque = rB × ( +J n )
        const torqueB = crossAngular(rB, impulse);
        B.angularVelocity.addScaledVector(torqueB, invIB);

        // --- Tangential (friction) impulse to create spin around contact ---
        // Compute tangential relative velocity (subtract normal component)
        const vRelAfter = (B.velocity.clone().add(crossAngular(B.angularVelocity, rB))).sub(A.velocity.clone().add(crossAngular(A.angularVelocity, rA)));
        const vRelTangent = vRelAfter.clone().sub(n.clone().multiplyScalar(vRelAfter.dot(n)));
        const vt = vRelTangent.length();

        if (vt > 1e-4) {
            // tangent direction
            const tdir = vRelTangent.clone().divideScalar(vt); // unit tangent
            // angular contributions for tangent (similar to normal)
            const rA_cross_t = crossAngular(rA, tdir);
            const rB_cross_t = crossAngular(rB, tdir);
            const angTermT = (rA_cross_t.lengthSq ? rA_cross_t.lengthSq() : (rA_cross_t.x*rA_cross_t.x + rA_cross_t.y*rA_cross_t.y + rA_cross_t.z*rA_cross_t.z)) * invIA
                           + (rB_cross_t.lengthSq ? rB_cross_t.lengthSq() : (rB_cross_t.x*rB_cross_t.x + rB_cross_t.y*rB_cross_t.y + rB_cross_t.z*rB_cross_t.z)) * invIB;
            const denomT = invMassA + invMassB + angTermT;
            let jt = denomT > 0 ? (-vt) / denomT : 0;

            // Clamp jt by Coulomb friction: |jt| <= mu * |J|
            const maxJt = this.muCollision * Math.abs(J);
            if (jt > maxJt) jt = maxJt;
            if (jt < -maxJt) jt = -maxJt;

            const tangentialImpulse = tdir.clone().multiplyScalar(jt);

            // Apply tangential impulse to linear velocities
            A.velocity.addScaledVector(tangentialImpulse, -invMassA);
            B.velocity.addScaledVector(tangentialImpulse, invMassB);

            // Apply tangential torque to angular velocities
            const torqueAt = crossAngular(rA, tangentialImpulse.clone().multiplyScalar(-1));
            A.angularVelocity.addScaledVector(torqueAt, invIA);

            const torqueBt = crossAngular(rB, tangentialImpulse);
            B.angularVelocity.addScaledVector(torqueBt, invIB);
        }

        // Positional correction to prevent sinking (Baumgarte-style)
        const percent = this.positionCorrectionPercent;
        const slop = this.penetrationSlop;
        const penetration = col.penetration;
        const correctionMag = Math.max(penetration - slop, 0) / (invMassA + invMassB) * percent;

        const correction = n.clone().multiplyScalar(correctionMag);
        // Move A back, B forward proportionally to inverse mass
        if (invMassA > 0) A.position.addScaledVector(correction, -invMassA);
        if (invMassB > 0) B.position.addScaledVector(correction, invMassB);

        // Mark pin knocked if penetration large or orientation changed
        if (B.type === 'pin' && penetration > 0.02) {
            B.knocked = true;
        }
        if (A.type === 'pin' && penetration > 0.02) {
            A.knocked = true;
        }
    }

    /**
     * Detect collisions and fill this.collisions
     */
    // (detectCollisions already defined above in class)
    // getBodies / clear:
    getBodies() {
        return this.rigidBodies;
    }

    clear() {
        this.rigidBodies = [];
        this.collisions = [];
    }
}