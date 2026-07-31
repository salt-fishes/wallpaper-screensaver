// 时钟主题统一定义 — 新增主题只需在此添加一条 + 在 CSS 中加一个 .clock-theme-xxx 类
// 架构：主题定义 → getClockStyle() → ScreensaverApp + PreviewBox 共用

export const TIERS = [
  { key: 1, label: '极简', hint: '零 GPU 开销' },
  { key: 2, label: '均衡', hint: '低 GPU 开销' },
  { key: 3, label: '华丽', hint: '高 GPU 开销' },
];

export const CLOCK_THEMES = [
  // ═══════════════════════════════════════════
  //  极简 · 零 GPU（无背景，纯文字/描边）
  // ═══════════════════════════════════════════
  {
    id: 'swiss',
    name: '瑞士',
    desc: '国际主义网格，极细字',
    tier: 1,
    font: 'system',
    defaults: { clockAlign: 'left', clockFont: 'system', clockFontSize: 88, clockColor: '#FFFFFF', clockPosition: { x: 0.06, y: 0.12 }, glassBlur: 0, glassOpacity: 0, glassRadius: 0 },
    tunables: [
      { key: 'swissWeight', cssVar: '--t-weight', label: '字重', type: 'select', default: 200,
        options: [{ value: 200, label: '极细' }, { value: 300, label: '细' }, { value: 400, label: '常规' }, { value: 500, label: '中等' }] },
      { key: 'swissSpacing', cssVar: '--t-spacing', label: '日期字间距', type: 'range', min: 0, max: 15, default: 4, unit: 'px' },
    ],
  },
  {
    id: 'mono',
    name: '终端',
    desc: '等宽字，边框窗口',
    tier: 1,
    font: 'mono',
    defaults: { clockAlign: 'center', clockFont: 'mono', clockFontSize: 96, clockColor: '#00FF66', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 0, glassOpacity: 0, glassRadius: 4 },
    tunables: [
      { key: 'monoAccent', cssVar: '--t-accent', label: '终端色调', type: 'select', default: '#00FF66',
        options: [{ value: '#00FF66', label: '绿色' }, { value: '#FFB000', label: '琥珀' }, { value: '#00DDFF', label: '青色' }, { value: '#FFFFFF', label: '白色' }] },
      { key: 'monoBorder', cssVar: '--t-border', label: '显示边框', type: 'toggle', default: true },
    ],
  },
  {
    id: 'outline',
    name: '描边',
    desc: '镂空文字，穿透壁纸',
    tier: 1,
    font: 'system',
    defaults: { clockAlign: 'center', clockFont: 'system', clockFontSize: 148, clockColor: '#FFFFFF', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 0, glassOpacity: 0, glassRadius: 0 },
    tunables: [
      { key: 'outlineWidth', cssVar: '--t-stroke-w', label: '描边粗细', type: 'range', min: 1, max: 4, default: 2, unit: 'px' },
      { key: 'outlineGlow', cssVar: '--t-glow', label: '发光效果', type: 'toggle', default: true },
    ],
  },
  {
    id: 'poster',
    name: '海报',
    desc: '超大致密字，占据画面',
    tier: 1,
    font: 'condensed',
    defaults: { clockAlign: 'center', clockFont: 'condensed', clockFontSize: 180, clockColor: '#FFFFFF', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 0, glassOpacity: 0, glassRadius: 0 },
    tunables: [
      { key: 'posterCondense', cssVar: '--t-condense', label: '紧凑度', type: 'range', min: 70, max: 100, default: 85 },
    ],
  },

  // ═══════════════════════════════════════════
  //  均衡 · 低 GPU（实底背景，无模糊）
  // ═══════════════════════════════════════════
  {
    id: 'noir',
    name: '黑色电影',
    desc: '黑色底栏，优雅衬线',
    tier: 2,
    font: 'elegant',
    defaults: { clockAlign: 'left', clockFont: 'elegant', clockFontSize: 84, clockColor: '#F0EDE5', clockPosition: { x: 0.06, y: 0.9 }, glassBlur: 0, glassOpacity: 0, glassRadius: 6 },
    tunables: [
      { key: 'noirOpacity', cssVar: '--t-bg-opacity', label: '底栏不透明度', type: 'range', min: 40, max: 95, default: 75, unit: '%' },
    ],
  },
  {
    id: 'paper',
    name: '羊皮纸',
    desc: '温暖纸感，古典优雅',
    tier: 2,
    font: 'serif',
    defaults: { clockAlign: 'left', clockFont: 'serif', clockFontSize: 78, clockColor: '#3A2A1A', clockPosition: { x: 0.08, y: 0.85 }, glassBlur: 0, glassOpacity: 0, glassRadius: 8 },
    tunables: [
      { key: 'paperTone', cssVar: '--t-bg', label: '纸张色调', type: 'select', default: '#F5E6C8',
        options: [{ value: '#F5E6C8', label: '米黄' }, { value: '#E8D5B0', label: '陈旧' }, { value: '#FAFAF5', label: '雪白' }] },
    ],
  },
  {
    id: 'brutalist',
    name: '粗野',
    desc: '混凝土实底，硬边粗字',
    tier: 2,
    font: 'system',
    defaults: { clockAlign: 'center', clockFont: 'system', clockFontSize: 136, clockColor: '#E0E0E0', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 0, glassOpacity: 0, glassRadius: 0 },
    tunables: [
      { key: 'brutBorderW', cssVar: '--t-border-w', label: '边框粗细', type: 'range', min: 0, max: 5, default: 3, unit: 'px' },
      { key: 'brutBorderC', cssVar: '--t-border-c', label: '边框颜色', type: 'color', default: '#333333' },
    ],
  },
  {
    id: 'ink',
    name: '水墨',
    desc: '半透明底，书法衬线',
    tier: 2,
    font: 'elegant',
    defaults: { clockAlign: 'center', clockFont: 'elegant', clockFontSize: 92, clockColor: '#F5F0E8', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 0, glassOpacity: 0, glassRadius: 12 },
    tunables: [
      { key: 'inkOpacity', cssVar: '--t-bg-opacity', label: '底栏不透明度', type: 'range', min: 30, max: 80, default: 50, unit: '%' },
    ],
  },

  // ═══════════════════════════════════════════
  //  华丽 · 高 GPU（毛玻璃/液态/霓虹/极光）
  // ═══════════════════════════════════════════
  {
    id: 'frosted',
    name: '磨砂',
    desc: '经典毛玻璃，温润居中',
    tier: 3,
    font: 'system',
    defaults: { clockAlign: 'center', clockFont: 'system', clockFontSize: 116, clockColor: '#FAFAF8', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 28, glassOpacity: 8, glassRadius: 28 },
    tunables: [
      { key: 'glassBlur', cssVar: '--glass-blur', label: '模糊强度', type: 'range', min: 0, max: 60, default: 28, unit: 'px' },
      { key: 'glassOpacity', cssVar: '--glass-opacity', label: '背景不透明度', type: 'range', min: 0, max: 30, default: 8, unit: '%' },
      { key: 'glassRadius', cssVar: '--glass-radius', label: '圆角大小', type: 'range', min: 0, max: 48, default: 28, unit: 'px' },
    ],
  },
  {
    id: 'aurora',
    name: '极光',
    desc: '流动渐变，北极光感',
    tier: 3,
    font: 'system',
    defaults: { clockAlign: 'center', clockFont: 'system', clockFontSize: 108, clockColor: '#C8FFF0', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 30, glassOpacity: 12, glassRadius: 32 },
    tunables: [
      { key: 'auroraSpeed', cssVar: '--t-speed', label: '流动速度', type: 'range', min: 10, max: 60, default: 20, unit: 's' },
    ],
  },
  {
    id: 'neon',
    name: '霓虹',
    desc: '赛博朋克，霓虹发光',
    tier: 3,
    font: 'mono',
    defaults: { clockAlign: 'center', clockFont: 'mono', clockFontSize: 104, clockColor: '#00FFFF', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 14, glassOpacity: 7, glassRadius: 20 },
    tunables: [
      { key: 'neonColor', cssVar: '--t-glow-c', label: '霓虹色', type: 'select', default: '#00FFFF',
        options: [{ value: '#00FFFF', label: '青色' }, { value: '#FF00FF', label: '品红' }, { value: '#00FF66', label: '绿色' }, { value: '#FFD700', label: '金色' }] },
      { key: 'neonIntensity', cssVar: '--t-glow-i', label: '发光强度', type: 'range', min: 1, max: 5, default: 3 },
    ],
  },
  {
    id: 'liquid',
    name: '液态',
    desc: '液态水银，镜面光泽',
    tier: 3,
    font: 'system',
    defaults: { clockAlign: 'center', clockFont: 'system', clockFontSize: 112, clockColor: '#E0F0FF', clockPosition: { x: 0.5, y: 0.5 }, glassBlur: 40, glassOpacity: 10, glassRadius: 36 },
    tunables: [
      { key: 'liquidSheen', cssVar: '--t-sheen', label: '光泽强度', type: 'range', min: 0, max: 100, default: 60, unit: '%' },
      { key: 'glassBlur', cssVar: '--glass-blur', label: '模糊强度', type: 'range', min: 10, max: 50, default: 40, unit: 'px' },
    ],
  },
];

// 获取主题的微调项
export function getThemeTunables(themeId) {
  const theme = CLOCK_THEMES.find(t => t.id === themeId);
  return theme?.tunables || [];
}

// 获取主题默认值
export function getThemeDefaults(themeId) {
  const theme = CLOCK_THEMES.find(t => t.id === themeId);
  if (!theme) return {};
  return { clockPreset: themeId, ...theme.defaults };
}

/**
 * 计算时钟的 className 和 style — ScreensaverApp 和 PreviewBox 共用
 * 返回: { themeClass, fontClass, alignClass, containerStyle, textStyle }
 */
export function getClockStyle(config) {
  const themeId = config?.clockPreset || 'frosted';
  const theme = CLOCK_THEMES.find(t => t.id === themeId) || CLOCK_THEMES.find(t => t.id === 'frosted');

  const align = config?.clockAlign || theme.defaults.clockAlign;
  const pos = config?.clockPosition || theme.defaults.clockPosition;
  const fontId = config?.clockFont || theme.defaults.clockFont;

  const themeClass = `clock-theme-${themeId}`;
  const fontClass = fontId && fontId !== 'system' ? `font-${fontId}` : '';
  const alignClass = `clock-align-${align}`;

  // Glass params
  const glassBlur = config?.glassBlur ?? theme.defaults.glassBlur ?? 24;
  const glassOpacity = config?.glassOpacity ?? theme.defaults.glassOpacity ?? 8;
  const glassRadius = config?.glassRadius ?? theme.defaults.glassRadius ?? 24;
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
    '--glass-bg-1': `rgba(255, 255, 255, ${glassAlpha * 1.5})`,
    '--glass-bg-2': `rgba(255, 255, 255, ${glassAlpha * 0.5})`,
    '--glass-bg-3': `rgba(255, 255, 255, ${glassAlpha * 1.25})`,
    '--glass-bg-4': `rgba(255, 255, 255, ${glassAlpha * 0.25})`,
    '--glass-radius': `${glassRadius}px`,
  };

  // 应用主题微调项为 CSS 变量
  const tunables = getThemeTunables(themeId);
  tunables.forEach(t => {
    const val = config?.[t.key] ?? t.default;
    if (t.cssVar) {
      if (t.type === 'toggle') {
        containerStyle[t.cssVar] = val ? '1' : '0';
      } else if (t.unit) {
        containerStyle[t.cssVar] = `${val}${t.unit}`;
      } else {
        containerStyle[t.cssVar] = `${val}`;
      }
    }
  });

  const textStyle = {
    fontSize: `${config?.clockFontSize || theme.defaults.clockFontSize}px`,
    color: config?.clockColor || theme.defaults.clockColor,
  };

  // Set --text-color for themes that use it (outline)
  containerStyle['--text-color'] = config?.clockColor || theme.defaults.clockColor;

  return { themeClass, fontClass, alignClass, containerStyle, textStyle };
}
