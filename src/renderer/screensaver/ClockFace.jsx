import { formatDate, formatTimeParts } from './screensaverUtils';

/**
 * 屏保与缩略图共用的时钟版面。
 *
 * 所有主题共享同一组语义槽位，主题 CSS 通过 grid-template-areas 或绝对定位
 * 重新组织它们；这样新增主题只需要写 CSS，不需要复制一套 JSX。
 */
export default function ClockFace({
  theme,
  config,
  time,
  weather,
  quote,
  battery,
  lunarInfo,
  countdowns = [],
  color,
  themeClass,
  style,
  textStyle,
  className = '',
  clockRef,
  onMouseDown,
  dragging = false,
  dataAutoTone,
}) {
  const labels = theme?.labels || {};
  const showTime = config?.showTime !== false;
  const showDate = !!config?.showDate;
  const showLunar = !!config?.showLunar && !!lunarInfo;
  const showWeather = !!config?.showWeather && !!weather;
  const showBattery = !!config?.showBattery && !!battery;
  const showQuote = !!config?.showQuote && !!quote;
  const visibleCountdowns = config?.showCountdown ? countdowns : [];
  const hasInfo = showLunar || showWeather || showBattery || showQuote || visibleCountdowns.length > 0;
  const parts = formatTimeParts(
    time,
    config?.clockFormat !== '12h',
    config?.showSeconds !== false
  );
  const primaryStyle = color ? { ...textStyle, color } : textStyle;

  return (
    <div
      ref={clockRef}
      className={`clock-container ${themeClass || ''} ${dragging ? 'dragging' : ''} ${className}`.trim()}
      data-auto-tone={dataAutoTone}
      style={style}
      onMouseDown={onMouseDown}
    >
      <div className="clock-deco" aria-hidden="true" />
      <div className="clock-grain" aria-hidden="true" />

      {labels.kicker ? (
        <div className="clock-kicker">
          {labels.kicker}
          {labels.kickerSub ? <span className="clock-kicker-sub">{labels.kickerSub}</span> : null}
        </div>
      ) : null}

      {showTime && labels.label ? (
        <div className="clock-label">
          {labels.label}
          {labels.labelSub ? <span className="clock-label-sub">{labels.labelSub}</span> : null}
        </div>
      ) : null}

      {showTime ? (
        <div className="clock-time" style={primaryStyle}>
          <span className="clock-time-main">{parts.main}</span>
          {parts.seconds ? <span className="clock-time-seconds">{parts.seconds}</span> : null}
          {parts.suffix ? <span className="clock-time-ampm">{parts.suffix}</span> : null}
        </div>
      ) : null}

      {showDate ? <div className="clock-date">{formatDate(time)}</div> : null}

      {hasInfo ? (
        <div className="clock-info">
          {showLunar ? <div className="clock-lunar">{lunarInfo}</div> : null}
          {showWeather ? (
            <div className="clock-weather">
              <span>{weather.icon}</span>
              <span>{weather.temp}°C</span>
              <span>{weather.city}</span>
            </div>
          ) : null}
          {showBattery ? (
            <div className="clock-battery">
              <span>{battery.charging ? '⚡' : '🔋'}</span>
              <span>{battery.level}%</span>
            </div>
          ) : null}
          {showQuote ? <div className="clock-quote">“{quote}”</div> : null}
          {visibleCountdowns.length > 0 ? (
            <div className="clock-countdowns">
              {visibleCountdowns.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  className={`clock-countdown-item ${item.days === 0 ? 'today' : ''}`}
                  style={
                    config?.autoColor || !item.color
                      ? undefined
                      : { color: item.color }
                  }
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
          ) : null}
        </div>
      ) : null}

      {labels.mark ? <div className="clock-mark" aria-hidden="true">{labels.mark}</div> : null}
      {labels.footer ? <div className="clock-footer">{labels.footer}</div> : null}
    </div>
  );
}
