const { app } = require('electron');
const { execFile } = require('child_process');

const REG_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const REG_VALUE = 'WallpaperScreensaver';

function getAppPath() {
  if (!app.isPackaged) {
    // Development: electron.exe + project path.
    return `"${process.execPath}" "${app.getAppPath()}"`;
  }
  return `"${app.getPath('exe')}"`;
}

function runReg(args) {
  return new Promise((resolve) => {
    execFile('reg.exe', args, { windowsHide: true, encoding: 'utf8' }, (error, stdout) => {
      resolve({ error, stdout: stdout || '' });
    });
  });
}

async function isEnabled() {
  const { error, stdout } = await runReg(['query', REG_KEY, '/v', REG_VALUE]);
  return !error && stdout.includes(REG_VALUE);
}

async function enable() {
  const { error } = await runReg([
    'add',
    REG_KEY,
    '/v',
    REG_VALUE,
    '/t',
    'REG_SZ',
    '/d',
    getAppPath(),
    '/f',
  ]);
  if (error) {
    console.error('启用开机自启失败:', error.message);
    return false;
  }
  return true;
}

async function disable() {
  if (!(await isEnabled())) return true;
  const { error } = await runReg(['delete', REG_KEY, '/v', REG_VALUE, '/f']);
  if (error) {
    console.error('禁用开机自启失败:', error.message);
    return false;
  }
  return true;
}

let syncChain = Promise.resolve();

/**
 * Keep the registry in sync with the config. Only writes when the value
 * actually differs, and serializes calls so rapid setting changes cannot race.
 */
function syncAutoLaunch(config) {
  syncChain = syncChain
    .then(async () => {
      const enabled = await isEnabled();
      if (config.autoStart && !enabled) await enable();
      else if (!config.autoStart && enabled) await disable();
    })
    .catch((error) => {
      console.error('同步开机自启失败:', error.message);
    });
  return syncChain;
}

module.exports = { enable, disable, isEnabled, syncAutoLaunch };
