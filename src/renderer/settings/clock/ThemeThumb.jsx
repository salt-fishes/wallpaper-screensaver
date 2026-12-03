import { useLayoutEffect, useRef, useState } from 'react';
import { getClockStyle } from '../../data/clockThemes';

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

/**
 * 用真实主题 CSS 渲染的缩略图。
 * 舞台按 1920×1080 渲染后整体缩放，字号/间距/玻璃参数与屏保保持一致；
 * 缩略图内禁用 backdrop-filter，避免 8 张卡片同时模糊拖慢设置页。
 */
export default function ThemeThumb({ theme }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(0.1);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const update = () => {
      const width = el.clientWidth;
      if (width > 0) setScale(width / STAGE_WIDTH);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const themeConfig = {
    clockPreset: theme.id,
    ...theme.visual,
    ...theme.layout,
    autoColor: false,
  };
  const { themeClass, fontClass, alignClass, containerStyle, textStyle } = getClockStyle(themeConfig);

  return (
    <div className="theme-thumb" ref={wrapRef} style={{ background: theme.preview.bg }}>
      <div
        className="theme-thumb-stage"
        style={{
          width: `${STAGE_WIDTH}px`,
          height: `${STAGE_HEIGHT}px`,
          transform: `scale(${scale})`,
        }}
      >
        <div className={`clock-container theme-thumb-clock ${themeClass} ${alignClass}`} style={containerStyle}>
          <div className={`clock-time ${fontClass}`} style={textStyle}>21:08</div>
          <div className={`clock-date ${fontClass}`} style={{ color: textStyle.color }}>
            12月03日 星期四
          </div>
        </div>
      </div>
    </div>
  );
}
