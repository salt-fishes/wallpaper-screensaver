import { useEffect, useRef, useState } from 'react';
import { getTheme, normalizeThemeId } from '../data/clockThemes';
import { getVignetteStrength, getWallpaperFilterCss } from '../data/filters';
import {
  analyzeImageBrightness,
  analyzeVideoBrightness,
  contrastRatio,
  relativeLuminance,
} from '../screensaver/screensaverUtils';

const LIGHT_TEXT = { color: '#FFFFFF', tone: 'light', luminance: 1 };
const DARK_TEXT = { color: '#141414', tone: 'dark', luminance: relativeLuminance(20, 20, 20) };
const CONTRAST_TARGET = 4.5;
const TONE_HYSTERESIS = 0.35;
const VIDEO_SAMPLE_INTERVAL_MS = 2500;

// 文字实际压在什么背景上：
// - 透明主题返回 null，直接采样壁纸；
// - 纸面主题返回纸张颜色；
// - 深色主题返回整屏底色与不透明度，近似主题 backdrop 的压暗效果。
function getPanelModel(config, theme) {
  switch (theme.id) {
    case 'riso':
      return { rgb: [244, 234, 216], alpha: 1 };
    case 'specimen':
      return { rgb: [239, 236, 228], alpha: 1 };
    case 'herbarium':
      return { rgb: [243, 236, 219], alpha: 1 };
    case 'scroll':
      return { rgb: [241, 231, 208], alpha: 1 };
    case 'cinema':
      return { rgb: [3, 3, 3], alpha: 0.86 };
    case 'grid':
      return { rgb: [7, 11, 17], alpha: 0.55 };
    case 'horizon':
      return { rgb: [28, 14, 12], alpha: 0.3 };
    case 'orbit':
      return { rgb: [5, 9, 15], alpha: 0.66 };
    default:
      return null;
  }
}

function evaluateCandidate(candidate, panel, stats) {
  const blend = (rgb) => {
    if (!panel) return rgb;
    if (panel.auto) {
      const base = candidate.tone === 'light' ? 255 : 0;
      const alpha = panel.alpha;
      return [
        base * alpha + rgb[0] * (1 - alpha),
        base * alpha + rgb[1] * (1 - alpha),
        base * alpha + rgb[2] * (1 - alpha),
      ];
    }
    const alpha = panel.alpha;
    return [
      panel.rgb[0] * alpha + rgb[0] * (1 - alpha),
      panel.rgb[1] * alpha + rgb[1] * (1 - alpha),
      panel.rgb[2] * alpha + rgb[2] * (1 - alpha),
    ];
  };

  // 浅色文字怕亮背景，深色文字怕暗背景；用对应方向的分位数做最坏情况。
  const worstRgb = blend(candidate.tone === 'light' ? stats.p90Rgb : stats.p10Rgb);
  const meanRgb = blend(stats.p50Rgb);
  const worstLuminance = relativeLuminance(worstRgb[0], worstRgb[1], worstRgb[2]);
  const meanLuminance = relativeLuminance(meanRgb[0], meanRgb[1], meanRgb[2]);

  return {
    ...candidate,
    contrast: contrastRatio(candidate.luminance, worstLuminance),
    meanContrast: contrastRatio(candidate.luminance, meanLuminance),
    opaque: !!panel && !panel.auto && panel.alpha >= 0.99,
  };
}

function chooseTextColor(stats, config, themeId, lastTone) {
  const theme = getTheme(themeId);
  const panel = getPanelModel(config, theme);
  const light = evaluateCandidate(LIGHT_TEXT, panel, stats);
  const dark = evaluateCandidate(DARK_TEXT, panel, stats);

  const preferred = lastTone === 'dark' ? dark : light;
  const other = preferred === light ? dark : light;
  const best = other.contrast > preferred.contrast + TONE_HYSTERESIS ? other : preferred;
  lastTone.current = best.tone;

  return {
    color: best.color,
    tone: best.tone,
    isDark: best.tone === 'light',
    contrast: best.contrast,
    meanContrast: best.meanContrast,
    scrim: best.contrast < CONTRAST_TARGET,
    opaque: best.opaque,
  };
}

/**
 * 根据当前壁纸在时钟区域的实际背景计算自动配色。
 * region 为时钟包围盒的归一化坐标（来自 ScreensaverView 的实测）。
 * 返回 { color, tone, isDark, contrast, scrim } 或 null。
 */
export function useAutoClockColor(config, activeSrc, options = {}) {
  const { region, isVideo = false, videoRef } = options;
  const [auto, setAuto] = useState(null);
  const lastTone = useRef('light');

  const autoColor = !!config?.autoColor;
  const themeId = normalizeThemeId(config?.clockPreset);
  const filterCss = getWallpaperFilterCss(config);
  const vignetteStrength = getVignetteStrength(config);
  const fit = config?.imageFit || 'cover';

  const rx = region?.x ?? config?.clockPosition?.x ?? 0.5;
  const ry = region?.y ?? config?.clockPosition?.y ?? 0.5;
  const rw = region?.w ?? 0.3;
  const rh = region?.h ?? 0.24;
  const viewportWidth = region?.vw ?? 1920;
  const viewportHeight = region?.vh ?? 1080;

  useEffect(() => {
    if (!autoColor) {
      setAuto(null);
      return undefined;
    }

    if (isVideo) return undefined;

    if (!activeSrc) {
      setAuto(null);
      return undefined;
    }

    let cancelled = false;
    const normalizedRegion = { x: rx, y: ry, w: rw, h: rh };
    const viewport = { width: viewportWidth, height: viewportHeight };

    analyzeImageBrightness(activeSrc, normalizedRegion, {
      viewport,
      fit,
      filterCss,
      vignetteStrength,
    })
      .then((stats) => {
        if (cancelled) return;
        setAuto(stats ? chooseTextColor(stats, config, themeId, lastTone) : null);
      })
      .catch(() => {
        if (!cancelled) setAuto(null);
      });

    return () => {
      cancelled = true;
    };
  }, [
    autoColor,
    isVideo,
    activeSrc,
    rx,
    ry,
    rw,
    rh,
    viewportWidth,
    viewportHeight,
    fit,
    filterCss,
    vignetteStrength,
    themeId,
  ]);

  // 视频壁纸：定时抽取当前帧，按与图片相同的规则选色。
  useEffect(() => {
    if (!autoColor || !isVideo) return undefined;

    const video = videoRef?.current;
    if (!video) {
      setAuto(null);
      return undefined;
    }

    let cancelled = false;
    const normalizedRegion = { x: rx, y: ry, w: rw, h: rh };
    const viewport = { width: viewportWidth, height: viewportHeight };

    const sample = () => {
      if (cancelled) return;
      const stats = analyzeVideoBrightness(video, normalizedRegion, {
        viewport,
        filterCss,
        vignetteStrength,
      });
      if (stats) {
        setAuto(chooseTextColor(stats, config, themeId, lastTone));
      }
    };

    sample();
    const timer = setInterval(sample, VIDEO_SAMPLE_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [
    autoColor,
    isVideo,
    videoRef,
    rx,
    ry,
    rw,
    rh,
    viewportWidth,
    viewportHeight,
    filterCss,
    vignetteStrength,
    themeId,
  ]);

  return auto;
}
