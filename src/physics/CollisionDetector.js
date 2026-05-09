/**
 * Collision Detector - Sphere to Sphere Collision Detection
 */

// import { Vector3 } from './Vector3.js';

// export class CollisionDetector {
//     /**
//      * Check collision between two spheres
//      * Returns collision data or null
//      */
//     static sphereToSphere(sphere1, sphere2) {
//         const pos1 = sphere1.position;
//         const pos2 = sphere2.position;
//         const radius1 = sphere1.radius;
//         const radius2 = sphere2.radius;
        
//         // Calculate distance between centers
//         const delta = new Vector3(
//             pos2.x - pos1.x,
//             pos2.y - pos1.y,
//             pos2.z - pos1.z
//         );
        
//         const distance = delta.length();
//         const minDist = radius1 + radius2;
        
//         // Check if collision
//         if (distance >= minDist) {
//             return null;
//         }
        
//         // Calculate collision normal
//         const normal = delta.clone();
//         if (distance > 0) {
//             normal.normalize();
//         } else {
//             // Spheres at same position, use default normal
//             normal.set(1, 0, 0);
//         }
        
//         // Calculate penetration depth
//         const penetration = minDist - distance;
        
//         // Contact point (midpoint between surfaces)
//         const contactPoint = new Vector3(
//             pos1.x + normal.x * radius1,
//             pos1.y + normal.y * radius1,
//             pos1.z + normal.z * radius1
//         );
        
//         return {
//             colliding: true,
//             normal: normal,
//             penetration: penetration,
//             contactPoint: contactPoint,
//             distance: distance
//         };
//     }

//     /**
//      * Check collision with boundary (rectangular box)
//      */
//     static sphereToBoundary(sphere, min, max) {
//         const pos = sphere.position;
//         const radius = sphere.radius;
        
//         const collisions = [];
        
//         // X boundaries
//         if (pos.x - radius < min.x) {
//             collisions.push({
//                 type: 'boundary',
//                 normal: new Vector3(1, 0, 0),
//                 penetration: radius - (pos.x - min.x)
//             });
//         }
//         if (pos.x + radius > max.x) {
//             collisions.push({
//                 type: 'boundary',
//                 normal: new Vector3(-1, 0, 0),
//                 penetration: radius - (max.x - pos.x)
//             });
//         }
        
//         // Z boundaries
//         if (pos.z + radius > max.z) {
//             collisions.push({
//                 type: 'boundary',
//                 normal: new Vector3(0, 0, -1),
//                 penetration: radius - (max.z - pos.z)
//             });
//         }
        
//         return collisions;
//     }

//     /**
//      * Check if sphere is in gutter
//      */
//     static isInGutter(position, laneWidth, gutterThreshold = 0.1) {
//         return Math.abs(position.x) > (laneWidth / 2 + gutterThreshold);
//     }

//     /**
//      * Check if ball is off the lane
//      */
//     static isOffLane(position, laneLength) {
//         return position.z > laneLength / 2;
//     }
// }
/**
 * Collision Detector - Sphere to Sphere Collision Detection (extended)
 * Now returns:
 *  - colliding (bool)
 *  - normal (Vector3) from a -> b
 *  - penetration (number)
 *  - contactPoint (Vector3)
 *  - r1 (Vector3) = contactPoint - center1
 *  - r2 (Vector3) = contactPoint - center2
 */

import { Vector3 } from './Vector3.js';

export class CollisionDetector {
    /**
     * Check collision between two spheres
     * Returns collision data or null
     */
    static sphereToSphere(sphere1, sphere2) {
        const pos1 = sphere1.position;
        const pos2 = sphere2.position;
        const radius1 = sphere1.radius;
        const radius2 = sphere2.radius;

        // delta = pos2 - pos1
        const delta = new Vector3(pos2.x - pos1.x, pos2.y - pos1.y, pos2.z - pos1.z);
        const dist = delta.length();
        const minDist = radius1 + radius2;

        if (dist >= minDist || dist === 0) {
            // either not colliding or exact overlap (we ignore exact zero to avoid NaNs)
            if (dist === 0) {
                // handle degenerate overlap by small separation along X
                delta.set(1e-6, 0, 0);
            } else {
                return null;
            }
        }

        // normal from body1 -> body2
        const normal = delta.clone().normalize();

        // penetration depth
        const penetration = Math.max(0, minDist - dist);

        // contact point on surface of body1 (center1 + normal * radius1)
        const contactPoint = new Vector3(
            pos1.x + normal.x * radius1,
            pos1.y + normal.y * radius1,
            pos1.z + normal.z * radius1
        );

        // r vectors from centers to contact point
        const r1 = new Vector3(contactPoint.x - pos1.x, contactPoint.y - pos1.y, contactPoint.z - pos1.z);
        const r2 = new Vector3(contactPoint.x - pos2.x, contactPoint.y - pos2.y, contactPoint.z - pos2.z);

        return {
            colliding: true,
            normal,
            penetration,
            contactPoint,
            r1,
            r2,
            distance: dist
        };
    }

    /**
     * Check collision with boundary (rectangular box)
     * (unchanged, kept for completeness)
     */
    static sphereToBoundary(sphere, min, max) {
        const pos = sphere.position;
        const radius = sphere.radius;

        const collisions = [];

        // X boundaries
        if (pos.x - radius < min.x) {
            collisions.push({
                type: 'boundary',
                normal: new Vector3(1, 0, 0),
                penetration: radius - (pos.x - min.x)
            });
        }
        if (pos.x + radius > max.x) {
            collisions.push({
                type: 'boundary',
                normal: new Vector3(-1, 0, 0),
                penetration: radius - (max.x - pos.x)
            });
        }

        // Z boundary (end of lane)
        if (pos.z + radius > max.z) {
            collisions.push({
                type: 'boundary',
                normal: new Vector3(0, 0, -1),
                penetration: radius - (max.z - pos.z)
            });
        }

        return collisions;
    }

    /**
     * Check if sphere is in gutter
     */
    static isInGutter(position, laneWidth, gutterThreshold = 0.1) {
        return Math.abs(position.x) > (laneWidth / 2 + gutterThreshold);
    }

    /**
     * Check if ball is off lane
     */
    static isOffLane(position, laneLength) {
        return position.z > laneLength / 2;
    }
}