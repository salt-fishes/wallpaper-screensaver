const { powerMonitor } = require('electron');
const { isOtherAppFullscreen } = require('./fullscreenDetector');

const FULLSCREEN_RECHECK_MS = 10000;

class IdleDetector {
  constructor() {
    this.intervalId = null;
    this.idleThreshold = 300; // seconds
    this.isScreensaverActive = false;
    this.skipIfFullscreen = true;
    this.onIdle = null;
    this.onActivity = null;

    this._fullscreenPending = false;
    this._lastFullscreenCheck = 0;
  }

  /**
   * @param {number} minutes
   * @param {number} seconds
   */
  setThreshold(minutes, seconds) {
    const m = Math.max(0, Number(minutes) || 0);
    const s = Math.max(0, Number(seconds) || 0);
    this.idleThreshold = m * 60 + s;
  }

  setSkipIfFullscreen(skip) {
    this.skipIfFullscreen = skip !== false;
  }

  resetScreensaverActive() {
    this.isScreensaverActive = false;
  }

  start() {
    this.stop();
    this.intervalId = setInterval(() => this._tick(), 1000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  _tick() {
    const idleTime = powerMonitor.getSystemIdleTime();

    if (this.isScreensaverActive) {
      if (idleTime === 0) {
        this.isScreensaverActive = false;
        if (this.onActivity) this.onActivity();
      }
      return;
    }

    if (idleTime < this.idleThreshold) return;

    if (!this.skipIfFullscreen) {
      this._trigger();
      return;
    }

    // Do not overlap checks, and re-check at most once every few seconds.
    if (this._fullscreenPending) return;
    const now = Date.now();
    if (now - this._lastFullscreenCheck < FULLSCREEN_RECHECK_MS) return;

    this._lastFullscreenCheck = now;
    this._fullscreenPending = true;

    isOtherAppFullscreen()
      .then((fullscreen) => {
        if (fullscreen || this.isScreensaverActive) return;
        // The user may have become active while PowerShell was running.
        if (powerMonitor.getSystemIdleTime() < this.idleThreshold) return;
        this._trigger();
      })
      .catch(() => {
        // Fail open: if detection fails, show the screensaver rather than
        // silently never showing it.
      })
      .finally(() => {
        this._fullscreenPending = false;
      });
  }

  _trigger() {
    if (this.isScreensaverActive) return;
    this.isScreensaverActive = true;
    if (this.onIdle) this.onIdle();
  }
}

module.exports = IdleDetector;
