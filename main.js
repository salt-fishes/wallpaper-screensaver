const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  ipcMain,
  nativeImage,
  dialog,
  screen,
  session,
  protocol,
  net,
  powerMonitor,
  shell,
} = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

// 启用 HEVC/H.265 解码支持（使用系统级 Media Foundation 解码器）
app.commandLine.appendSwitch('enable-features', 'PlatformHEVCDecoderSupport');
// 启用高 DPI 支持，确保壁纸全屏显示
app.commandLine.appendSwitch('high-dpi-support', '1');
// 屏保视频需要自动播放；是否静音由配置决定
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.setAppUserModelId('com.wallpaper-screensaver.app');

// 壁纸自定义协议必须在 app ready 之前注册。
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'wallpaper',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

// 崩溃日志写入文件
const crashLogPath = path.join(app.getPath('userData'), 'crash.log');
function writeCrashLog(msg) {
  try {
    const ts = new Date().toISOString();
    fs.appendFileSync(crashLogPath, `[${ts}] ${msg}\n`);
  } catch {}
}

// 监听 GPU 等子进程崩溃
app.on('child-process-gone', (_event, details) => {
  if (details.type === 'GPU' || details.type === 'Utility') {
    const msg = `Child process gone (${details.type}): ${JSON.stringify(details)}`;
    console.error(msg);
    writeCrashLog(msg);
  }
});

// 防止未捕获异常导致崩溃
process.on('uncaughtException', (err) => {
  const msg = 'Uncaught Exception: ' + err.stack;
  console.error(msg);
  writeCrashLog(msg);
});
process.on('unhandledRejection', (err) => {
  const msg = 'Unhandled Rejection: ' + (err?.stack || err);
  console.error(msg);
  writeCrashLog(msg);
});

const { initConfig, getConfig, setConfig, setConfigs, onConfigChange } = require('./src/main/config');
const IdleDetector = require('./src/main/idleDetector');
const { syncAutoLaunch } = require('./src/main/autoLaunch');

// 只允许渲染进程读取用户选择并扫描到的壁纸文件，避免自定义协议变成任意文件读取器。
// 集合在会话内累计，避免多个窗口并发扫描时出现短暂的 403 竞态。
const allowedWallpaperPaths = new Set();

function toWallpaperURL(filePath) {
  return `wallpaper://local/${encodeURIComponent(path.resolve(filePath))}`;
}

const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
};

function registerWallpaperScheme() {
  protocol.handle('wallpaper', async (request) => {
    try {
      const requestUrl = new URL(request.url);
      if (requestUrl.hostname !== 'local') {
        return new Response('Not found', { status: 404 });
      }

      const rawPath = decodeURIComponent(requestUrl.pathname.replace(/^\/+/, ''));
      const filePath = path.resolve(rawPath);
      if (!allowedWallpaperPaths.has(filePath)) {
        return new Response('Forbidden', { status: 403 });
      }

      const fetchHeaders = {};
      const range = request.headers.get('range');
      if (range) fetchHeaders.Range = range;

      const response = await net.fetch(pathToFileURL(filePath).toString(), {
        headers: fetchHeaders,
      });

      const headers = new Headers(response.headers);
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
      headers.set('Accept-Ranges', headers.get('Accept-Ranges') || 'bytes');

      const mime = MIME_TYPES[path.extname(filePath).toLowerCase()];
      if (mime) headers.set('Content-Type', mime);

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    } catch (error) {
      console.error('壁纸协议请求失败:', error.message);
      return new Response('Bad request', { status: 400 });
    }
  });
}

// 防止应用多开
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    windowManager.closeScreensaver();
    windowManager.showSettings();
  });
}

// ========== 窗口管理器 ==========
class WindowManager {
  constructor() {
    this.settingsWindow = null;
    this.screensaverWindows = [];
    this.tutorialWindow = null;
  }

  loadWindowContent(win, windowType) {
    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
      win.loadURL(`http://localhost:5173?window=${windowType}`);
    } else {
      win.loadFile(path.join(__dirname, 'dist', 'index.html'), {
        query: { window: windowType },
      });
    }
  }

  setupRendererRecovery(win, label, reload) {
    let crashCount = 0;
    let lastCrashAt = 0;

    win.webContents.on('render-process-gone', (_event, details) => {
      const now = Date.now();
      if (now - lastCrashAt > 60000) crashCount = 0;
      crashCount += 1;
      lastCrashAt = now;

      writeCrashLog(`${label} renderer gone: ${JSON.stringify(details)} (attempt ${crashCount})`);

      if (crashCount > 3) {
        writeCrashLog(`${label} renderer crashed repeatedly; giving up`);
        if (!win.isDestroyed()) win.destroy();
        return;
      }

      setTimeout(() => {
        if (!win.isDestroyed()) reload();
      }, Math.min(1000 * crashCount, 5000));
    });
  }

  injectWindowType(win, windowType) {
    win.webContents.on('did-finish-load', () => {
      if (win.isDestroyed()) return;
      win.webContents.executeJavaScript(
        `window.__WINDOW_TYPE__ = ${JSON.stringify(windowType)}; document.dispatchEvent(new Event("window-type-ready"));`
      );
    });
  }

  showSettings() {
    if (this.settingsWindow && !this.settingsWindow.isDestroyed()) {
      this.settingsWindow.show();
      this.settingsWindow.focus();
      return;
    }

    // 920×760 是设计尺寸；小屏 / 高 DPI 时按工作区收缩，避免窗口超出屏幕。
    const workArea = screen.getPrimaryDisplay().workAreaSize;
    const width = Math.min(920, Math.max(720, workArea.width - 40));
    const height = Math.min(760, Math.max(540, workArea.height - 40));

    this.settingsWindow = new BrowserWindow({
      width,
      height,
      minWidth: 720,
      minHeight: 540,
      title: '壁纸屏保设置',
      frame: false,
      titleBarStyle: 'hidden',
      backgroundColor: '#f5f5f7',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    this.loadWindowContent(this.settingsWindow, 'settings');
    this.setupRendererRecovery(this.settingsWindow, 'Settings', () =>
      this.loadWindowContent(this.settingsWindow, 'settings')
    );
    this.injectWindowType(this.settingsWindow, 'settings');

    // 关闭时隐藏而非销毁
    this.settingsWindow.on('close', (e) => {
      if (!app.isQuitting) {
        e.preventDefault();
        this.settingsWindow.hide();
      }
    });

    this.settingsWindow.on('closed', () => {
      this.settingsWindow = null;
    });
  }

  createScreensaverWindow(display) {
    const { x, y, width, height } = display.bounds;
    const win = new BrowserWindow({
      x,
      y,
      width,
      height,
      frame: false,
      skipTaskbar: true,
      show: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: true,
      alwaysOnTop: true,
      backgroundColor: '#000000',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
      },
    });

    this.screensaverWindows.push(win);

    win.setMenuBarVisibility(false);
    win.setAlwaysOnTop(true, 'screen-saver');

    // 先设置全屏再显示，确保任务栏被隐藏。
    win.setFullScreen(true);
    win.show();

    this.loadWindowContent(win, 'screensaver');
    this.setupRendererRecovery(win, `Screensaver[${display.id}]`, () =>
      this.loadWindowContent(win, 'screensaver')
    );
    this.injectWindowType(win, 'screensaver');

    win.on('closed', () => {
      this.screensaverWindows = this.screensaverWindows.filter((w) => w !== win);
      if (this.screensaverWindows.length === 0) {
        idleDetector.resetScreensaverActive();
      }
    });

    return win;
  }

  showScreensaver() {
    const alive = this.screensaverWindows.filter((win) => !win.isDestroyed());
    if (alive.length > 0) {
      for (const win of alive) {
        win.show();
        win.setAlwaysOnTop(true, 'screen-saver');
      }
      alive[0].focus();
      return;
    }

    this.screensaverWindows = [];
    const displays = screen.getAllDisplays();
    const primaryId = screen.getPrimaryDisplay().id;

    displays.forEach((display) => {
      this.createScreensaverWindow(display);
    });

    const primaryIndex = displays.findIndex((display) => display.id === primaryId);
    const primaryWindow = this.screensaverWindows[primaryIndex >= 0 ? primaryIndex : 0];
    if (primaryWindow && !primaryWindow.isDestroyed()) {
      primaryWindow.focus();
    }
  }

  closeScreensaver() {
    for (const win of [...this.screensaverWindows]) {
      if (!win.isDestroyed()) win.close();
    }
  }

  showTutorial() {
    if (this.tutorialWindow && !this.tutorialWindow.isDestroyed()) {
      this.tutorialWindow.show();
      this.tutorialWindow.focus();
      return;
    }

    this.tutorialWindow = new BrowserWindow({
      width: 760,
      height: 800,
      title: '新手教程',
      autoHideMenuBar: true,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    this.tutorialWindow.loadFile(path.join(__dirname, 'tutorial.html'));

    this.tutorialWindow.on('closed', () => {
      this.tutorialWindow = null;
    });
  }

  closeAll() {
    if (this.settingsWindow && !this.settingsWindow.isDestroyed()) {
      this.settingsWindow.removeAllListeners('close');
      this.settingsWindow.close();
    }
    this.closeScreensaver();
    if (this.tutorialWindow && !this.tutorialWindow.isDestroyed()) {
      this.tutorialWindow.close();
    }
  }
}

const windowManager = new WindowManager();

// ========== 闲置检测 ==========
const idleDetector = new IdleDetector();

// ========== 配置 IPC ==========
function registerConfigHandlers() {
  ipcMain.handle('config:get', () => getConfig());

  ipcMain.handle('app:getVersion', () => app.getVersion());

  ipcMain.handle('screen:getSize', () => {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.size;
    return { width, height, ratio: width / height };
  });

  // 从设置页直接预览全屏屏保。
  ipcMain.handle('preview:start', () => {
    windowManager.showScreensaver();
    return true;
  });

  ipcMain.handle('config:set', (event, key, value) => setConfig(key, value));

  ipcMain.handle('config:setMany', (event, obj) => setConfigs(obj));

  onConfigChange((newConfig, oldValue) => {
    BrowserWindow.getAllWindows().forEach((win) => {
      if (!win.isDestroyed()) win.webContents.send('config:changed', newConfig);
    });

    if (!oldValue || oldValue.autoStart !== newConfig.autoStart) {
      syncAutoLaunch(newConfig);
      updateTrayMenu();
    }

    if (
      !oldValue ||
      oldValue.idleMinutes !== newConfig.idleMinutes ||
      oldValue.idleSeconds !== newConfig.idleSeconds
    ) {
      idleDetector.setThreshold(newConfig.idleMinutes, newConfig.idleSeconds);
    }

    if (!oldValue || oldValue.skipIfFullscreen !== newConfig.skipIfFullscreen) {
      idleDetector.setSkipIfFullscreen(newConfig.skipIfFullscreen !== false);
    }
  });
}

// ========== 检查更新 IPC ==========
const GITHUB_REPO = 'salt-fishes/wallpaper-screensaver';
const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases`;
const LATEST_RELEASE_URL = `${GITHUB_RELEASES_URL}/latest`;

function parseVersion(value) {
  const match = String(value || '').trim().match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/i);
  if (!match) return null;
  return [
    Number(match[1]),
    Number(match[2] || 0),
    Number(match[3] || 0),
  ];
}

function isNewerVersion(candidate, current) {
  const next = parseVersion(candidate);
  const now = parseVersion(current);
  if (!next || !now) return false;

  for (let i = 0; i < 3; i += 1) {
    if (next[i] > now[i]) return true;
    if (next[i] < now[i]) return false;
  }
  return false;
}

// 不调用 GitHub API：/releases/latest 会 302 到 /releases/tag/vX，
// 不受匿名 API 每小时 60 次的限流影响。
function fetchLatestReleaseVersion(currentVersion) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;

    const request = net.request({
      url: LATEST_RELEASE_URL,
      redirect: 'manual',
      headers: {
        'User-Agent': `WallpaperScreensaver/${currentVersion}`,
      },
    });

    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      try {
        request.abort();
      } catch {
        // 请求可能已经结束。
      }
      callback(value);
    };

    timer = setTimeout(() => {
      const error = new Error('请求超时');
      error.name = 'TimeoutError';
      finish(reject, error);
    }, 10000);

    request.on('redirect', (_statusCode, _method, redirectUrl) => {
      const match = String(redirectUrl).match(/\/releases\/tag\/([^/?#]+)/);
      if (!match) {
        finish(resolve, { latestVersion: null, releaseUrl: GITHUB_RELEASES_URL });
        return;
      }

      finish(resolve, {
        latestVersion: decodeURIComponent(match[1]).replace(/^v/i, ''),
        releaseUrl: redirectUrl,
      });
    });

    request.on('response', (response) => {
      if (response.statusCode === 404) {
        finish(resolve, { latestVersion: null, releaseUrl: GITHUB_RELEASES_URL });
        return;
      }
      finish(reject, new Error(`GitHub 返回 ${response.statusCode}`));
    });

    request.on('error', (error) => {
      finish(reject, error);
    });

    request.end();
  });
}

function registerUpdateHandlers() {
  ipcMain.handle('app:checkUpdate', async () => {
    const currentVersion = app.getVersion();

    try {
      const release = await fetchLatestReleaseVersion(currentVersion);
      if (!release.latestVersion || !parseVersion(release.latestVersion)) {
        return {
          ok: true,
          currentVersion,
          latestVersion: null,
          hasUpdate: false,
          releaseUrl: release.releaseUrl || GITHUB_RELEASES_URL,
        };
      }

      return {
        ok: true,
        currentVersion,
        latestVersion: release.latestVersion,
        hasUpdate: isNewerVersion(release.latestVersion, currentVersion),
        releaseUrl: release.releaseUrl || GITHUB_RELEASES_URL,
      };
    } catch (error) {
      const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      return {
        ok: false,
        currentVersion,
        error: timedOut ? '请求超时，请检查网络' : '无法连接 GitHub',
      };
    }
  });

  // 只允许打开本项目的 GitHub 地址，避免渲染进程引导到任意站点。
  ipcMain.handle('app:openExternal', async (_event, url) => {
    if (typeof url !== 'string') return false;

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return false;
    }

    const isRepoUrl = parsed.pathname === `/${GITHUB_REPO}` ||
      parsed.pathname.startsWith(`/${GITHUB_REPO}/`);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' || !isRepoUrl) {
      return false;
    }

    try {
      await shell.openExternal(parsed.toString());
      return true;
    } catch {
      return false;
    }
  });
}

// ========== 窗口控制 IPC ==========
function registerWindowHandlers() {
  ipcMain.on('user-activity', () => {
    windowManager.closeScreensaver();
  });

  ipcMain.on('window:minimize', () => {
    const win = BrowserWindow.getFocusedWindow();
    if (win) win.minimize();
  });
}

// ========== 对话框 IPC ==========
function registerDialogHandlers() {
  ipcMain.handle('dialog:openFolder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle('dialog:openImages', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '图片', extensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp'] }],
    });
    if (result.canceled) return [];
    return result.filePaths;
  });

  ipcMain.handle('dialog:openVideos', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '视频', extensions: ['mp4', 'webm', 'mkv', 'avi', 'hevc', 'h265', 'mov'] }],
    });
    if (result.canceled) return [];
    return result.filePaths;
  });
}

// ========== 壁纸文件扫描 IPC ==========
function registerWallpaperHandlers() {
  const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.bmp']);
  const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mkv', '.avi', '.hevc', '.h265', '.mov']);
  const MAX_FILES = 5000;
  const MAX_DEPTH = 5;

  ipcMain.handle('wallpaper:scan', async () => {
    const config = getConfig();
    const wallpaperPath = config.wallpaperPath;
    const extraImages = config.extraImages || [];
    const extraVideos = config.extraVideos || [];
    const allFiles = [];
    const seenPaths = new Set();

    // 只增不减：多个窗口可能同时扫描，清空会造成短暂的 403 竞态。
    // 集合中的路径都来自用户选择的文件夹/文件，保留旧路径不会扩大权限范围。

    function addFile(filePath, type) {
      const normalized = path.resolve(filePath);
      if (seenPaths.has(normalized)) return;
      if (!fs.existsSync(normalized)) return;
      seenPaths.add(normalized);
      allowedWallpaperPaths.add(normalized);
      allFiles.push({
        name: path.basename(normalized),
        path: normalized,
        type,
        src: toWallpaperURL(normalized),
      });
    }

    async function scanDirectory(dir, depth) {
      if (depth > MAX_DEPTH || allFiles.length >= MAX_FILES) return;

      let entries;
      try {
        entries = await fs.promises.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        if (allFiles.length >= MAX_FILES) return;
        if (entry.name.startsWith('.')) continue;

        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await scanDirectory(fullPath, depth + 1);
          continue;
        }
        if (!entry.isFile()) continue;

        const ext = path.extname(entry.name).toLowerCase();
        const type = IMAGE_EXTS.has(ext) ? 'image' : VIDEO_EXTS.has(ext) ? 'video' : null;
        if (type) addFile(fullPath, type);
      }
    }

    if (wallpaperPath) {
      await scanDirectory(wallpaperPath, 0);
    }

    for (const imgPath of extraImages) {
      addFile(imgPath, 'image');
    }

    for (const vidPath of extraVideos) {
      addFile(vidPath, 'video');
    }

    return allFiles;
  });
}

// ========== 系统托盘 ==========
let tray = null;

function createTray() {
  try {
    const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
    const trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      tray = new Tray(nativeImage.createEmpty());
    } else {
      tray = new Tray(trayIcon.resize({ width: 16, height: 16 }));
    }
    tray.setToolTip('壁纸屏保');

    updateTrayMenu();

    tray.on('double-click', () => {
      windowManager.showSettings();
    });
  } catch (err) {
    console.error('创建托盘失败:', err);
  }
}

function updateTrayMenu() {
  if (!tray) return;
  const config = getConfig();
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '设置',
      click: () => windowManager.showSettings(),
    },
    {
      label: '立即预览',
      click: () => windowManager.showScreensaver(),
    },
    {
      label: '新手教程',
      click: () => windowManager.showTutorial(),
    },
    {
      type: 'separator',
    },
    {
      label: '开机自启',
      type: 'checkbox',
      checked: config.autoStart,
      click: (menuItem) => {
        setConfig('autoStart', menuItem.checked);
      },
    },
    {
      type: 'separator',
    },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true;
        windowManager.closeAll();
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

// ========== 应用生命周期 ==========
app.whenReady().then(async () => {
  await initConfig();

  registerWallpaperScheme();

  // 本应用不需要摄像头、麦克风、通知等权限，默认全部拒绝。
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });
  session.defaultSession.setPermissionCheckHandler(() => false);

  registerConfigHandlers();
  registerUpdateHandlers();
  registerWindowHandlers();
  registerDialogHandlers();
  registerWallpaperHandlers();
  createTray();
  syncAutoLaunch(getConfig());

  // 启动闲置检测
  const config = getConfig();
  idleDetector.setThreshold(config.idleMinutes, config.idleSeconds);
  idleDetector.setSkipIfFullscreen(config.skipIfFullscreen !== false);
  idleDetector.onIdle = () => windowManager.showScreensaver();
  idleDetector.onActivity = () => windowManager.closeScreensaver();
  idleDetector.start();

  // 休眠/锁屏恢复后，关闭可能残留的屏保窗口。
  powerMonitor.on('resume', () => {
    idleDetector.resetScreensaverActive();
    windowManager.closeScreensaver();
  });
  powerMonitor.on('unlock-screen', () => {
    idleDetector.resetScreensaverActive();
    windowManager.closeScreensaver();
  });

  // 首次启动时自动打开设置窗口（firstRun 由前端 WelcomeDialog 关闭后设为 false）
  if (config.firstRun) {
    windowManager.showSettings();
  }
});

// 所有窗口关闭时不退出应用（托盘常驻）
app.on('window-all-closed', () => {
  // 不退出，保持托盘运行
});

app.on('before-quit', () => {
  app.isQuitting = true;
});
