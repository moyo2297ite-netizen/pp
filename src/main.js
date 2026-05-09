import { GameManager } from './game/GameManager.js';

// Initialize the game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const game = new GameManager();
    game.start();
});