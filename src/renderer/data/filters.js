// 滤镜统一定义 — 新增滤镜只需在此添加一条 + 在 CSS 中加一个 .filter-xxx 类

export const FILTERS = [
  { id: 'none',      name: '无滤镜',  desc: '原始壁纸效果',         preview: 'none' },
  { id: 'dim',       name: '暗化',    desc: '降低亮度，突出时钟',    preview: 'brightness(0.6)' },
  { id: 'blur',      name: '模糊',    desc: '柔焦背景，突出前景',    preview: 'blur(6px)' },
  { id: 'grayscale', name: '黑白',    desc: '去色，经典质感',        preview: 'grayscale(1)' },
  { id: 'sepia',     name: '复古',    desc: '暖色调，怀旧氛围',      preview: 'sepia(0.7)' },
  { id: 'saturate',  name: '鲜艳',    desc: '增强色彩饱和度',        preview: 'saturate(1.8)' },
  { id: 'contrast',  name: '高对比',  desc: '强化明暗对比',          preview: 'contrast(1.5) brightness(0.9)' },
  { id: 'cool',      name: '冷色调',  desc: '偏蓝冷色，宁静氛围',    preview: 'hue-rotate(20deg) saturate(0.9) brightness(0.95)' },
  { id: 'warm',      name: '暖色调',  desc: '偏橙暖色，温馨氛围',    preview: 'hue-rotate(-15deg) saturate(1.1) brightness(1.05)' },
  { id: 'invert',    name: '反色',    desc: '色彩反转，独特视觉',    preview: 'invert(0.85) hue-rotate(180deg)' },
  { id: 'vignette',  name: '暗角',    desc: '四角渐暗，聚焦中心',    preview: 'brightness(0.85) contrast(1.1)' },
];

/**
 * 根据 config 计算壁纸的 CSS filter 字符串。
 * 供自动配色采样使用：canvas 的 ctx.filter 与页面上的滤镜保持同一套参数。
 * 注意与 getFilterStyle 的 CSS 变量保持同步。
 */
export function getWallpaperFilterCss(config) {
  const filterId = config?.wallpaperFilter;
  if (!filterId || filterId === 'none' || filterId === 'vignette') return 'none';

  const intensity = (config?.filterIntensity || 30) / 100;
  const rawIntensity = config?.filterIntensity || 30;

  switch (filterId) {
    case 'dim':
      return `brightness(${1 - intensity})`;
    case 'blur':
      // 模糊不改变区域平均亮度，采样时保留原始纹理更保守。
      return 'none';
    case 'grayscale':
      return `grayscale(${intensity})`;
    case 'sepia':
      return `sepia(${intensity})`;
    case 'invert':
      return `invert(${intensity * 0.9}) hue-rotate(180deg)`;
    case 'saturate':
      return `saturate(${1 + intensity * 2})`;
    case 'contrast':
      return `contrast(${1 + intensity}) brightness(${1 - intensity * 0.15})`;
    case 'cool':
      return `hue-rotate(${intensity * 30}deg) saturate(${1 - intensity * 0.15}) brightness(${1 - intensity * 0.1})`;
    case 'warm':
      return `hue-rotate(${-intensity * 25}deg) saturate(${1 + intensity * 0.15}) brightness(${1 + intensity * 0.08})`;
    default:
      return 'none';
  }
}

// 暗角是叠加层而不是 CSS filter，采样时按径向渐变近似压暗。
export function getVignetteStrength(config) {
  if (config?.wallpaperFilter !== 'vignette') return 0;
  const intensity = (config?.filterIntensity || 30) / 100;
  return 0.2 + intensity * 0.6;
}

/**
 * 根据 config 计算滤镜的 className 和 CSS 变量
 * ScreensaverApp 和 PreviewBox 共用此函数
 */
export function getFilterStyle(config) {
  const filterId = config?.wallpaperFilter;
  if (!filterId || filterId === 'none') return { className: '', style: {} };

  const className = `filter-${filterId}`;
  const intensity = (config?.filterIntensity || 30) / 100;
  const rawIntensity = config?.filterIntensity || 30;
  const style = {};

  switch (filterId) {
    case 'dim':
      style['--filter-value'] = `${1 - intensity}`;
      break;
    case 'blur':
      style['--filter-value'] = `${rawIntensity / 3}px`;
      break;
    case 'grayscale':
    case 'sepia':
    case 'invert':
      style['--filter-value'] = filterId === 'invert' ? `${intensity * 0.9}` : `${intensity}`;
      break;
    case 'saturate':
      style['--filter-value'] = `${1 + intensity * 2}`;
      break;
    case 'contrast':
      style['--filter-value'] = `${1 + intensity}`;
      style['--filter-brightness'] = `${1 - intensity * 0.15}`;
      break;
    case 'cool':
      style['--filter-value'] = `${intensity * 30}deg`;
      style['--filter-sat'] = `${1 - intensity * 0.15}`;
      style['--filter-bright'] = `${1 - intensity * 0.1}`;
      break;
    case 'warm':
      style['--filter-value'] = `${-intensity * 25}deg`;
      style['--filter-sat'] = `${1 + intensity * 0.15}`;
      style['--filter-bright'] = `${1 + intensity * 0.08}`;
      break;
    case 'vignette':
      style['--vignette-color'] = `rgba(0, 0, 0, ${0.2 + intensity * 0.6})`;
      break;
  }

  return { className, style };
}
