// export class AudioManager {

//   constructor() {
//     this._ctx = new AudioContext();
//   }

//   // صوت اصطدام الكرة بالدبوس
//   playPinHit(intensity = 1.0) {
//     const osc    = this._ctx.createOscillator();
//     const gain   = this._ctx.createGain();

//     osc.connect(gain);
//     gain.connect(this._ctx.destination);

//     osc.type      = 'triangle';
//     osc.frequency.setValueAtTime(300 + intensity * 200, this._ctx.currentTime);
//     osc.frequency.exponentialRampToValueAtTime(80, this._ctx.currentTime + 0.15);

//     gain.gain.setValueAtTime(0.6 * intensity, this._ctx.currentTime);
//     gain.gain.exponentialRampToValueAtTime(0.001, this._ctx.currentTime + 0.3);

//     osc.start();
//     osc.stop(this._ctx.currentTime + 0.3);
//   }

//   // صوت الكرة تتدحرج
//   playRolling(speed = 1.0) {
//     // تُستدعى كل إطار — تنشئ ضجيج منخفض
//     const bufferSize = 256;
//     const buffer     = this._ctx.createBuffer(1, bufferSize, this._ctx.sampleRate);
//     const data       = buffer.getChannelData(0);
//     for (let i = 0; i < bufferSize; i++) {
//       data[i] = (Math.random() * 2 - 1) * 0.03 * speed;
//     }
//     const source = this._ctx.createBufferSource();
//     source.buffer = buffer;
//     source.connect(this._ctx.destination);
//     source.start();
//   }

//   // صوت السترايك
//   playStrike() {
//     for (let i = 0; i < 3; i++) {
//       setTimeout(() => this.playPinHit(1.0 - i * 0.2), i * 60);
//     }
//   }
// }