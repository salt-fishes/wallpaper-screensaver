import { getTheme, getThemeTunables, normalizeThemeId } from '../../data/clockThemes';
import { ClockRow, ClockSection, SegmentedRow, ToggleRow, TunableRow } from './ClockControls';

export default function TypographyPanel({ config, setConfig, setMany }) {
  const theme = getTheme(normalizeThemeId(config.clockPreset));
  const typeTunables = getThemeTunables(theme.id, 'type');

  return (
    <div className="clock-panel">
      <ClockSection title="当前主题" hint="构图与字体由主题固定">
        <ClockRow label={theme.name} hint={theme.desc}>
          <span className="clock-muted-value">整套构图</span>
        </ClockRow>
        <div className="clock-theme-note">
          每套主题自带字号、字体、对齐与信息分区。换主题时会自动套用该主题的构图；
          位置仍可在预览中拖动。
        </div>
        <ClockRow label="位置" hint="在下方预览中拖拽整套构图">
          <span className="clock-muted-value">
            {Math.round((config.clockPosition?.x ?? theme.layout.clockPosition.x) * 100)}% ·{' '}
            {Math.round((config.clockPosition?.y ?? theme.layout.clockPosition.y) * 100)}%
          </span>
        </ClockRow>
        {typeTunables.map((t) => (
          <TunableRow
            key={t.key}
            tunable={t}
            value={config[t.key]}
            onChange={(v) => setConfig(t.key, v)}
          />
        ))}
        {typeTunables.length > 0 && (
          <ClockRow label="复位">
            <button className="macos-btn clock-btn-quiet" onClick={() => setMany({ clockPosition: { ...theme.layout.clockPosition } })}>
              恢复主题位置
            </button>
          </ClockRow>
        )}
      </ClockSection>

      <ClockSection title="显示内容">
        <ToggleRow
          label="显示时间"
          hint="关闭后仅显示日期和信息"
          checked={config.showTime !== false}
          onChange={(v) => setConfig('showTime', v)}
        />
        <ToggleRow
          label="显示日期"
          checked={config.showDate}
          onChange={(v) => setConfig('showDate', v)}
        />
        <SegmentedRow
          label="时间格式"
          value={config.clockFormat === '12h' ? '12h' : '24h'}
          options={[
            { value: '24h', label: '24 小时' },
            { value: '12h', label: '12 小时' },
          ]}
          onChange={(v) => setConfig('clockFormat', v)}
        />
        <ToggleRow
          label="显示秒数"
          checked={config.showSeconds !== false}
          onChange={(v) => setConfig('showSeconds', v)}
        />
      </ClockSection>
    </div>
  );
}
