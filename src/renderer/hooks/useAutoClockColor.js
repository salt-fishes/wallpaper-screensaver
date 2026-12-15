import { useEffect, useRef, useState } from 'react';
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

// 4.0.2 起所有主题都不再铺整屏底色或纸面，文字直接压在壁纸上，
// 因此自动配色只需要按壁纸本身的最坏情况亮度选色。
function evaluateCandidate(candidate, stats) {
  const worstRgb = candidate.tone === 'light' ? stats.p90Rgb : stats.p10Rgb;
  const meanRgb = stats.p50Rgb;
  const worstLuminance = relativeLuminance(worstRgb[0], worstRgb[1], worstRgb[2]);
  const meanLuminance = relativeLuminance(meanRgb[0], meanRgb[1], meanRgb[2]);

  return {
    ...candidate,
    contrast: contrastRatio(candidate.luminance, worstLuminance),
    meanContrast: contrastRatio(candidate.luminance, meanLuminance),
  };
}

function chooseTextColor(stats, lastTone) {
  const light = evaluateCandidate(LIGHT_TEXT, stats);
  const dark = evaluateCandidate(DARK_TEXT, stats);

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
        setAuto(stats ? chooseTextColor(stats, lastTone) : null);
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
        setAuto(chooseTextColor(stats, lastTone));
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
  ]);

  return auto;
}
