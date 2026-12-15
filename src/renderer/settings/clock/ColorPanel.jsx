import { getTheme, getThemeTunables, normalizeThemeId } from '../../data/clockThemes';
import { ClockRow, ClockSection, ColorRow, ToggleRow, TunableRow } from './ClockControls';

export default function ColorPanel({ config, setConfig }) {
  const theme = getTheme(normalizeThemeId(config.clockPreset));
  const colorTunables = getThemeTunables(theme.id, 'color');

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
          <ClockRow label="主色">
            <span className="clock-muted-value">跟随背景自动调整</span>
          </ClockRow>
        ) : (
          <ColorRow
            label="主色"
            hint="时间的颜色；次级文字使用主题自带色"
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

      <ClockSection title="背景与材质">
        <ClockRow label="当前主题" hint={`${theme.name} · ${theme.desc}`}>
          <span className="clock-muted-value">主题自带</span>
        </ClockRow>
        <div className="clock-theme-note">
          主题只绘制文字、线条与装饰，不再铺整屏底色或纸面，壁纸始终完整可见；
          智能配色会直接按壁纸实际亮度计算对比度。
        </div>
      </ClockSection>
    </div>
  );
}
