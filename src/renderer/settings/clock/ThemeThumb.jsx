import { useLayoutEffect, useRef, useState } from 'react';
import { getClockStyle } from '../../data/clockThemes';
import ClockFace from '../../screensaver/ClockFace';
import { getLunarInfo } from '../../screensaver/screensaverUtils';
import '../../screensaver/ScreensaverApp.css';
import '../../screensaver/ClockThemes.css';

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;
const SAMPLE_TIME = new Date(2026, 11, 4, 21, 8, 36);
const SAMPLE_LUNAR = getLunarInfo(SAMPLE_TIME);
const SAMPLE_WEATHER = { icon: '☀', temp: 12, city: '上海' };
const SAMPLE_QUOTE = '千里之行，始于足下';
const SAMPLE_COUNTDOWNS = [{ name: '假期', days: 21 }];

/**
 * 用真实主题 CSS 与共享 ClockFace 渲染的缩略图。
 * 舞台按 1920×1080 渲染后整体缩放，字号/间距/构图与屏保保持一致；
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
    clockFormat: '24h',
    showTime: true,
    showDate: true,
    showLunar: true,
    showWeather: true,
    showQuote: true,
    showBattery: false,
    showCountdown: true,
    countdowns: SAMPLE_COUNTDOWNS,
    autoColor: false,
  };
  const { themeClass, containerStyle, textStyle } = getClockStyle(themeConfig);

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
        <div className={`clock-backdrop theme-backdrop-${theme.id}`} aria-hidden="true" />
        <ClockFace
          theme={theme}
          config={themeConfig}
          time={SAMPLE_TIME}
          weather={SAMPLE_WEATHER}
          quote={SAMPLE_QUOTE}
          lunarInfo={SAMPLE_LUNAR}
          countdowns={SAMPLE_COUNTDOWNS}
          color={theme.visual.clockColor}
          themeClass={themeClass}
          style={containerStyle}
          textStyle={textStyle}
          className="theme-thumb-clock"
        />
      </div>
    </div>
  );
}
