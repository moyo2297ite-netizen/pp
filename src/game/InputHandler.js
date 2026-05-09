/**
 * Input Handler - Manages keyboard and UI input
 */

import { clamp, toRadians } from '../utils/helpers.js';
import { GAME } from '../utils/constants.js';

export class InputHandler {
    constructor() {
        this.controls = {
            aim: 0,
            power: 50,
            spin: 0
        };

        this.keys = {
            arrowLeft: false,
            arrowRight: false,
            arrowUp: false,
            arrowDown: false,
            space: false
        };

        this.uiElements = this.getUIElements();
        this.setupEventListeners();
    }

    /**
     * Get UI elements from DOM
     */
    getUIElements() {
        return {
            aimSlider: document.getElementById('aimSlider'),
            powerSlider: document.getElementById('powerSlider'),
            spinSlider: document.getElementById('spinSlider'),
            aimDisplay: document.getElementById('aimDisplay'),
            powerDisplay: document.getElementById('powerDisplay'),
            spinDisplay: document.getElementById('spinDisplay'),
            throwBtn: document.getElementById('throwBtn'),
            resetBtn: document.getElementById('resetBtn'),
            pinsDownDisplay: document.getElementById('pinsDownDisplay'),
            frameScoreDisplay: document.getElementById('frameScoreDisplay'),
            totalScoreDisplay: document.getElementById('totalScoreDisplay'),
            ballVelDisplay: document.getElementById('ballVelDisplay'),
            ballSpinDisplay: document.getElementById('ballSpinDisplay'),
            aimAngleDisplay: document.getElementById('aimAngleDisplay'),
            frameDisplay: document.getElementById('frameDisplay'),
            message: document.getElementById('message')
        };
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Slider events
        this.uiElements.aimSlider.addEventListener('input', (e) => {
            this.controls.aim = parseInt(e.target.value);
            this.updateAimDisplay();
        });

        this.uiElements.powerSlider.addEventListener('input', (e) => {
            this.controls.power = parseInt(e.target.value);
            this.updatePowerDisplay();
        });

        this.uiElements.spinSlider.addEventListener('input', (e) => {
            this.controls.spin = parseInt(e.target.value);
            this.updateSpinDisplay();
        });

        // Button events (delegated to GameManager)
        this.onThrowClick = null;
        this.onResetClick = null;

        this.uiElements.throwBtn.addEventListener('click', () => {
            if (this.onThrowClick) this.onThrowClick();
        });

        this.uiElements.resetBtn.addEventListener('click', () => {
            if (this.onResetClick) this.onResetClick();
        });
    }

    /**
     * Handle key down
     */
    handleKeyDown(e) {
        const step = 1;
        const powerStep = 5;
        const spinStep = 5;

        switch (e.key.toLowerCase()) {
            case 'arrowleft':
                this.controls.aim = clamp(
                    this.controls.aim - step,
                    -GAME.MAX_AIM,
                    GAME.MAX_AIM
                );
                this.updateAimSlider();
                this.updateAimDisplay();
                break;

            case 'arrowright':
                this.controls.aim = clamp(
                    this.controls.aim + step,
                    -GAME.MAX_AIM,
                    GAME.MAX_AIM
                );
                this.updateAimSlider();
                this.updateAimDisplay();
                break;

            case 'arrowup':
                this.controls.power = clamp(
                    this.controls.power + powerStep,
                    10,
                    100
                );
                this.updatePowerSlider();
                this.updatePowerDisplay();
                break;

            case 'arrowdown':
                this.controls.power = clamp(
                    this.controls.power - powerStep,
                    10,
                    100
                );
                this.updatePowerSlider();
                this.updatePowerDisplay();
                break;

            case '+':
            case '=':
                this.controls.spin = clamp(
                    this.controls.spin + spinStep,
                    -100,
                    100
                );
                this.updateSpinSlider();
                this.updateSpinDisplay();
                break;

            case '-':
            case '_':
                this.controls.spin = clamp(
                    this.controls.spin - spinStep,
                    -100,
                    100
                );
                this.updateSpinSlider();
                this.updateSpinDisplay();
                break;

            case ' ':
                e.preventDefault();
                if (this.onThrowClick) this.onThrowClick();
                break;

            case 'r':
                if (this.onResetClick) this.onResetClick();
                break;
        }
    }

    /**
     * Handle key up
     */
    handleKeyUp(e) {
        // Can be used for other input logic if needed
    }

    /**
     * Update aim slider UI
     */
    updateAimSlider() {
        this.uiElements.aimSlider.value = this.controls.aim;
    }

    /**
     * Update power slider UI
     */
    updatePowerSlider() {
        this.uiElements.powerSlider.value = this.controls.power;
    }

    /**
     * Update spin slider UI
     */
    updateSpinSlider() {
        this.uiElements.spinSlider.value = this.controls.spin;
    }

    /**
     * Update aim display
     */
    updateAimDisplay() {
        this.uiElements.aimDisplay.textContent = `${this.controls.aim}°`;
        this.uiElements.aimAngleDisplay.textContent = `${this.controls.aim}°`;
    }

    /**
     * Update power display
     */
    updatePowerDisplay() {
        this.uiElements.powerDisplay.textContent = `${this.controls.power}%`;
    }

    /**
     * Update spin display
     */
    updateSpinDisplay() {
        this.uiElements.spinDisplay.textContent = `${this.controls.spin}%`;
    }

    /**
     * Get current control values
     */
    getControls() {
        return {
            aim: this.controls.aim,
            power: this.controls.power,
            spin: this.controls.spin
        };
    }

    /**
     * Reset controls to default
     */
    resetControls() {
        this.controls.aim = 0;
        this.controls.power = 50;
        this.controls.spin = 0;

        this.updateAimSlider();
        this.updatePowerSlider();
        this.updateSpinSlider();

        this.updateAimDisplay();
        this.updatePowerDisplay();
        this.updateSpinDisplay();
    }

    /**
     * Set throw button enabled/disabled
     */
    setThrowButtonEnabled(enabled) {
        this.uiElements.throwBtn.disabled = !enabled;
    }

    /**
     * Set reset button enabled/disabled
     */
    setResetButtonEnabled(enabled) {
        this.uiElements.resetBtn.disabled = !enabled;
    }

    /**
     * Show message
     */
    showMessage(text) {
        this.uiElements.message.textContent = text;
        this.uiElements.message.classList.add('show');
    }

    /**
     * Hide message
     */
    hideMessage() {
        this.uiElements.message.classList.remove('show');
    }

    /**
     * Update score displays
     */
    updateScoreDisplay(pinsDown, frameScore, totalScore, frame) {
        this.uiElements.pinsDownDisplay.textContent = pinsDown;
        this.uiElements.frameScoreDisplay.textContent = frameScore;
        this.uiElements.totalScoreDisplay.textContent = totalScore;
        this.uiElements.frameDisplay.textContent = `${frame}/10`;
    }

    /**
     * Update ball stats display
     */
    updateBallStats(velocity, spin) {
        this.uiElements.ballVelDisplay.textContent = velocity.toFixed(1);
        this.uiElements.ballSpinDisplay.textContent = spin.toFixed(1);
    }
}