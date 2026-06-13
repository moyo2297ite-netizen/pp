import { SceneManager }        from './rendering/SceneManager.js';
import { SimulationController } from './simulation/SimulationController.js';
import { UIController }         from './ui/UIController.js';
import { Config }               from './simulation/Config.js';

/**
 * main.js — نقطة الدخول الوحيدة
 *
 * يربط كل الأنظمة معاً بالترتيب الصحيح:
 * Config → SceneManager → SimulationController → UIController → start
 */

// ─── الإعداد ───────────────────────────────────────────────────

const canvas = document.getElementById('canvas');

const config = new Config({
  debug: { enabled: false }
});

const scene = new SceneManager(canvas);
const sim   = new SimulationController(scene, config);
const ui    = new UIController(sim);

// ─── أحداث الفيزياء ────────────────────────────────────────────

sim.onPinFall = (pin) => {
  console.log(`دبوس سقط — تبقّى: ${10 - sim.pinsDown}`);
};

sim.onBallStopped = () => {
  console.log(`توقفت الكرة — دبابيس ساقطة: ${sim.pinsDown}/10`);
};

// ─── حلقة الرندرة ──────────────────────────────────────────────

scene.start((dt) => {
  sim.update(dt);
  ui.update();
});
