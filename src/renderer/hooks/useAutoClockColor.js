import { useEffect, useState } from 'react';
import { analyzeImageBrightness } from '../screensaver/screensaverUtils';

/**
 * 根据当前壁纸在时钟区域的亮度，计算自动配色。
 * 返回 { color, isDark } 或 null。
 */
export function useAutoClockColor(config, activeSrc) {
  const [auto, setAuto] = useState(null);
  const autoColor = !!config?.autoColor;
  const x = config?.clockPosition?.x ?? 0.5;
  const y = config?.clockPosition?.y ?? 0.5;

  useEffect(() => {
    if (!autoColor || !activeSrc) {
      setAuto(null);
      return undefined;
    }

    let cancelled = false;
    analyzeImageBrightness(activeSrc, { x, y }).then(({ isDark }) => {
      if (cancelled) return;
      setAuto({ color: isDark ? '#FFFFFF' : '#1A1A1A', isDark });
    });

    return () => {
      cancelled = true;
    };
  }, [autoColor, activeSrc, x, y]);

  return auto;
}
