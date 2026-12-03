import { getTheme, getThemeTunables, normalizeThemeId } from '../../data/clockThemes';
import { ClockRow, ClockSection, SegmentedRow, SliderRow, ToggleRow, TunableRow } from './ClockControls';

const FONTS = [
  { value: 'system', label: '系统', family: "'Segoe UI', -apple-system, 'Microsoft YaHei', sans-serif" },
  { value: 'serif', label: '衬线', family: "Georgia, 'Noto Serif SC', 'SimSun', serif" },
  { value: 'mono', label: '等宽', family: "'Cascadia Code', Consolas, 'Courier New', monospace" },
  { value: 'elegant', label: '优雅', family: "'Playfair Display', Georgia, 'Noto Serif SC', serif" },
  { value: 'condensed', label: '致密', family: "'Arial Narrow', 'Helvetica Neue Condensed', sans-serif" },
];

export default function TypographyPanel({ config, setConfig }) {
  const theme = getTheme(normalizeThemeId(config.clockPreset));
  const effectiveFont = config.clockFont || theme.visual.clockFont;
  const typeTunables = getThemeTunables(theme.id, 'type');

  return (
    <div className="clock-panel">
      <ClockSection title="字体" hint="点击卡片即可切换">
        <div className="font-grid">
          {FONTS.map((font) => (
            <button
              key={font.value}
              className={`font-card ${effectiveFont === font.value ? 'active' : ''}`}
              onClick={() => setConfig('clockFont', font.value)}
            >
              <span className="font-card-sample" style={{ fontFamily: font.family }}>21:08</span>
              <span className="font-card-label">{font.label}</span>
            </button>
          ))}
        </div>
      </ClockSection>

      <ClockSection title="排版">
        <SliderRow
          label="字号"
          min={40}
          max={200}
          value={config.clockFontSize ?? theme.layout.clockFontSize}
          onChange={(v) => setConfig('clockFontSize', v)}
        />
        <SegmentedRow
          label="对齐"
          value={config.clockAlign || theme.layout.clockAlign}
          options={[
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '居中' },
            { value: 'right', label: '右对齐' },
          ]}
          onChange={(v) => setConfig('clockAlign', v)}
        />
        {typeTunables.length > 0 && (
          <div className="clock-tunable-group">
            <div className="clock-tunable-title">{theme.name} · 排版微调</div>
            {typeTunables.map((t) => (
              <TunableRow
                key={t.key}
                tunable={t}
                value={config[t.key]}
                onChange={(v) => setConfig(t.key, v)}
              />
            ))}
          </div>
        )}
        <ClockRow label="位置" hint="在下方预览中拖拽时钟，或在「位置与动效」里使用九宫格">
          <span className="clock-muted-value">
            {Math.round((config.clockPosition?.x ?? theme.layout.clockPosition.x) * 100)}% ·{' '}
            {Math.round((config.clockPosition?.y ?? theme.layout.clockPosition.y) * 100)}%
          </span>
        </ClockRow>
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
