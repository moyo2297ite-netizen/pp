/**
 * Game Manager - Main game controller
 */

import { Renderer } from '../rendering/Renderer.js';
import { SceneBuilder } from '../rendering/SceneBuilder.js';
import { PhysicsEngine } from '../physics/PhysicsEngine.js';
import { InputHandler } from './InputHandler.js';
import { ScoreManager } from './ScoreManager.js';
import { Vector3 } from '../physics/Vector3.js';
import { CollisionDetector } from '../physics/CollisionDetector.js';
import { GAME, LANE } from '../utils/constants.js';
import { toRadians } from '../utils/helpers.js';

export class GameManager {
    constructor() {
        console.log('🎳 Initializing Game Manager...');

        // Initialize core systems
        this.renderer = new Renderer(document.getElementById('canvas'));
        this.scene = this.renderer.createScene();
        this.renderer.setupLighting();

        this.physicsEngine = new PhysicsEngine();
        this.sceneBuilder = new SceneBuilder(this.scene, this.physicsEngine);
        this.inputHandler = new InputHandler();
        this.scoreManager = new ScoreManager();

        // Build scene
        console.log('🏗️ Building scene...');
        const sceneObjects = this.sceneBuilder.build();
        this.ball = sceneObjects.ball;
        this.pins = sceneObjects.pins;
        this.lane = sceneObjects.lane;

        console.log(`✅ Scene built: Ball, ${this.pins.length} Pins, Lane`);

        // Game state
        this.gameState = {
            isRunning: false,
            ballThrown: false,
            ballMoving: false,
            pinsDown: 0,
            currentThrow: 0,
            gameOver: false
        };

        // Setup input handlers
        this.setupInputHandlers();

        // Animation loop
        this.lastTime = Date.now();
        this.animate();

        console.log('🎮 Game Manager initialized successfully!');
   this.start(); 
    }

    /**
     * Setup input event handlers
     */
    setupInputHandlers() {
        this.inputHandler.onThrowClick = () => this.throwBall();
        this.inputHandler.onResetClick = () => this.resetThrow();
    }

    /**
     * Start the game
     */
    start() {
        this.gameState.isRunning = true;
        console.log('🎮 Game started!');
        this.inputHandler.showMessage('Ready to Play!');
        setTimeout(() => this.inputHandler.hideMessage(), 2000);
    }

    /**
     * Throw the ball
     */
    // throwBall() {
    //     console.log('🎳 Throw button clicked!');

    //     if (this.gameState.ballThrown) {
    //         console.log('⚠️ Ball already thrown this frame');
    //         return;
    //     }

    //     if (this.gameState.gameOver) {
    //         console.log('⚠️ Game is over');
    //         return;
    //     }

    //     this.gameState.ballThrown = true;
    //     this.gameState.ballMoving = true;
    //     this.inputHandler.setThrowButtonEnabled(false);

    //     const controls = this.inputHandler.getControls();
    //     console.log('📊 Controls:', controls);

    //     // Calculate velocity
    //     const maxVelocity = GAME.MAX_VELOCITY;
    //     const velocity = (controls.power / 100) * maxVelocity;

    //     // Apply aim (left-right angle)
    //     const aimRadians = toRadians(controls.aim);
    //     const ballVelocity = new Vector3(
    //         Math.sin(aimRadians) * velocity,
    //         0,
    //         velocity
    //     );

    //     // Apply spin
    //     const spinMultiplier = GAME.MAX_SPIN;
    //     const angularVelocity = new Vector3(
    //         0,
    //         (controls.spin / 100) * spinMultiplier,
    //         0
    //     );

    //     console.log('🚀 Ball velocity:', ballVelocity);
    //     console.log('🌀 Angular velocity:', angularVelocity);

    //     // Throw ball
    //     this.ball.throw(ballVelocity, angularVelocity);

    //     this.inputHandler.showMessage('ROLLING...');
    // }
    throwBall() {
    console.log('🎳 Throw button clicked!');

    if (this.gameState.ballThrown) return;
    if (this.gameState.gameOver) return;

    this.gameState.ballThrown = true;
    this.gameState.ballMoving = true;

    this.inputHandler.setThrowButtonEnabled(false);

    const controls = this.inputHandler.getControls();

    const maxVelocity = GAME.MAX_VELOCITY;
    const velocity = (controls.power / 100) * maxVelocity;

    const aimRadians = toRadians(controls.aim);

    const ballVelocity = new Vector3(
        Math.sin(aimRadians) * velocity,
        0,
        velocity
    );

    const angularVelocity = new Vector3(
        0,
        (controls.spin / 100) * GAME.MAX_SPIN,
        0
    );

    this.ball.throw(ballVelocity, angularVelocity);

    // لا تعرض Overlay طويل
    this.inputHandler.showMessage('ROLLING...');

    setTimeout(() => {
        this.inputHandler.hideMessage();
    }, 500);
}
    /**
     * Reset throw (but keep frame)
     */
    resetThrow() {
        console.log('🔄 Resetting throw...');
        
        this.ball.reset();
        this.gameState.ballThrown = false;
        this.gameState.ballMoving = false;
        this.gameState.pinsDown = 0;

        this.inputHandler.resetControls();
        this.inputHandler.setThrowButtonEnabled(true);
        this.inputHandler.hideMessage();

        // Update UI
        this.updateScoreDisplay();
    }

    /**
     * End current throw
     */
    endThrow() {
        console.log('⏹️ Throw ended');

        this.gameState.ballMoving = false;
        this.gameState.currentThrow++;

        // Count pins
        let pinsKnockedThisThrow = 0;
        this.pins.forEach(pin => {
            if (pin.knocked) {
                pinsKnockedThisThrow++;
            }
        });

        this.gameState.pinsDown += pinsKnockedThisThrow;

        console.log(`📌 Pins knocked: ${pinsKnockedThisThrow}, Total: ${this.gameState.pinsDown}`);

        // Record score
        this.scoreManager.recordThrow(pinsKnockedThisThrow);

        // Show message
        if (this.gameState.pinsDown === 10) {
            this.inputHandler.showMessage('🎳 STRIKE! 🎳');
        } else if (pinsKnockedThisThrow > 0) {
            this.inputHandler.showMessage(`${pinsKnockedThisThrow} Pins Down!`);
        } else {
            this.inputHandler.showMessage('GUTTER BALL!');
        }

        // Check if frame is over
        const currentFrame = this.scoreManager.frames[this.scoreManager.currentFrame - 1];
        const frameOver = currentFrame && (currentFrame.isStrike || this.gameState.currentThrow === 2);

        if (frameOver) {
            console.log('📊 Frame over, moving to next...');
            setTimeout(() => this.nextFrame(), 2000);
        } else {
            console.log('🔄 Need second throw');
            this.inputHandler.hideMessage();
            this.resetBallForNextThrow();
        }

        this.updateScoreDisplay();
    }

    /**
     * Move to next frame
     */
    nextFrame() {
        console.log('📍 Next frame:', this.scoreManager.getCurrentFrame());

        if (this.scoreManager.isGameOver()) {
            this.gameOver();
            return;
        }

        // Reset for next frame
        this.gameState.pinsDown = 0;
        this.gameState.currentThrow = 0;

        // Reset pins
        this.pins.forEach(pin => {
            pin.reset();
        });

        // Reset ball position for next frame
        this.resetBallForNextThrow();

        this.updateScoreDisplay();
        this.inputHandler.hideMessage();
        this.inputHandler.setThrowButtonEnabled(true);
    }

    /**
     * Reset ball for next throw in same frame
     */
    resetBallForNextThrow() {
        this.ball.reset();
        this.gameState.ballThrown = false;
        this.gameState.ballMoving = false;
        this.inputHandler.resetControls();
        this.inputHandler.setThrowButtonEnabled(true);
    }

    /**
     * Game over
     */
    gameOver() {
        this.gameState.gameOver = true;
        const finalScore = this.scoreManager.getTotalScore();
        console.log('🏁 Game Over! Final Score:', finalScore);
        this.inputHandler.showMessage(`GAME OVER!\nFinal Score: ${finalScore}`);
        this.inputHandler.setThrowButtonEnabled(false);
    }

    /**
     * Update score display
     */
    updateScoreDisplay() {
        const frameScore = this.scoreManager.getCurrentFrameScore();
        const totalScore = this.scoreManager.getTotalScore();
        const frame = this.scoreManager.getCurrentFrame();

        this.inputHandler.updateScoreDisplay(
            this.gameState.pinsDown,
            frameScore,
            totalScore,
            frame
        );
    }

    /**
     * Update physics and game logic
     */
    update(deltaTime) {
        if (!this.gameState.isRunning) return;

        // Update physics
        this.physicsEngine.update(deltaTime);

        // Update visuals
        this.ball.update();
        this.pins.forEach(pin => pin.update());

        // Update UI stats
        const ballSpeed = this.ball.getSpeed();
        const ballSpin = this.ball.getSpinSpeed();
        this.inputHandler.updateBallStats(ballSpeed, ballSpin);

        // Check ball status
        if (this.gameState.ballMoving) {
            // Check if ball is in gutter
            if (this.ball.inGutter) {
                console.log('🌪️ Ball in gutter!');
                this.inputHandler.showMessage('GUTTER BALL!');
                this.endThrow();
                return;
            }

            // Check if ball has stopped
            if (!this.ball.isMoving()) {
                console.log('🛑 Ball stopped');
                this.endThrow();
                return;
            }

            // Check if ball is off the lane
            if (CollisionDetector.isOffLane(this.ball.position, LANE.LENGTH)) {
                console.log('📍 Ball off lane');
                this.endThrow();
                return;
            }
        }
    }

    /**
     * Animation loop
     */
    animate = () => {
        requestAnimationFrame(this.animate);

        const currentTime = Date.now();
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // Cap deltaTime to prevent large jumps
        const clampedDeltaTime = Math.min(deltaTime, 0.016);

        if (this.gameState.isRunning) {
            this.update(clampedDeltaTime);
        }

        this.renderer.render();
    };
}

/**
 * Game Manager - Main game controller
 */

/**
 * Game Manager - Main game controller
 */

// import { Renderer } from '../rendering/Renderer.js';
// import { SceneBuilder } from '../rendering/SceneBuilder.js';
// import { PhysicsEngine } from '../physics/PhysicsEngine.js';
// import { InputHandler } from './InputHandler.js';
// import { ScoreManager } from './ScoreManager.js';
// import { GAME } from '../utils/constants.js';

// export class GameManager {
//     constructor(container) {
//         // Core systems
//         this.renderer = new Renderer(container);
//         this.scene = this.renderer.scene;
//         this.camera = this.renderer.camera;

//         this.physicsEngine = new PhysicsEngine();
//         this.sceneBuilder = new SceneBuilder(this.scene, this.physicsEngine);
//         this.inputHandler = new InputHandler();
//         this.scoreManager = new ScoreManager();

//         // State
//         this.lastTime = 0;
//         this.deltaTime = 0;
//         this.ballThrown = false;
//         this.isPaused = false;

//         // Bindings
//         this.update = this.update.bind(this);

//         // Init
//         this._setup();
//         this._bindUI();
//     }

//     _setup() {
//         this.renderer.setupLighting();
//         this.sceneBuilder.buildLane();
//         this.sceneBuilder.buildPins();
//         this.sceneBuilder.buildBall();

//         this.resetThrow();
//     }

//     _bindUI() {
//         // زر الرمية
//         const throwBtn = document.getElementById('throw-button');
//         if (throwBtn) {
//             throwBtn.addEventListener('click', () => this.throwBall());
//         }

//         // زر إعادة الرمية / فريم جديد
//         const resetBtn = document.getElementById('reset-button');
//         if (resetBtn) {
//             resetBtn.addEventListener('click', () => this.resetThrow());
//         }

//         // أي عناصر تحكم أخرى (زاوية، قوة، سبين) يتكفل بها InputHandler
//         this.inputHandler.bindControls();
//     }

//     start() {
//         this.lastTime = performance.now();
//         requestAnimationFrame(this.update);
//     }

//     update(timestamp) {
//         if (this.isPaused) {
//             requestAnimationFrame(this.update);
//             return;
//         }

//         this.deltaTime = (timestamp - this.lastTime) / 1000;
//         this.lastTime = timestamp;

//         // تحديث الفيزياء
//         this.physicsEngine.update(this.deltaTime, {
//             ball: this.sceneBuilder.ball,
//             pins: this.sceneBuilder.pins,
//             lane: this.sceneBuilder.lane
//         });

//         // تحديث المشاهد ثلاثية الأبعاد
//         this.sceneBuilder.update(this.deltaTime);

//         // التحقق من نهاية الرمية
//         if (this.ballThrown && this._isThrowFinished()) {
//             this._onThrowFinished();
//         }

//         // الرسم
//         this.renderer.render();

//         requestAnimationFrame(this.update);
//     }

//     throwBall() {
//         if (this.ballThrown) return;

//         // إخفاء شاشة البداية عند خروج الكرة
//         const startScreen = document.getElementById('start-screen');
//         if (startScreen) startScreen.style.display = 'none';

//         this.ballThrown = true;

//         const { aim, power, spin } = this.inputHandler.controls;

//         this.physicsEngine.throwBall(
//             this.sceneBuilder.ball,
//             aim,
//             power,
//             spin
//         );
//     }

//     resetThrow() {
//         this.ballThrown = false;

//         // إعادة وضع الكرة والكيجات
//         this.sceneBuilder.resetBallAndPins();
//         this.physicsEngine.reset(this.sceneBuilder.ball, this.sceneBuilder.pins);

//         // إظهار شاشة البداية (اختياري)
//         const startScreen = document.getElementById('start-screen');
//         if (startScreen) startScreen.style.display = 'block';
//     }

//     _isThrowFinished() {
//         const ball = this.sceneBuilder.ball;

//         // شرط بسيط: إذا سرعة الكرة أصبحت صغيرة جداً أو خرجت من حدود المضمار
//         const speed = ball.velocity.length();
//         const outOfLane =
//             ball.position.z > LANE.LENGTH + 1 ||
//             ball.position.z < -1;

//         return speed < GAME.MIN_BALL_SPEED || outOfLane;
//     }

//     _onThrowFinished() {
//         this.ballThrown = false;

//         // حساب عدد الكيجات الساقطة
//         const knockedPins = this.sceneBuilder.pins.filter(p => p.knocked).length;

//         // تسجيل النتيجة في ScoreManager
//         const frameFinished = this.scoreManager.recordThrow(knockedPins);

//         // تحديث واجهة النتيجة (إن وجدت عناصر HTML)
//         this._updateScoreUI();

//         // إذا انتهى الفريم أو اللعبة، يمكن إعادة الرمية
//         if (frameFinished) {
//             // هنا يمكنك اختيار: إعادة الكيجات مباشرة أو انتظار زر من اللاعب
//             // حالياً: نعيد الرمية تلقائياً
//             this.resetThrow();
//         }
//     }

//     _updateScoreUI() {
//         const totalScoreEl = document.getElementById('total-score');
//         if (totalScoreEl) {
//             totalScoreEl.textContent = this.scoreManager.getTotalScore();
//         }

//         const frameEl = document.getElementById('current-frame');
//         if (frameEl) {
//             frameEl.textContent = this.scoreManager.getCurrentFrame();
//         }
//     }

//     pause() {
//         this.isPaused = true;
//     }

//     resume() {
//         if (!this.isPaused) return;
//         this.isPaused = false;
//         this.lastTime = performance.now();
//         requestAnimationFrame(this.update);
//     }
// }
