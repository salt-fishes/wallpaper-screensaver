import { useLayoutEffect, useRef, useState } from 'react';
import { getClockStyle } from '../data/clockThemes';
import { getFilterStyle } from '../data/filters';
import { useAutoClockColor } from '../hooks/useAutoClockColor';
import { useScreensaverInfo } from '../hooks/useScreensaverInfo';
import {
  calcCountdown,
  formatDate,
  formatTime,
  getLunarInfo,
} from './screensaverUtils';
import './ScreensaverApp.css';

/**
 * 屏保场景：壁纸层 + 时钟层。
 *
 * 设置页预览和真实屏保共用此组件，避免两套渲染逻辑逐渐分叉。
 */
export default function ScreensaverView({
  config,
  time,
  currentFile,
  activeSrc,
  frontSrc,
  backSrc,
  showFront,
  frontKB,
  backKB,
  videoRef,
  onVideoEnded,
  onVideoError,
  onClockMouseDown,
  positionOverride,
  dragging = false,
}) {
  const { weather, battery, quote } = useScreensaverInfo(config);
  const clockRef = useRef(null);
  const layerRef = useRef(null);
  const [autoRegion, setAutoRegion] = useState(null);
  const isVideo = currentFile?.type === 'video';
  const auto = useAutoClockColor(config, activeSrc, {
    region: autoRegion,
    isVideo,
    videoRef,
  });

  // 测量时钟的实际包围盒，让自动配色只采样文字背后的区域，而不是固定 30% 屏幕。
  useLayoutEffect(() => {
    if (!config?.autoColor || dragging) return;

    const clockEl = clockRef.current;
    const layerEl = layerRef.current;
    if (!clockEl || !layerEl) return;

    const clockRect = clockEl.getBoundingClientRect();
    const layerRect = layerEl.getBoundingClientRect();
    if (layerRect.width < 10 || layerRect.height < 10) return;

    const left = Math.max(0, clockRect.left - layerRect.left);
    const right = Math.min(layerRect.width, clockRect.right - layerRect.left);
    const top = Math.max(0, clockRect.top - layerRect.top);
    const bottom = Math.min(layerRect.height, clockRect.bottom - layerRect.top);
    if (right - left < 1 || bottom - top < 1) return;

    // 留 20% 余量吸收字体、日期和信息行的宽度变化；再夹回屏幕内。
    const width = Math.min(1, ((right - left) / layerRect.width) * 1.2);
    const height = Math.min(1, ((bottom - top) / layerRect.height) * 1.2);
    const next = {
      x: Math.min(1 - width / 2, Math.max(width / 2, (left + right) / 2 / layerRect.width)),
      y: Math.min(1 - height / 2, Math.max(height / 2, (top + bottom) / 2 / layerRect.height)),
      w: Math.max(0.02, width),
      h: Math.max(0.02, height),
      vw: layerRect.width,
      vh: layerRect.height,
    };

    setAutoRegion((previous) => {
      if (
        previous &&
        Math.abs(previous.x - next.x) < 0.002 &&
        Math.abs(previous.y - next.y) < 0.002 &&
        Math.abs(previous.w - next.w) < 0.002 &&
        Math.abs(previous.h - next.h) < 0.002 &&
        Math.abs(previous.vw - next.vw) < 0.5 &&
        Math.abs(previous.vh - next.vh) < 0.5
      ) {
        return previous;
      }
      return next;
    });
  }, [
    config?.autoColor,
    dragging,
    config?.clockFontSize,
    config?.clockAlign,
    config?.clockFormat,
    config?.showSeconds,
    config?.showTime,
    config?.showDate,
    config?.showLunar,
    config?.showWeather,
    config?.showQuote,
    config?.showBattery,
    config?.showCountdown,
    config?.clockPreset,
    config?.clockPosition?.x,
    config?.clockPosition?.y,
    positionOverride?.x,
    positionOverride?.y,
  ]);

  const { themeClass, fontClass, alignClass, containerStyle, textStyle } = getClockStyle(config);
  const { className: filterClass, style: filterStyle } = getFilterStyle(config);

  const effectiveColor =
    config?.autoColor && auto?.color ? auto.color : config?.clockColor || '#FFFFFF';
  const glassIsDark = config?.autoColor ? auto?.tone !== 'dark' : true;
  const autoTone = config?.autoColor && auto ? auto.tone : undefined;

  const finalContainerStyle = { ...containerStyle };
  const finalTextStyle = { ...textStyle, color: effectiveColor };

  if (positionOverride) {
    const align = config?.clockAlign || 'center';
    finalContainerStyle.left = `${positionOverride.x * 100}%`;
    finalContainerStyle.top = `${positionOverride.y * 100}%`;
    finalContainerStyle.transform =
      align === 'left'
        ? 'translate(0, -50%)'
        : align === 'right'
          ? 'translate(-100%, -50%)'
          : 'translate(-50%, -50%)';
  }

  if (config?.autoColor) {
    const alpha = (config?.glassOpacity ?? 8) / 100;
    const rgb = glassIsDark ? '255, 255, 255' : '0, 0, 0';
    finalContainerStyle['--glass-bg'] = `rgba(${rgb}, ${alpha})`;
    finalContainerStyle['--glass-bg-1'] = `rgba(${rgb}, ${Math.min(1, alpha * 1.5)})`;
    finalContainerStyle['--glass-bg-2'] = `rgba(${rgb}, ${alpha * 0.5})`;
    finalContainerStyle['--glass-bg-3'] = `rgba(${rgb}, ${Math.min(1, alpha * 1.25)})`;
    finalContainerStyle['--glass-bg-4'] = `rgba(${rgb}, ${alpha * 0.25})`;
  }

  const transitionClass =
    config?.transitionEffect && config.transitionEffect !== 'fade'
      ? `transition-${config.transitionEffect}`
      : '';
  const fitClass =
    config?.imageFit === 'contain'
      ? 'fit-contain'
      : config?.imageFit === 'stretch'
        ? 'fit-stretch'
        : '';
  const kenBurnsEnabled = config?.kenBurns !== false && !config?.performanceMode;

  const kbStyle = (kb, paused = false) => {
    if (!kenBurnsEnabled || !kb) return {};
    return {
      animation: `kenBurns ${kb.duration}s ease-in-out forwards`,
      animationPlayState: paused ? 'paused' : 'running',
      '--kb-sx': kb.sx,
      '--kb-sy': kb.sy,
      '--kb-ex': kb.ex,
      '--kb-ey': kb.ey,
      '--kb-tx': kb.tx,
      '--kb-ty': kb.ty,
      '--kb-ttx': kb.ttx,
      '--kb-tty': kb.tty,
    };
  };

  const lunarInfo = config?.showLunar ? getLunarInfo(time) : '';
  const countdowns =
    config?.showCountdown && config?.countdowns?.length
      ? [...config.countdowns]
          .map((item) => ({ ...item, days: calcCountdown(item.date) }))
          .sort((a, b) => a.days - b.days)
          .slice(0, 3)
      : [];
  const hasInfoBelow =
    config?.showLunar ||
    config?.showWeather ||
    config?.showQuote ||
    config?.showBattery ||
    config?.showCountdown;
  const currentVideoSrc = currentFile?.type === 'video' ? currentFile.src || '' : '';

  return (
    <>
      <div className={`wallpaper-layer ${transitionClass} ${filterClass}`} style={filterStyle}>
        {currentFile?.type === 'image' ? (
          <>
            <div className={`wallpaper-img ${showFront ? 'visible' : 'hidden'}`}>
              {frontSrc ? (
                <img
                  key={frontSrc}
                  className={`wallpaper-photo ${fitClass} ${kenBurnsEnabled ? 'ken-burns' : ''}`}
                  src={frontSrc}
                  alt=""
                  draggable={false}
                  style={kbStyle(frontKB, !showFront)}
                />
              ) : null}
            </div>
            <div className={`wallpaper-img ${!showFront ? 'visible' : 'hidden'}`}>
              {backSrc ? (
                <img
                  key={backSrc}
                  className={`wallpaper-photo ${fitClass} ${kenBurnsEnabled ? 'ken-burns' : ''}`}
                  src={backSrc}
                  alt=""
                  draggable={false}
                  style={kbStyle(backKB, showFront)}
                />
              ) : null}
            </div>
          </>
        ) : currentFile?.type === 'video' && currentVideoSrc ? (
          <video
            ref={videoRef}
            className="wallpaper-video"
            src={currentVideoSrc}
            autoPlay
            muted={!(config?.volume > 0)}
            loop={config?.videoBehavior === 'loop'}
            onEnded={onVideoEnded}
            onError={onVideoError}
          />
        ) : null}
      </div>

      <div className="clock-layer" ref={layerRef}>
        <div
          ref={clockRef}
          className={`clock-container ${dragging ? 'dragging' : ''} ${config?.performanceMode ? 'performance-mode' : ''} ${config?.autoColor && auto?.scrim ? 'auto-scrim' : ''} ${config?.autoColor && auto?.opaque ? 'auto-no-shadow' : ''} ${themeClass} ${alignClass}`}
          data-auto-tone={autoTone}
          style={finalContainerStyle}
          onMouseDown={onClockMouseDown}
        >
          {config?.showTime !== false && (
            <div className={`clock-time ${fontClass}`} style={finalTextStyle}>
              {formatTime(time, config?.clockFormat !== '12h', config?.showSeconds !== false)}
            </div>
          )}
          {config?.showDate && (
            <div className={`clock-date ${fontClass}`} style={{ color: effectiveColor }}>
              {formatDate(time)}
            </div>
          )}
          {config?.showLunar && lunarInfo && (
            <div className="clock-lunar" style={{ color: effectiveColor }}>
              {lunarInfo}
            </div>
          )}
          {config?.showWeather && weather && (
            <div className="clock-weather" style={{ color: effectiveColor }}>
              <span>{weather.icon}</span>
              <span>{weather.temp}°C</span>
              <span>{weather.city}</span>
            </div>
          )}
          {hasInfoBelow && (config?.showQuote || config?.showBattery) && (
            <div className="info-separator" />
          )}
          {config?.showQuote && quote && (
            <div className="clock-quote" style={{ color: effectiveColor }}>
              "{quote}"
            </div>
          )}
          {config?.showBattery && battery && (
            <div className="clock-battery" style={{ color: effectiveColor }}>
              <span>{battery.charging ? '⚡' : '🔋'}</span>
              <span>{battery.level}%</span>
            </div>
          )}
          {countdowns.length > 0 && (
            <div className="clock-countdowns">
              {countdowns.map((item, index) => (
                <div
                  key={index}
                  className={`clock-countdown-item ${item.days === 0 ? 'today' : ''}`}
                  style={{
                    color: config?.autoColor
                      ? effectiveColor
                      : item.color || config?.clockColor || '#FFFFFF',
                  }}
                >
                  <span className="clock-countdown-name">{item.name}</span>
                  <span className="clock-countdown-days">
                    {item.days === 0
                      ? '就是今天'
                      : item.days > 0
                        ? `还有 ${item.days} 天`
                        : `已过 ${Math.abs(item.days)} 天`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
