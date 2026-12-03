const fs = require('fs');
const path = require('path');

const pkg = require('./package.json');

/**
 * Resolve the Electron distribution.
 *
 * This project follows the machine-wide Electron toolchain: Electron is not
 * installed as a project dependency. We therefore look for the global npm
 * installation first, then a local one (useful in CI), and finally allow an
 * explicit ELECTRON_DIST override.
 */
function resolveElectronDist() {
  const candidates = [
    process.env.ELECTRON_DIST,
    path.join(process.env.APPDATA || '', 'npm', 'node_modules', 'electron', 'dist'),
    path.join(__dirname, 'node_modules', 'electron', 'dist'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(path.join(candidate, 'version'))) return candidate;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

function readElectronVersion(electronDist) {
  if (process.env.ELECTRON_VERSION) return process.env.ELECTRON_VERSION;
  if (!electronDist) return null;

  try {
    const version = fs.readFileSync(path.join(electronDist, 'version'), 'utf8').trim();
    if (version) return version;
  } catch {
    // Fall through to package.json.
  }

  try {
    return require(path.join(path.dirname(electronDist), 'package.json')).version;
  } catch {
    return null;
  }
}

const electronDist = resolveElectronDist();
const electronVersion = readElectronVersion(electronDist);

if (!electronVersion) {
  throw new Error(
    '未找到可用的 Electron。\n' +
      '请设置 ELECTRON_DIST 指向 Electron 的 dist 目录，或设置 ELECTRON_VERSION。\n' +
      '本项目遵循全局 Electron 工具链，不会在项目内自动下载 Electron。'
  );
}

const year = new Date().getFullYear();

module.exports = {
  appId: 'com.wallpaper-screensaver.app',
  productName: 'WallpaperScreensaver',
  copyright: `Copyright 2025-${year} salt-fishes`,
  electronDist: electronDist || undefined,
  electronVersion,
  directories: {
    output: 'dist-installer-new',
  },
  files: [
    'dist/**/*',
    'main.js',
    'preload.js',
    'tutorial.html',
    'src/main/**/*',
    'assets/**/*',
  ],
  asar: true,
  win: {
    target: ['nsis'],
    icon: 'assets/icon.ico',
    legalTrademarks: `Copyright 2025-${year} salt-fishes`,
    requestedExecutionLevel: 'asInvoker',
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowElevation: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'Wallpaper Screensaver',
    deleteAppDataOnUninstall: true,
    include: 'build/installer.nsh',
    installerLanguages: ['zh_CN'],
    language: '2052',
    runAfterFinish: false,
    artifactName: 'WallpaperScreensaver-Setup-${version}.${ext}',
  },
};
