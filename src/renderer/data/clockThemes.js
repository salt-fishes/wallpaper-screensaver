// 时钟主题统一定义 — 新增主题只需在此添加一条 + 在 ClockThemes.css 中加一个 .clock-theme-xxx 类
//
// 4.0.1 起主题是「整套构图」：字号、字体、对齐、信息分区都由主题决定，
// 用户只保留位置拖动、主色、内容开关与时间格式。
// layout 只保留位置；visual 只保留主色。
//
// 主题 CSS 使用容器查询单位（cqw），因此缩略图在 1920 舞台上渲染时
// 与真实屏保保持同样的比例与字号。

export const TIERS = [
  { key: 1, label: '极简', hint: '纯排版，低开销' },
  { key: 2, label: '均衡', hint: '纸张/色块，中等开销' },
  { key: 3, label: '华丽', hint: '光晕与轨道动效' },
];

export const CLOCK_THEMES = [
  {
    id: 'orbit',
    name: '轨道',
    desc: '轨道环与星图，等宽标注',
    tier: 3,
    preview: { bg: 'linear-gradient(135deg, #101a2c 0%, #070c16 60%, #03060b 100%)' },
    visual: { clockColor: '#EAF1FF' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: 'ORBIT / 轨道',
      kickerSub: 'ALT 408 KM',
      footer: 'LEO · 51.6° INCLINATION / 7.66 KM·S⁻¹',
    },
    tunables: [],
  },
  {
    id: 'grid',
    name: '网格',
    desc: '瑞士网格，时间与信息分栏',
    tier: 1,
    preview: { bg: 'linear-gradient(135deg, #233447 0%, #101c2a 58%, #070c12 100%)' },
    visual: { clockColor: '#F4F1EA' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: 'ZEIT / EDITION',
      kickerSub: 'ZÜRICH · 47.3769° N / 8.5417° E',
      footer: 'SWISS GRID / WALLPAPER SCREENSAVER',
    },
    tunables: [],
  },
  {
    id: 'cinema',
    name: '片头',
    desc: '红字片头，片尾字幕式排布',
    tier: 2,
    preview: { bg: 'linear-gradient(135deg, #2a0d16 0%, #12060a 54%, #050304 100%)' },
    visual: { clockColor: '#D33A2C' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: '现在',
      kickerSub: 'NOW',
      label: '本地时间',
      labelSub: 'LOCAL TIME',
      footer: 'A WALLPAPER SCREENSAVER / LOCAL TIME · 24H',
    },
    tunables: [],
  },
  {
    id: 'horizon',
    name: '地平线',
    desc: '太阳圆盘，地平线与竖排日期',
    tier: 3,
    preview: { bg: 'linear-gradient(135deg, #7a3a2a 0%, #c46a45 44%, #2a1216 100%)' },
    visual: { clockColor: '#FFF3E2' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: 'SUNSET · LOCAL TIME',
      footer: 'HORIZON / 31.2304° N · 121.4737° E',
    },
    tunables: [],
  },
  {
    id: 'riso',
    name: '孔版',
    desc: '双色套印，错位与网点',
    tier: 2,
    preview: { bg: 'linear-gradient(135deg, #2a1b2e 0%, #4a2038 46%, #173a86 100%)' },
    visual: { clockColor: '#F4EAD8' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: 'RISOGRAPH / EDITION 02',
      footer: 'TWO INKS / OVERPRINT / 2026',
    },
    tunables: [],
  },
  {
    id: 'specimen',
    name: '字范',
    desc: '字体样本，基线网格与批注',
    tier: 1,
    preview: { bg: 'linear-gradient(135deg, #3a3832 0%, #26241f 55%, #141311 100%)' },
    visual: { clockColor: '#F2EFE6' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: 'TYPE SPECIMEN / No. 042',
      kickerSub: 'SCALE 1:1',
      footer: 'WALLPAPER SCREENSAVER — SPECIMEN SHEET',
    },
    tunables: [],
  },
  {
    id: 'herbarium',
    name: '标本',
    desc: '植物标本，椭圆墨线与植物线稿',
    tier: 2,
    preview: { bg: 'linear-gradient(135deg, #3c4434 0%, #5c5a44 46%, #1f1d16 100%)' },
    visual: { clockColor: '#F1EBDD' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: 'HERBARIUM / 标本',
      kickerSub: 'FOLIO 027',
      footer: 'COLLECTED IN SHANGHAI · 31.23°N 121.47°E',
    },
    tunables: [],
  },
  {
    id: 'scroll',
    name: '卷轴',
    desc: '立轴轮廓，竖排日期与印章',
    tier: 2,
    preview: { bg: 'linear-gradient(135deg, #3d2c20 0%, #241a14 54%, #120d0a 100%)' },
    visual: { clockColor: '#F1E7D0' },
    layout: { clockPosition: { x: 0.5, y: 0.5 } },
    labels: {
      kicker: '卷轴 / SCROLL',
      mark: '時',
      footer: '墨 · 纸 · 印',
    },
    tunables: [],
  },
];

export const THEME_IDS = CLOCK_THEMES.map((t) => t.id);
export const DEFAULT_THEME_ID = 'orbit';

// 3.x / 4.0 旧主题到新构图的对应关系。
const THEME_ALIASES = {
  swiss: 'grid',
  poster: 'riso',
  type: 'specimen',
  noir: 'cinema',
  paper: 'herbarium',
  ink: 'scroll',
  frosted: 'orbit',
  solar: 'horizon',
};

export function normalizeThemeId(themeId) {
  const id = THEME_ALIASES[themeId] || themeId;
  return THEME_IDS.includes(id) ? id : DEFAULT_THEME_ID;
}

export function getTheme(themeId) {
  const id = normalizeThemeId(themeId);
  return CLOCK_THEMES.find((t) => t.id === id) || CLOCK_THEMES.find((t) => t.id === DEFAULT_THEME_ID);
}

// 获取主题的微调项；可按分组过滤（type / color / panel）
export function getThemeTunables(themeId, group) {
  const theme = getTheme(themeId);
  if (!theme) return [];
  if (!group) return theme.tunables || [];
  return (theme.tunables || []).filter((t) => t.group === group);
}

// 主题皮肤默认值：切换主题时应用主色与主题微调。
export function getThemeVisualDefaults(themeId) {
  const theme = getTheme(themeId);
  if (!theme) return { clockPreset: DEFAULT_THEME_ID };
  const values = { clockPreset: theme.id, ...theme.visual };
  (theme.tunables || []).forEach((t) => {
    values[t.key] = t.default;
  });
  return values;
}

// 主题推荐布局：新主题只保留整体位置，构图由 CSS 固定。
export function getThemeLayoutDefaults(themeId) {
  const theme = getTheme(themeId);
  if (!theme) return {};
  return { clockPosition: { ...theme.layout.clockPosition } };
}

// 完整默认值（皮肤 + 布局），用于“恢复当前主题默认”和切换主题。
export function getThemeDefaults(themeId) {
  const theme = getTheme(themeId);
  if (!theme) return {};
  return { ...getThemeVisualDefaults(theme.id), ...getThemeLayoutDefaults(theme.id) };
}

/**
 * 计算时钟容器的 className 与定位样式。
 * 构图完全由主题 CSS 决定，这里只负责主题类、位置和主色。
 * 返回: { themeClass, containerStyle, textStyle }
 */
export function getClockStyle(config) {
  const theme = getTheme(config?.clockPreset);
  const pos = config?.clockPosition || theme.layout.clockPosition;
  const color = config?.clockColor || theme.visual.clockColor;

  const themeClass = `clock-theme-${theme.id}`;

  const containerStyle = {
    left: `${pos.x * 100}%`,
    top: `${pos.y * 100}%`,
    transform: 'translate(-50%, -50%)',
    '--text-color': color,
  };

  // 预留主题微调项：当前版本全部主题都没有微调项。
  (theme.tunables || []).forEach((t) => {
    const val = config?.[t.key] ?? t.default;
    if (!t.cssVar) return;
    if (t.type === 'toggle') {
      containerStyle[t.cssVar] = val ? '1' : '0';
    } else if (t.unit) {
      const unit = t.cssUnit ?? t.unit;
      containerStyle[t.cssVar] = `${val}${unit}`;
    } else {
      containerStyle[t.cssVar] = `${val}`;
    }
  });

  return {
    themeClass,
    containerStyle,
    textStyle: { color },
  };
}
