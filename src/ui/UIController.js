/**
 * UIController — واجهة المستخدم
 *
 * مسؤول عن:
 * 1. استقبال إدخال المستخدم (كيبورد + ماوس)
 * 2. عرض إحصاءات الفيزياء (HUD) للدراسة
 * 3. لوحة التحكم (سرعة، زاوية، دوران)
 */
export class UIController {

  /**
   * @param {SimulationController} sim
   */
  constructor(sim) {
    this.sim = sim;

    // معاملات الرمية الحالية
    this.throwParams = {
      speed:  7.0,    // م/ث
      angle:  0.0,    // راديان
      revRate: 4.0,   // rev/s
      posX:   0.0,    // متر
    };

    this._buildHUD();
    this._buildControls();
    this._bindKeys();
  }

  // ─── HUD — إحصاءات الفيزياء ──────────────────────────────────

  _buildHUD() {
    this._hud = document.createElement('div');
    Object.assign(this._hud.style, {
      position:   'fixed',
      top:        '16px',
      left:       '16px',
      color:      '#e0e0e0',
      fontFamily: 'monospace',
      fontSize:   '13px',
      lineHeight: '1.7',
      background: 'rgba(0,0,0,0.55)',
      padding:    '10px 14px',
      borderRadius: '8px',
      pointerEvents: 'none',
      minWidth:   '200px',
    });
    document.body.appendChild(this._hud);
  }

  /**
   * تحديث قراءات HUD — يُستدعى كل إطار
   */
  updateHUD() {
    const sim  = this.sim;
    const ball = sim._world.ball;

    const speed   = ball ? (ball.speed * 3.6).toFixed(1)        : '—';
    const energy  = ball ? sim.ballEnergy.toFixed(2)             : '—';
    const state   = ball ? ball.rollingState                     : '—';
    const frames  = sim.stats.frame;
    const contacts = sim.stats.contacts;
    const ccd     = sim.stats.ccdActivations;
    const down    = sim.pinsDown;

    this._hud.innerHTML = `
      <b>🎳 محاكاة البولينغ</b><br>
      ──────────────────<br>
      السرعة       : ${speed} كم/س<br>
      الطاقة       : ${energy} J<br>
      حالة الكرة   : ${state}<br>
      ──────────────────<br>
      الدبابيس     : ${down} / 10<br>
      تصادمات      : ${contacts}<br>
      CCD          : ${ccd}<br>
      إطارات       : ${frames}<br>
      ──────────────────<br>
      <span style="color:#aaa">Space: رمي | R: إعادة<br>D: Debug | P: إيقاف</span>
    `;
  }

  // ─── لوحة التحكم ─────────────────────────────────────────────

  _buildControls() {
    this._panel = document.createElement('div');
    Object.assign(this._panel.style, {
      position:   'fixed',
      bottom:     '16px',
      left:       '16px',
      color:      '#e0e0e0',
      fontFamily: 'monospace',
      fontSize:   '12px',
      background: 'rgba(0,0,0,0.55)',
      padding:    '10px 14px',
      borderRadius: '8px',
      minWidth:   '220px',
    });

    const sliders = [
      { key: 'speed',   label: 'السرعة',    min: 3,    max: 12,  step: 0.5  },
      { key: 'angle',   label: 'الزاوية',   min: -0.3, max: 0.3, step: 0.01 },
      { key: 'revRate', label: 'الدوران',   min: 0,    max: 10,  step: 0.5  },
      { key: 'posX',    label: 'الموضع X',  min: -0.4, max: 0.4, step: 0.05 },
    ];

    this._panel.innerHTML = '<b>⚙️ معاملات الرمية</b><br><br>';

    for (const s of sliders) {
      const row = document.createElement('div');
      row.style.marginBottom = '6px';

      const label = document.createElement('span');
      label.textContent = `${s.label}: `;
      label.style.display = 'inline-block';
      label.style.width   = '70px';

      const val = document.createElement('span');
      val.textContent = this.throwParams[s.key].toFixed(2);
      val.style.color = '#7ec8e3';
      val.style.width = '45px';
      val.style.display = 'inline-block';

      const input = document.createElement('input');
      input.type  = 'range';
      input.min   = s.min;
      input.max   = s.max;
      input.step  = s.step;
      input.value = this.throwParams[s.key];
      input.style.width = '100px';
      input.style.verticalAlign = 'middle';

      input.addEventListener('input', () => {
        this.throwParams[s.key] = parseFloat(input.value);
        val.textContent = this.throwParams[s.key].toFixed(2);
      });

      row.append(label, val, input);
      this._panel.appendChild(row);
    }

    document.body.appendChild(this._panel);
  }

  // ─── اختصارات لوحة المفاتيح ──────────────────────────────────

  _bindKeys() {
    window.addEventListener('keydown', (e) => {
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.sim.throwBall(this.throwParams);
          break;

        case 'KeyR':
          this.sim.reset();
          break;

        case 'KeyD':
          this.sim.toggleDebug();
          break;

        case 'KeyP':
          this._paused = !this._paused;
          this._paused ? this.sim.pause() : this.sim.resume();
          break;
      }
    });
  }

  // يُستدعى كل إطار من main.js
  update() {
    this.updateHUD();
  }
}
