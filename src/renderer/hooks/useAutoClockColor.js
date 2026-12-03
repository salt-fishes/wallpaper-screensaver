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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function parseHexColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const hex = value.replace('#', '').trim();
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];
  }
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    return [
      parseInt(hex[0] + hex[0], 16),
      parseInt(hex[1] + hex[1], 16),
      parseInt(hex[2] + hex[2], 16),
    ];
  }
  return fallback;
}

// 文字实际压在什么背景上：
// - 透明主题返回 null，直接采样壁纸；
// - 实底/半透明主题返回面板颜色与不透明度；
// - 磨砂由 auto 标记，根据最终文字明暗选择白色或黑色玻璃底色。
function getPanelModel(config, theme) {
  // 性能模式会用实底/低透明面板替代毛玻璃，文字实际压在这个面板上。
  if (config?.performanceMode) {
    if (theme.id === 'frosted') return { rgb: [22, 26, 34], alpha: 0.62 };
    if (theme.id === 'solar') return { rgb: [112, 56, 60], alpha: 0.82 };
  }

  switch (theme.id) {
    case 'paper':
      return { rgb: parseHexColor(config?.paperTone, [245, 230, 200]), alpha: 1 };
    case 'noir':
      return { rgb: [0, 0, 0], alpha: clamp((config?.noirOpacity ?? 75) / 100, 0.2, 1) };
    case 'ink':
      return { rgb: [20, 20, 30], alpha: clamp((config?.inkOpacity ?? 50) / 100, 0.1, 1) };
    case 'frosted':
      return { auto: true, alpha: clamp((config?.glassOpacity ?? 8) / 100, 0, 0.35) };
    case 'solar': {
      // 暖色渐变面板的等效颜色；实际亮度主要由暖色与不透明度决定。
      const warmth = clamp((config?.solarWarmth ?? 60) / 100, 0, 1);
      return {
        rgb: [112 + warmth * 42, 58 + warmth * 18, 68 + warmth * 12],
        alpha: 0.55,
      };
    }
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
    config?.glassOpacity,
    config?.noirOpacity,
    config?.inkOpacity,
    config?.paperTone,
    config?.solarWarmth,
    config?.performanceMode,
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
    config?.glassOpacity,
    config?.noirOpacity,
    config?.inkOpacity,
    config?.paperTone,
    config?.solarWarmth,
    config?.performanceMode,
  ]);

  return auto;
}
