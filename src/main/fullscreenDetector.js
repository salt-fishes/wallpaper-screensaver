const { app } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const SOURCE_SCRIPT = path.join(__dirname, '_fullscreen_check.ps1');
const CHECK_CACHE_MS = 4000;
const SCRIPT_TIMEOUT_MS = 4000;

let scriptPath = null;
let lastCheckAt = 0;
let lastResult = false;
let inFlight = null;
let failureLogged = false;

/**
 * Copy the packaged PowerShell script into a real writable directory.
 *
 * The script cannot be executed from inside app.asar (PowerShell is an external
 * process and cannot read asar paths), so it always runs from userData.
 */
function ensureScript() {
  if (scriptPath && fs.existsSync(scriptPath)) return scriptPath;

  const target = path.join(app.getPath('userData'), 'fullscreen-check.ps1');
  const source = fs.readFileSync(SOURCE_SCRIPT, 'utf8');

  let existing = '';
  try {
    existing = fs.readFileSync(target, 'utf8');
  } catch {
    // First run or unreadable previous copy: write a fresh one.
  }

  if (existing !== source) {
    fs.writeFileSync(target, source, 'utf8');
  }

  scriptPath = target;
  return target;
}

function executeScript(file) {
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file],
      {
        timeout: SCRIPT_TIMEOUT_MS,
        windowsHide: true,
        maxBuffer: 64 * 1024,
      },
      (error, stdout) => {
        if (error) {
          if (!failureLogged) {
            failureLogged = true;
            console.error('全屏检测脚本执行失败:', error.message);
          }
          resolve(false);
          return;
        }
        failureLogged = false;
        resolve(String(stdout).trim() === 'True');
      }
    );
  });
}

/**
 * Returns true only when another application is genuinely fullscreen.
 *
 * Maximized windows are intentionally NOT treated as fullscreen: a maximized
 * browser is a normal desktop state and must not suppress the screensaver.
 *
 * Calls are single-flight and cached for a few seconds so the idle detector can
 * poll frequently without spawning PowerShell every second.
 */
async function isOtherAppFullscreen() {
  if (process.platform !== 'win32') return false;

  if (inFlight) return inFlight;
  if (Date.now() - lastCheckAt < CHECK_CACHE_MS) return lastResult;

  lastCheckAt = Date.now();
  inFlight = (async () => {
    try {
      const result = await executeScript(ensureScript());
      lastResult = result;
      return result;
    } catch (error) {
      if (!failureLogged) {
        failureLogged = true;
        console.error('全屏检测失败:', error.message);
      }
      return false;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

module.exports = { isOtherAppFullscreen };
