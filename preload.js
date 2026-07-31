const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,

  // 监听屏保事件
  onScreensaverEvent: (callback) => {
    ipcRenderer.on('screensaver-event', (_event, eventName, data) => {
      callback(eventName, data);
    });
  },

  // 打开设置窗口
  openSettings: () => {
    ipcRenderer.send('open-settings');
  },

  // 关闭屏保窗口
  closeScreensaver: () => {
    ipcRenderer.send('close-screensaver');
  },

  // 立即预览
  startPreview: () => {
    ipcRenderer.send('start-preview');
  },

  // 用户活动通知（屏保窗口中鼠标移动/键盘输入时调用）
  sendUserActivity: () => {
    ipcRenderer.send('user-activity');
  },

  // 窗口控制
  windowMinimize: () => ipcRenderer.send('window:minimize'),

  // 监听用户活动事件
  onUserActivity: (callback) => {
    ipcRenderer.on('user-activity', (_event) => callback());
  },

  // 配置管理
  config: {
    get: () => ipcRenderer.invoke('config:get'),
    set: (key, value) => ipcRenderer.invoke('config:set', key, value),
    setMany: (obj) => ipcRenderer.invoke('config:setMany', obj),
    onChange: (callback) => ipcRenderer.on('config:changed', (event, data) => callback(data)),
  },

  // 对话框
  dialog: {
    openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
    openImages: () => ipcRenderer.invoke('dialog:openImages'),
    openVideos: () => ipcRenderer.invoke('dialog:openVideos'),
  },

  // 壁纸文件扫描
  wallpaper: {
    scan: () => ipcRenderer.invoke('wallpaper:scan'),
  },

  // 应用更新通知
  onAppUpdated: (callback) => {
    ipcRenderer.on('app:updated', (_event, data) => callback(data));
  },

  // 获取应用版本号
  getVersion: () => ipcRenderer.invoke('app:getVersion'),

  // 获取屏幕尺寸
  getScreenSize: () => ipcRenderer.invoke('screen:getSize'),
});
