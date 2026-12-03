import ConfigSlider from '../ConfigSlider';

export function ClockSection({ title, hint, action, children }) {
  return (
    <section className="clock-section">
      {(title || action) && (
        <div className="clock-section-head">
          <div className="clock-section-heading">
            <span className="clock-section-title">{title}</span>
            {hint && <span className="clock-section-hint">{hint}</span>}
          </div>
          {action}
        </div>
      )}
      <div className="settings-card clock-section-card">{children}</div>
    </section>
  );
}

export function ClockRow({ label, hint, children, className = '' }) {
  return (
    <div className={`settings-row ${className}`}>
      <div className="clock-row-text">
        <div className="settings-row-label">{label}</div>
        {hint && <div className="settings-row-sublabel">{hint}</div>}
      </div>
      <div className="settings-row-right">{children}</div>
    </div>
  );
}

export function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <ClockRow label={label} hint={hint}>
      <label className="macos-toggle">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="macos-toggle-track" />
        <span className="macos-toggle-thumb" />
      </label>
    </ClockRow>
  );
}

export function SliderRow({ label, hint, min, max, step = 1, value, unit = '', onChange }) {
  const safeValue = value ?? min;
  return (
    <ClockRow label={label} hint={hint}>
      <div className="macos-slider-container">
        <ConfigSlider min={min} max={max} step={step} value={safeValue} onChange={onChange} />
        <span className="macos-slider-value">{safeValue}{unit}</span>
      </div>
    </ClockRow>
  );
}

export function SegmentedRow({ label, hint, value, options, onChange, compact = false }) {
  return (
    <ClockRow label={label} hint={hint}>
      <div className={`macos-segmented ${compact || options.length > 3 ? 'macos-segmented-wrap' : ''}`}>
        {options.map((opt) => (
          <button
            key={opt.value}
            className={`macos-segmented-btn ${value === opt.value ? 'active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </ClockRow>
  );
}

export function ColorRow({ label, hint, value, onChange }) {
  return (
    <ClockRow label={label} hint={hint}>
      <div className="macos-color-picker">
        <div className="macos-color-picker-swatch" style={{ background: value }} />
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </ClockRow>
  );
}

// 主题专属微调项：根据 tunable.type 渲染对应控件
export function TunableRow({ tunable, value, onChange }) {
  const val = value ?? tunable.default;

  if (tunable.type === 'range') {
    return (
      <SliderRow
        label={tunable.label}
        min={tunable.min}
        max={tunable.max}
        value={val}
        unit={tunable.unit || ''}
        onChange={onChange}
      />
    );
  }

  if (tunable.type === 'select') {
    return (
      <SegmentedRow
        label={tunable.label}
        value={val}
        options={tunable.options}
        onChange={onChange}
        compact={tunable.options.length > 3}
      />
    );
  }

  if (tunable.type === 'toggle') {
    return <ToggleRow label={tunable.label} checked={val} onChange={onChange} />;
  }

  if (tunable.type === 'color') {
    return <ColorRow label={tunable.label} value={val} onChange={onChange} />;
  }

  return null;
}
