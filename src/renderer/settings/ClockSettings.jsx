import { CLOCK_THEMES, TIERS, getThemeTunables, getThemeDefaults } from '../data/clockThemes';

export default function ClockSettings({ config, setConfig, setMany }) {
  const currentTheme = config.clockPreset || 'frosted';
  const tunables = getThemeTunables(currentTheme);

  const handleThemeSelect = (themeId) => {
    const defaults = getThemeDefaults(themeId);
    setMany(defaults);
  };

  const handleTunableChange = (key, value) => {
    setConfig(key, value);
  };

  const renderTunable = (t) => {
    const val = config?.[t.key] ?? t.default;

    if (t.type === 'range') {
      return (
        <div className="settings-row" key={t.key}>
          <div className="settings-row-label">{t.label}</div>
          <div className="settings-row-right">
            <div className="macos-slider-container">
              <input
                type="range"
                className="macos-slider"
                min={t.min}
                max={t.max}
                value={val}
                onChange={(e) => handleTunableChange(t.key, parseInt(e.target.value))}
              />
              <span className="macos-slider-value">{val}{t.unit || ''}</span>
            </div>
          </div>
        </div>
      );
    }

    if (t.type === 'select') {
      return (
        <div className="settings-row" key={t.key}>
          <div className="settings-row-label">{t.label}</div>
          <div className="settings-row-right">
            <div className={`macos-segmented ${t.options.length > 3 ? 'macos-segmented-4' : ''}`}>
              {t.options.map((opt) => (
                <button
                  key={opt.value}
                  className={`macos-segmented-btn ${val === opt.value ? 'active' : ''}`}
                  onClick={() => handleTunableChange(t.key, opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (t.type === 'toggle') {
      return (
        <div className="settings-row" key={t.key}>
          <div className="settings-row-label">{t.label}</div>
          <div className="settings-row-right">
            <label className="macos-toggle">
              <input
                type="checkbox"
                checked={val}
                onChange={(e) => handleTunableChange(t.key, e.target.checked)}
              />
              <span className="macos-toggle-track" />
              <span className="macos-toggle-thumb" />
            </label>
          </div>
        </div>
      );
    }

    if (t.type === 'color') {
      return (
        <div className="settings-row" key={t.key}>
          <div className="settings-row-label">{t.label}</div>
          <div className="settings-row-right">
            <div className="macos-color-picker">
              <div
                className="macos-color-picker-swatch"
                style={{ background: val }}
              />
              <input
                type="color"
                value={val}
                onChange={(e) => handleTunableChange(t.key, e.target.value)}
              />
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <>
      <h2 className="settings-panel-title">时钟样式</h2>

      <div className="settings-card">
        <div className="settings-row">
          <div className="settings-row-label">显示时间</div>
          <div className="settings-row-right">
            <label className="macos-toggle">
              <input type="checkbox" checked={config.showTime !== false} onChange={(e) => setConfig('showTime', e.target.checked)} />
              <span className="macos-toggle-track" />
              <span className="macos-toggle-thumb" />
            </label>
          </div>
        </div>
        <div className="settings-row">
          <div className="settings-row-label">显示日期</div>
          <div className="settings-row-right">
            <label className="macos-toggle">
              <input type="checkbox" checked={config.showDate} onChange={(e) => setConfig('showDate', e.target.checked)} />
              <span className="macos-toggle-track" />
              <span className="macos-toggle-thumb" />
            </label>
          </div>
        </div>
      </div>

      {/* 主题选择器 */}
      <h2 className="settings-panel-title" style={{ marginTop: 20 }}>预设主题</h2>
      {TIERS.map((tier) => (
        <div key={tier.key} className="preset-tier">
          <div className="preset-tier-header">
            <span className="preset-tier-label">{tier.label}</span>
            <span className="preset-tier-hint">{tier.hint}</span>
          </div>
          <div className="preset-grid">
            {CLOCK_THEMES
              .filter((t) => t.tier === tier.key)
              .map((theme) => (
                <button
                  key={theme.id}
                  className={`preset-card ${currentTheme === theme.id ? 'active' : ''}`}
                  onClick={() => handleThemeSelect(theme.id)}
                >
                  <div className="preset-card-preview">
                    <div className={`preset-mini-screen preset-mini-${theme.id}`}>
                      <div className="preset-mini-clock" />
                    </div>
                  </div>
                  <div className="preset-card-info">
                    <div className="preset-card-name">{theme.name}</div>
                    <div className="preset-card-desc">{theme.desc}</div>
                  </div>
                </button>
              ))}
          </div>
        </div>
      ))}

      {/* 通用设置 */}
      <h2 className="settings-panel-title" style={{ marginTop: 20 }}>通用设置</h2>
      <div className="settings-card">
        <div className="settings-row" style={{ justifyContent: 'center' }}>
          <div className="settings-row-sublabel" style={{ textAlign: 'center' }}>
            在预览区或屏保界面拖拽时钟即可调整位置
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-label">文本对齐</div>
          <div className="settings-row-right">
            <div className="macos-segmented">
              {[
                { key: 'left', label: '左' },
                { key: 'center', label: '中' },
                { key: 'right', label: '右' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  className={`macos-segmented-btn ${config.clockAlign === key ? 'active' : ''}`}
                  onClick={() => setConfig('clockAlign', key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-label">字体</div>
          <div className="settings-row-right">
            <div className="macos-segmented macos-segmented-4">
              <button className={`macos-segmented-btn ${(!config.clockFont || config.clockFont === 'system') ? 'active' : ''}`} onClick={() => setConfig('clockFont', 'system')}>系统</button>
              <button className={`macos-segmented-btn ${config.clockFont === 'serif' ? 'active' : ''}`} onClick={() => setConfig('clockFont', 'serif')}>衬线</button>
              <button className={`macos-segmented-btn ${config.clockFont === 'mono' ? 'active' : ''}`} onClick={() => setConfig('clockFont', 'mono')}>等宽</button>
              <button className={`macos-segmented-btn ${config.clockFont === 'elegant' ? 'active' : ''}`} onClick={() => setConfig('clockFont', 'elegant')}>优雅</button>
            </div>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-label">字号</div>
          <div className="settings-row-right">
            <div className="macos-slider-container">
              <input type="range" className="macos-slider" min="40" max="200" value={config.clockFontSize} onChange={(e) => setConfig('clockFontSize', parseInt(e.target.value))} />
              <span className="macos-slider-value">{config.clockFontSize}</span>
            </div>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-label">智能配色</div>
            <div className="settings-row-sublabel">根据壁纸亮度自动调整文字颜色</div>
          </div>
          <div className="settings-row-right">
            <label className="macos-toggle">
              <input type="checkbox" checked={config.autoColor || false} onChange={(e) => setConfig('autoColor', e.target.checked)} />
              <span className="macos-toggle-track" />
              <span className="macos-toggle-thumb" />
            </label>
          </div>
        </div>

        {!config.autoColor && (
          <div className="settings-row">
            <div className="settings-row-label">文字颜色</div>
            <div className="settings-row-right">
              <div className="macos-color-picker">
                <div className="macos-color-picker-swatch" style={{ background: config.clockColor }} />
                <input type="color" value={config.clockColor} onChange={(e) => setConfig('clockColor', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        <div className="settings-row">
          <div className="settings-row-label">时间格式</div>
          <div className="settings-row-right">
            <div className="macos-segmented">
              <button className={`macos-segmented-btn ${config.clockFormat !== '12h' ? 'active' : ''}`} onClick={() => setConfig('clockFormat', '24h')}>24小时</button>
              <button className={`macos-segmented-btn ${config.clockFormat === '12h' ? 'active' : ''}`} onClick={() => setConfig('clockFormat', '12h')}>12小时</button>
            </div>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-label">显示秒数</div>
          <div className="settings-row-right">
            <label className="macos-toggle">
              <input type="checkbox" checked={config.showSeconds !== false} onChange={(e) => setConfig('showSeconds', e.target.checked)} />
              <span className="macos-toggle-track" />
              <span className="macos-toggle-thumb" />
            </label>
          </div>
        </div>
      </div>

      {/* 主题微调项 — 动态渲染 */}
      {tunables.length > 0 && (
        <>
          <h2 className="settings-panel-title" style={{ marginTop: 20 }}>主题微调</h2>
          <div className="settings-card">
            {tunables.map(renderTunable)}
          </div>
        </>
      )}
    </>
  );
}
