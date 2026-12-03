const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,

  // 用户活动通知（屏保窗口中鼠标移动/键盘输入时调用）
  sendUserActivity: () => {
    ipcRenderer.send('user-activity');
  },

  // 窗口控制
  windowMinimize: () => ipcRenderer.send('window:minimize'),

  // 配置管理
  config: {
    get: () => ipcRenderer.invoke('config:get'),
    set: (key, value) => ipcRenderer.invoke('config:set', key, value),
    setMany: (obj) => ipcRenderer.invoke('config:setMany', obj),
    onChange: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on('config:changed', listener);
      return () => ipcRenderer.removeListener('config:changed', listener);
    },
  },

  // 对话框
  dialog: {
    openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
    openImages: () => ipcRenderer.invoke('dialog:openImages'),
    openVideos: () => ipcRenderer.invoke('dialog:openVideos'),
  },

  // 壁纸文件扫描（返回带 src 的列表，src 使用 wallpaper:// 协议）
  wallpaper: {
    scan: () => ipcRenderer.invoke('wallpaper:scan'),
  },

  // 获取应用版本号
  getVersion: () => ipcRenderer.invoke('app:getVersion'),

  // 检查 GitHub Releases 是否有新版本
  checkUpdate: () => ipcRenderer.invoke('app:checkUpdate'),

  // 打开本项目 GitHub 页面
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),

  // 获取屏幕尺寸
  getScreenSize: () => ipcRenderer.invoke('screen:getSize'),

  // 全屏预览屏保
  startPreview: () => ipcRenderer.invoke('preview:start'),
});
