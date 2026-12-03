import { getTheme, getThemeTunables, normalizeThemeId } from '../../data/clockThemes';
import { ClockRow, ClockSection, ColorRow, SliderRow, ToggleRow, TunableRow } from './ClockControls';

export default function ColorPanel({ config, setConfig }) {
  const theme = getTheme(normalizeThemeId(config.clockPreset));
  const colorTunables = getThemeTunables(theme.id, 'color');
  const panelTunables = getThemeTunables(theme.id, 'panel');
  const hasPanelControls = theme.supportsGlass || panelTunables.length > 0;

  return (
    <div className="clock-panel">
      <ClockSection title="文字颜色">
        <ToggleRow
          label="智能配色"
          hint="根据壁纸亮度自动选择深色或浅色文字"
          checked={config.autoColor || false}
          onChange={(v) => setConfig('autoColor', v)}
        />
        {config.autoColor ? (
          <ClockRow label="文字颜色">
            <span className="clock-muted-value">跟随壁纸自动调整</span>
          </ClockRow>
        ) : (
          <ColorRow
            label="文字颜色"
            value={config.clockColor || theme.visual.clockColor}
            onChange={(v) => setConfig('clockColor', v)}
          />
        )}
        {colorTunables.length > 0 && (
          <div className="clock-tunable-group">
            <div className="clock-tunable-title">{theme.name} · 色彩</div>
            {colorTunables.map((t) => (
              <TunableRow
                key={t.key}
                tunable={t}
                value={config[t.key]}
                onChange={(v) => setConfig(t.key, v)}
              />
            ))}
          </div>
        )}
      </ClockSection>

      {hasPanelControls ? (
        <ClockSection
          title="面板与背景"
          hint={theme.supportsGlass ? '毛玻璃会实时采样时钟背后的壁纸' : '当前主题使用实底 / 半透明面板'}
        >
          {theme.supportsGlass && (
            <>
              <SliderRow
                label="模糊强度"
                min={0}
                max={60}
                value={config.glassBlur ?? theme.visual.glassBlur}
                unit="px"
                onChange={(v) => setConfig('glassBlur', v)}
              />
              <SliderRow
                label="背景不透明度"
                min={0}
                max={30}
                value={config.glassOpacity ?? theme.visual.glassOpacity}
                unit="%"
                onChange={(v) => setConfig('glassOpacity', v)}
              />
              <SliderRow
                label="圆角大小"
                min={0}
                max={48}
                value={config.glassRadius ?? theme.visual.glassRadius}
                unit="px"
                onChange={(v) => setConfig('glassRadius', v)}
              />
            </>
          )}
          {panelTunables.length > 0 && (
            <div className="clock-tunable-group">
              <div className="clock-tunable-title">{theme.name} · 面板</div>
              {panelTunables.map((t) => (
                <TunableRow
                  key={t.key}
                  tunable={t}
                  value={config[t.key]}
                  onChange={(v) => setConfig(t.key, v)}
                />
              ))}
            </div>
          )}
        </ClockSection>
      ) : (
        <ClockSection title="面板与背景">
          <ClockRow label="当前主题">
            <span className="clock-muted-value">纯排版，无背景面板</span>
          </ClockRow>
        </ClockSection>
      )}
    </div>
  );
}
