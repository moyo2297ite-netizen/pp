/**
 * Game Constants
 */

export const PHYSICS = {
    GRAVITY: 9.8,
    FRICTION: 0.015,
    SPIN_FRICTION: 0.01,
    ANGULAR_DAMPING: 0.98,
    LINEAR_DAMPING: 0.995,
    RESTITUTION: 0.4, // Coefficient of restitution for collisions
};

export const BALL = {
    MASS: 7,
    RADIUS: 0.109,
    INITIAL_POS: { x: 0, y: 0.109, z: -20 },
};

export const LANE = {
    WIDTH: 2.6,
    LENGTH: 60,
    GUTTER_WIDTH: 0.2,
};

export const PINS = {
    MASS: 1.575,
    RADIUS: 0.057,
    HEIGHT: 0.381,
    COUNT: 10,
};

export const GAME = {
    TOTAL_FRAMES: 10,
    MAX_VELOCITY: 20,
    MAX_SPIN: 50,
    MAX_AIM: 45,
};

export const COLORS = {
    LANE: 0xd4a574,
    BALL: 0x000000,
    PIN: 0xffffff,
    GUTTER: 0x1a1a1a,
    EDGE: 0x2d2d44,
};

export const CAMERA = {
    FOV: 75,
    NEAR: 0.1,
    FAR: 1000,
    POSITION: { x: 0, y: 3, z: -15 },
};