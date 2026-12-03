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
  clockPreset: 'frosted',    // 预设主题：swiss/poster/type/noir/paper/ink/frosted/solar
  clockAlign: 'center',      // 文本对齐：left/center/right
  clockFontSize: 116,        // 时钟字号
  clockColor: '#FAFAF8',    // 时钟颜色
  clockFormat: '24h',       // 12h/24h
  showSeconds: true,        // 显示秒数
  clockFont: 'system',      // 字体：system/serif/mono/elegant/condensed
  clockPosition: { x: 0.5, y: 0.5 }, // 时钟位置（0~1）
  glassBlur: 28,            // 毛玻璃模糊强度 (0-50)
  glassOpacity: 8,          // 毛玻璃背景透明度 (0-30)
  glassRadius: 28,          // 毛玻璃圆角 (0-48)
  autoColor: false,         // 智能配色：根据壁纸亮度自动调整时钟颜色
  performanceMode: false,   // 性能模式：关闭毛玻璃、光晕与 Ken Burns

  // 主题微调（4.0 新增）
  typeWeight: 300,          // 活字：时间字重
  typeTracking: -2,         // 活字：时间字距 (px)
  typeRule: true,           // 活字：日期分隔线
  solarWarmth: 60,          // 日落：暖色强度 (0-100)
  solarGlow: 50,            // 日落：柔光强度 (0-100)
  themeMigratedTo4: false,  // 4.0 一次性主题迁移提示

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
];

// 4.0 保留的 8 个主题；旧主题 ID 不做别名，统一回退到 frosted。
const VALID_CLOCK_PRESETS = ['swiss', 'poster', 'type', 'noir', 'paper', 'ink', 'frosted', 'solar'];
const DEFAULT_CLOCK_PRESET = 'frosted';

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

  // 3.x 的主题 ID 在 4.0 中已移除：回退到默认主题，并记录一次性提示。
  if (!VALID_CLOCK_PRESETS.includes(store.get('clockPreset'))) {
    store.set('clockPreset', DEFAULT_CLOCK_PRESET);
    store.set('themeMigratedTo4', true);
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
