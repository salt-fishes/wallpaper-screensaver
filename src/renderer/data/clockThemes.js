// 时钟主题统一定义 — 新增主题只需在此添加一条 + 在 CSS 中加一个 .clock-theme-xxx 类
// 架构：主题定义（visual 皮肤 + layout 布局）→ getClockStyle() → ScreensaverView + 预览共用
//
// 4.0 起主题分成 visual / layout 两组默认值：
//   visual  — 字体、颜色、玻璃/面板参数、主题微调；切主题时应用
//   layout  — 对齐、字号、位置；“应用推荐布局”时才应用
// 这样用户调好的排版和位置不会在换主题时被覆盖。

export const TIERS = [
  { key: 1, label: '极简', hint: '无背景，纯排版' },
  { key: 2, label: '均衡', hint: '实底面板，低开销' },
  { key: 3, label: '华丽', hint: '毛玻璃与光晕' },
];

export const CLOCK_THEMES = [
  // ═══════════════════════════════════════════
  //  极简 · 无背景
  // ═══════════════════════════════════════════
  {
    id: 'swiss',
    name: '瑞士',
    desc: '国际主义网格，极细无衬线',
    tier: 1,
    supportsGlass: false,
    preview: { bg: 'linear-gradient(135deg, #3a3f46 0%, #1b1e24 60%, #0e1013 100%)' },
    visual: { clockFont: 'system', clockColor: '#FFFFFF', glassBlur: 0, glassOpacity: 0, glassRadius: 0 },
    layout: { clockAlign: 'left', clockFontSize: 88, clockPosition: { x: 0.06, y: 0.12 } },
    tunables: [
      { key: 'swissWeight', cssVar: '--t-weight', group: 'type', label: '字重', type: 'select', default: 200,
        options: [{ value: 200, label: '极细' }, { value: 300, label: '细' }, { value: 400, label: '常规' }, { value: 500, label: '中等' }] },
      { key: 'swissSpacing', cssVar: '--t-spacing', group: 'type', label: '日期字间距', type: 'range', min: 0, max: 15, default: 4, unit: 'px' },
    ],
  },
  {
    id: 'poster',
    name: '海报',
    desc: '超大致密字，编辑海报感',
    tier: 1,
    supportsGlass: false,
    preview: { bg: 'linear-gradient(135deg, #3a2413 0%, #241009 55%, #120806 100%)' },
    visual: { clockFont: 'condensed', clockColor: '#FFFFFF', glassBlur: 0, glassOpacity: 0, glassRadius: 0 },
    layout: { clockAlign: 'center', clockFontSize: 180, clockPosition: { x: 0.5, y: 0.5 } },
    tunables: [
      { key: 'posterCondense', cssVar: '--t-condense', group: 'type', label: '紧凑度', type: 'range', min: 70, max: 100, default: 85 },
    ],
  },
  {
    id: 'type',
    name: '活字',
    desc: '大字号细体，宽字距日期',
    tier: 1,
    supportsGlass: false,
    preview: { bg: 'linear-gradient(135deg, #2c3138 0%, #191d22 65%, #101318 100%)' },
    visual: { clockFont: 'system', clockColor: '#F4F1EA', glassBlur: 0, glassOpacity: 0, glassRadius: 0 },
    layout: { clockAlign: 'center', clockFontSize: 156, clockPosition: { x: 0.5, y: 0.5 } },
    tunables: [
      { key: 'typeWeight', cssVar: '--t-weight', group: 'type', label: '时间字重', type: 'select', default: 300,
        options: [{ value: 200, label: '极细' }, { value: 300, label: '细' }, { value: 400, label: '常规' }] },
      { key: 'typeTracking', cssVar: '--t-tracking', group: 'type', label: '时间字距', type: 'range', min: -8, max: 4, default: -2, unit: 'px' },
      { key: 'typeRule', cssVar: '--t-rule', group: 'type', label: '日期分隔线', type: 'toggle', default: true },
    ],
  },

  // ═══════════════════════════════════════════
  //  均衡 · 实底 / 半透明面板
  // ═══════════════════════════════════════════
  {
    id: 'noir',
    name: '黑色电影',
    desc: '黑色底栏，电影字幕感',
    tier: 2,
    supportsGlass: false,
    preview: { bg: 'linear-gradient(135deg, #1a1a1a 0%, #0b0b0b 70%, #050505 100%)' },
    visual: { clockFont: 'elegant', clockColor: '#F0EDE5', glassBlur: 0, glassOpacity: 0, glassRadius: 4 },
    layout: { clockAlign: 'left', clockFontSize: 84, clockPosition: { x: 0.06, y: 0.9 } },
    tunables: [
      { key: 'noirOpacity', cssVar: '--t-bg-opacity', group: 'panel', label: '底栏不透明度', type: 'range', min: 40, max: 95, default: 75, unit: '%', cssUnit: '' },
    ],
  },
  {
    id: 'paper',
    name: '羊皮纸',
    desc: '温暖纸面，古典衬线',
    tier: 2,
    supportsGlass: false,
    preview: { bg: 'linear-gradient(135deg, #5a4a33 0%, #352a1c 60%, #221a10 100%)' },
    visual: { clockFont: 'serif', clockColor: '#3A2A1A', glassBlur: 0, glassOpacity: 0, glassRadius: 8 },
    layout: { clockAlign: 'left', clockFontSize: 78, clockPosition: { x: 0.08, y: 0.85 } },
    tunables: [
      { key: 'paperTone', cssVar: '--t-bg', group: 'color', label: '纸张色调', type: 'select', default: '#F5E6C8',
        options: [{ value: '#F5E6C8', label: '米黄' }, { value: '#E8D5B0', label: '陈旧' }, { value: '#FAFAF5', label: '雪白' }] },
    ],
  },
  {
    id: 'ink',
    name: '水墨',
    desc: '半透明深色，书法衬线',
    tier: 2,
    supportsGlass: false,
    preview: { bg: 'linear-gradient(135deg, #262b36 0%, #171b24 60%, #0e1118 100%)' },
    visual: { clockFont: 'elegant', clockColor: '#F5F0E8', glassBlur: 0, glassOpacity: 0, glassRadius: 12 },
    layout: { clockAlign: 'center', clockFontSize: 92, clockPosition: { x: 0.5, y: 0.5 } },
    tunables: [
      { key: 'inkOpacity', cssVar: '--t-bg-opacity', group: 'panel', label: '底栏不透明度', type: 'range', min: 30, max: 80, default: 50, unit: '%', cssUnit: '' },
    ],
  },

  // ═══════════════════════════════════════════
  //  华丽 · 毛玻璃 / 光晕
  // ═══════════════════════════════════════════
  {
    id: 'frosted',
    name: '磨砂',
    desc: '经典毛玻璃，柔和圆角',
    tier: 3,
    supportsGlass: true,
    preview: { bg: 'linear-gradient(135deg, #1d2b3a 0%, #12202e 55%, #0a141d 100%)' },
    visual: { clockFont: 'system', clockColor: '#FAFAF8', glassBlur: 28, glassOpacity: 8, glassRadius: 28 },
    layout: { clockAlign: 'center', clockFontSize: 116, clockPosition: { x: 0.5, y: 0.5 } },
    tunables: [],
  },
  {
    id: 'solar',
    name: '日落',
    desc: '暖色渐变，落日柔光',
    tier: 3,
    supportsGlass: true,
    preview: { bg: 'linear-gradient(135deg, #4a2430 0%, #6b3a28 52%, #241018 100%)' },
    visual: { clockFont: 'serif', clockColor: '#FFF4E6', glassBlur: 22, glassOpacity: 14, glassRadius: 32 },
    layout: { clockAlign: 'right', clockFontSize: 92, clockPosition: { x: 0.9, y: 0.82 } },
    tunables: [
      { key: 'solarWarmth', cssVar: '--t-warmth', group: 'color', label: '暖色强度', type: 'range', min: 0, max: 100, default: 60 },
      { key: 'solarGlow', cssVar: '--t-glow', group: 'panel', label: '柔光强度', type: 'range', min: 0, max: 100, default: 50 },
    ],
  },
];

export const THEME_IDS = CLOCK_THEMES.map((t) => t.id);
export const DEFAULT_THEME_ID = 'frosted';

export function normalizeThemeId(themeId) {
  return THEME_IDS.includes(themeId) ? themeId : DEFAULT_THEME_ID;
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

// 主题皮肤默认值：切换主题时只应用这些键，保留用户的排版和位置
export function getThemeVisualDefaults(themeId) {
  const theme = getTheme(themeId);
  if (!theme) return { clockPreset: DEFAULT_THEME_ID };
  const values = { clockPreset: theme.id, ...theme.visual };
  (theme.tunables || []).forEach((t) => {
    values[t.key] = t.default;
  });
  return values;
}

// 主题推荐布局：字号、对齐、位置
export function getThemeLayoutDefaults(themeId) {
  const theme = getTheme(themeId);
  if (!theme) return {};
  return { ...theme.layout };
}

// 完整默认值（皮肤 + 布局），用于“恢复当前主题默认”
export function getThemeDefaults(themeId) {
  const theme = getTheme(themeId);
  if (!theme) return {};
  return { ...getThemeVisualDefaults(theme.id), ...getThemeLayoutDefaults(theme.id) };
}

/**
 * 计算时钟的 className 和 style — ScreensaverView 和设置预览共用
 * 返回: { themeClass, fontClass, alignClass, containerStyle, textStyle }
 */
export function getClockStyle(config) {
  const theme = getTheme(config?.clockPreset);
  const themeId = theme.id;

  const align = config?.clockAlign || theme.layout.clockAlign;
  const pos = config?.clockPosition || theme.layout.clockPosition;
  const fontId = config?.clockFont || theme.visual.clockFont;

  const themeClass = `clock-theme-${themeId}`;
  const fontClass = fontId && fontId !== 'system' ? `font-${fontId}` : '';
  const alignClass = `clock-align-${align}`;

  // Glass params
  const glassBlur = config?.glassBlur ?? theme.visual.glassBlur ?? 0;
  const glassOpacity = config?.glassOpacity ?? theme.visual.glassOpacity ?? 0;
  const glassRadius = config?.glassRadius ?? theme.visual.glassRadius ?? 0;
  const glassAlpha = glassOpacity / 100;

  const alignTransform = align === 'left' ? 'translate(0, -50%)'
    : align === 'right' ? 'translate(-100%, -50%)'
    : 'translate(-50%, -50%)';

  const containerStyle = {
    left: `${pos.x * 100}%`,
    top: `${pos.y * 100}%`,
    transform: alignTransform,
    borderRadius: `${glassRadius}px`,
    '--glass-blur': `${glassBlur}px`,
    '--glass-bg': `rgba(255, 255, 255, ${glassAlpha})`,
    '--glass-bg-1': `rgba(255, 255, 255, ${Math.min(1, glassAlpha * 1.5)})`,
    '--glass-bg-2': `rgba(255, 255, 255, ${glassAlpha * 0.5})`,
    '--glass-bg-3': `rgba(255, 255, 255, ${Math.min(1, glassAlpha * 1.25)})`,
    '--glass-bg-4': `rgba(255, 255, 255, ${glassAlpha * 0.25})`,
    '--glass-radius': `${glassRadius}px`,
  };

  // 应用主题微调项为 CSS 变量
  (theme.tunables || []).forEach((t) => {
    const val = config?.[t.key] ?? t.default;
    if (!t.cssVar) return;
    if (t.type === 'toggle') {
      containerStyle[t.cssVar] = val ? '1' : '0';
    } else if (t.unit) {
      // cssUnit 用于区分“显示单位”和“CSS 单位”：例如不透明度显示 75%，
      // 但 CSS 里是 calc(75 / 100)，变量本身必须是无单位数值。
      const unit = t.cssUnit ?? t.unit;
      containerStyle[t.cssVar] = `${val}${unit}`;
    } else {
      containerStyle[t.cssVar] = `${val}`;
    }
  });

  const textStyle = {
    fontSize: `${config?.clockFontSize || theme.layout.clockFontSize}px`,
    color: config?.clockColor || theme.visual.clockColor,
  };

  containerStyle['--text-color'] = config?.clockColor || theme.visual.clockColor;

  return { themeClass, fontClass, alignClass, containerStyle, textStyle };
}
