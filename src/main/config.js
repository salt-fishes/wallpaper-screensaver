const defaultConfig = {
  // 壁纸源
  wallpaperPath: '',        // 本地壁纸文件夹路径
  extraImages: [],          // 单独添加的图片文件路径
  extraVideos: [],          // 单独添加的视频文件路径

  // 闲置触发
  idleMinutes: 5,           // 闲置触发时间（分钟）
  idleSeconds: 0,           // 闲置触发时间（秒）
  skipIfFullscreen: true,   // 其他应用全屏时不触发屏保

  // 视频设置
  videoBehavior: 'loop',    // 视频播放完毕行为：loop/switch
  volume: 0,                // 视频音量 (0-100)

  // 壁纸展示
  switchInterval: 30,       // 图片切换间隔（秒）
  transitionEffect: 'fade', // 过渡动画：fade/zoom/slide/blur
  imageFit: 'cover',        // 缩放模式：cover/contain/stretch
  wallpaperFilter: 'none',  // 滤镜：none/dim/blur/grayscale/sepia/saturate/contrast/cool/warm/invert/vignette
  filterIntensity: 30,      // 滤镜强度 (0-100)
  kenBurns: true,           // Ken Burns 效果：缓慢平移缩放
  kenBurnsSpeed: 45,        // Ken Burns 动画幅度 (10-100，数值越大效果越明显)

  // 时钟样式
  showTime: true,            // 显示时间数字
  showDate: true,            // 显示日期
  clockPreset: 'orbit',      // 主题：orbit/grid/cinema/horizon/riso/specimen/herbarium/scroll
  clockColor: '#EAF1FF',     // 主色（时间颜色）
  clockFormat: '24h',        // 12h/24h
  showSeconds: true,         // 显示秒数
  clockPosition: { x: 0.5, y: 0.5 }, // 整套构图位置（0~1）
  autoColor: false,          // 智能配色：根据背景亮度自动调整时钟颜色
  performanceMode: false,    // 性能模式：关闭主题动效与 Ken Burns

  // 主题数据迁移（4.0 构图重做）
  themeSchema: 1,
  themeMigratedTo4: false,   // 4.0 一次性主题迁移提示

  // 信息展示
  showWeather: false,       // 显示天气
  showLunar: false,         // 显示农历/节日
  showQuote: false,         // 显示座右铭
  customQuotes: [],         // 自定义名言列表（优先于在线名言）
  showBattery: false,       // 显示电池状态
  showCountdown: false,     // 显示倒计时
  countdowns: [],           // 倒计时事件列表 [{ name, date, color }]

  // 通用
  autoStart: false,         // 开机自启
  firstRun: true,           // 首次启动标记
};

// 旧版本遗留的配置键，启动时清理，避免配置文件长期积累无效字段。
const STALE_KEYS = [
  'clockStyle',
  'clockAlign',
  'clockFont',
  'clockFontSize',
  'glassBlur',
  'glassOpacity',
  'glassRadius',
  'showClock',
  'showAudioVisualizer',
  'lastVersion',
  // 4.0 移除的主题专属微调键
  'monoAccent',
  'monoBorder',
  'outlineWidth',
  'outlineGlow',
  'brutBorderW',
  'brutBorderC',
  'auroraSpeed',
  'neonColor',
  'neonIntensity',
  'liquidSheen',
  'swissWeight',
  'swissSpacing',
  'posterCondense',
  'typeWeight',
  'typeTracking',
  'typeRule',
  'noirOpacity',
  'paperTone',
  'inkOpacity',
  'solarWarmth',
  'solarGlow',
];

// 4.0 的 8 套主题；旧主题按构图迁移，未知 ID 回退到 orbit。
const VALID_CLOCK_PRESETS = ['orbit', 'grid', 'cinema', 'horizon', 'riso', 'specimen', 'herbarium', 'scroll'];
const DEFAULT_CLOCK_PRESET = 'orbit';
const THEME_SCHEMA = 2;

const THEME_MIGRATION = {
  swiss: { id: 'grid', color: '#F4F1EA' },
  poster: { id: 'riso', color: '#183C8F' },
  type: { id: 'specimen', color: '#161616' },
  noir: { id: 'cinema', color: '#D33A2C' },
  paper: { id: 'herbarium', color: '#2F3A2A' },
  ink: { id: 'scroll', color: '#1D1A16' },
  frosted: { id: 'orbit', color: '#EAF1FF' },
  solar: { id: 'horizon', color: '#FFF3E2' },
};

const DEFAULT_THEME_COLORS = {
  orbit: '#EAF1FF',
  grid: '#F4F1EA',
  cinema: '#D33A2C',
  horizon: '#FFF3E2',
  riso: '#183C8F',
  specimen: '#161616',
  herbarium: '#2F3A2A',
  scroll: '#1D1A16',
};

let store = null;

async function initConfig() {
  const { default: Store } = await import('electron-store');
  store = new Store({
    name: 'wallpaper-screensaver-config',
    defaults: defaultConfig,
  });
  for (const key of STALE_KEYS) {
    if (store.has(key)) store.delete(key);
  }

  // 4.0 一次性迁移：旧主题映射到新构图，并重置构图相关的旧值。
  if (store.get('themeSchema') !== THEME_SCHEMA) {
    const storedPreset = store.get('clockPreset');
    if (!VALID_CLOCK_PRESETS.includes(storedPreset)) {
      const mapped = THEME_MIGRATION[storedPreset] || {
        id: DEFAULT_CLOCK_PRESET,
        color: DEFAULT_THEME_COLORS[DEFAULT_CLOCK_PRESET],
      };
      store.set('clockPreset', mapped.id);
      store.set('clockColor', mapped.color);
      store.set('clockPosition', { x: 0.5, y: 0.5 });
      store.set('themeMigratedTo4', true);
    }
    store.set('themeSchema', THEME_SCHEMA);
  }

  return store;
}

function getConfig() {
  return store ? store.store : { ...defaultConfig };
}

function setConfig(key, value) {
  if (!store) return { ...defaultConfig };
  store.set(key, value);
  return store.store;
}

function setConfigs(obj) {
  if (!store) return { ...defaultConfig };
  store.set(obj);
  return store.store;
}

function onConfigChange(callback) {
  if (!store) return;
  store.onDidAnyChange((newValue, oldValue) => {
    callback(newValue, oldValue);
  });
}

module.exports = { store, initConfig, getConfig, setConfig, setConfigs, onConfigChange };
