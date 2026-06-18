import { LEVELS } from './constants.js';

export class HUD {
  constructor() {
    this.ui = {
      level: document.getElementById('levelLabel'),
      mode: document.getElementById('modeLabel'),
      timer: document.getElementById('timerLabel'),
      status: document.getElementById('statusLabel'),
      easyBtn: document.getElementById('easyBtn'),
      hardBtn: document.getElementById('hardBtn'),
      nextBtn: document.getElementById('nextBtn'),
      resetBtn: document.getElementById('resetBtn'),
      directionInput: document.getElementById('directionInput'),
      directionValue: document.getElementById('directionValue'),
      angleInput: document.getElementById('angleInput'),
      angleValue: document.getElementById('angleValue'),
      powerInput: document.getElementById('powerInput'),
      powerValue: document.getElementById('powerValue'),
      throwBtn: document.getElementById('throwBtn'),
      victoryOverlay: document.getElementById('victoryOverlay'),
      playAgainBtn: document.getElementById('playAgainBtn')
    };
  }

  updateStatus(text) {
    this.ui.status.textContent = text;
  }

  renderLabels(levelIndex, mode, score, correctHits, remainingTime) {
    const level = LEVELS[levelIndex];
    const total = this.getLevelTotal(level);
    this.ui.level.textContent = `Level: ${level.label}`;
    this.ui.mode.textContent = `Mode: ${mode} | Score: ${score} | Hit: ${correctHits}/${total}`;

    if (remainingTime !== Infinity && remainingTime !== undefined) {
      this.ui.timer.textContent = `Time: ${Math.ceil(Math.max(remainingTime, 0))}`;
    } else {
      this.ui.timer.textContent = 'Time: Unlimited';
    }
  }

  getLevelTotal(level) {
    if (level.targetColorIds) return level.targetColorIds.length;
    return 3;
  }

  updateHud(text, levelIndex, mode, score, correctHits, remainingTime) {
    this.updateStatus(text);
    this.renderLabels(levelIndex, mode, score, correctHits, remainingTime);
  }

  showVictoryOverlay() {
    this.ui.victoryOverlay.classList.add('show');
    this.ui.victoryOverlay.setAttribute('aria-hidden', 'false');
  }

  hideVictoryOverlay() {
    this.ui.victoryOverlay.classList.remove('show');
    this.ui.victoryOverlay.setAttribute('aria-hidden', 'true');
  }

  enableThrowBtn() {
    this.ui.throwBtn.disabled = false;
  }

  disableThrowBtn() {
    this.ui.throwBtn.disabled = true;
  }

  getAimValues() {
    return {
      directionDeg: parseFloat(this.ui.directionInput.value) || 0,
      angleDeg: parseFloat(this.ui.angleInput.value) || 7,
      power: parseFloat(this.ui.powerInput.value) || 10
    };
  }

  resetAimSliders() {
    this.ui.directionInput.value = 0;
    this.ui.directionValue.textContent = '0°';
    this.ui.angleInput.value = 7;
    this.ui.angleValue.textContent = '7°';
    this.ui.powerInput.value = 10;
    this.ui.powerValue.textContent = '10.0';
  }
}
