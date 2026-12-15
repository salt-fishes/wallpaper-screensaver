import { currentWindow } from 'mygo-runtime';
import { Desktop, events } from '../mygo';

/**
 * Thin adapter over the generated MyGo client so the React components keep
 * their existing call shapes without any Electron preload bridge.
 */
export const desktop = {
  sendUserActivity: () => {
    Desktop.userActivity().catch(() => {});
  },

  windowMinimize: () => currentWindow.minimize(),
  windowClose: () => currentWindow.close(),

  config: {
    get: () => Desktop.getConfig(),
    set: (key, value) => Desktop.setConfig(key, value),
    setMany: (obj) => Desktop.setConfigs(obj),
    onChange: (callback) => events.configChanged.on(callback),
  },

  dialog: {
    openFolder: () => Desktop.openFolder(),
    openImages: () => Desktop.openImages(),
    openVideos: () => Desktop.openVideos(),
  },

  wallpaper: {
    scan: () => Desktop.scanWallpaper(),
  },

  getVersion: () => Desktop.getVersion(),
  checkUpdate: () => Desktop.checkUpdate(),
  openExternal: (url) => Desktop.openExternal(url),
  getScreenSize: () => Desktop.getScreenSize(),
  startPreview: () => Desktop.startPreview(),
};
