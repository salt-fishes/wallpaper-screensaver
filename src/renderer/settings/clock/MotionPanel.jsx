import { getTheme, normalizeThemeId } from '../../data/clockThemes';
import PositionGrid from './PositionGrid';
import { ClockRow, ClockSection, SegmentedRow, SliderRow, ToggleRow } from './ClockControls';

const KB_PRESETS = [
  { id: 'off', label: '关闭', desc: '静态壁纸', values: { kenBurns: false } },
  { id: 'soft', label: '轻柔', desc: '轻微呼吸感', values: { kenBurns: true, kenBurnsSpeed: 20 } },
  { id: 'normal', label: '标准', desc: '自然推近', values: { kenBurns: true, kenBurnsSpeed: 45 } },
  { id: 'strong', label: '明显', desc: '更强运镜', values: { kenBurns: true, kenBurnsSpeed: 80 } },
];

function amplitudeOf(speed) {
  const s = Math.min(100, Math.max(10, Number(speed) || 45));
  return (2 + ((s - 10) / 90) * 10).toFixed(1);
}

export default function MotionPanel({ config, setConfig, setMany }) {
  const theme = getTheme(normalizeThemeId(config.clockPreset));
  const enabled = config.kenBurns !== false;
  const speed = config.kenBurnsSpeed ?? 45;
  const activePreset = !enabled ? 'off' : speed <= 32 ? 'soft' : speed <= 62 ? 'normal' : 'strong';

  const applyPosition = (cell, align) => {
    setMany({ clockAlign: align, clockPosition: { x: cell.x, y: cell.y } });
  };

  const centerClock = () => {
    setMany({ clockAlign: 'center', clockPosition: { x: 0.5, y: 0.5 } });
  };

  const useThemePosition = () => {
    setMany({
      clockAlign: theme.layout.clockAlign,
      clockPosition: { ...theme.layout.clockPosition },
    });
  };

  return (
    <div className="clock-panel">
      <ClockSection
        title="位置"
        hint="也可以直接在下方预览中拖拽时钟"
        action={
          <div className="clock-inline-actions">
            <button className="macos-btn clock-btn-quiet" onClick={useThemePosition}>主题位置</button>
            <button className="macos-btn clock-btn-quiet" onClick={centerClock}>居中</button>
          </div>
        }
      >
        <div className="position-editor">
          <PositionGrid
            position={config.clockPosition}
            align={config.clockAlign || theme.layout.clockAlign}
            onChange={applyPosition}
          />
          <div className="position-editor-text">
            <div className="position-editor-title">九宫格定位</div>
            <p>点击格子会把时钟对齐到对应位置；拖拽预览可自由微调。位置按屏幕比例保存，换分辨率也不会跑偏。</p>
          </div>
        </div>
      </ClockSection>

      <ClockSection title="Ken Burns" hint="静态壁纸缓慢推近与平移">
        <div className="kb-preset-grid">
          {KB_PRESETS.map((preset) => (
            <button
              key={preset.id}
              className={`kb-preset-card ${activePreset === preset.id ? 'active' : ''} ${config.performanceMode ? 'muted' : ''}`}
              onClick={() => setMany(preset.values)}
            >
              <span className="kb-preset-label">{preset.label}</span>
              <span className="kb-preset-desc">{preset.desc}</span>
            </button>
          ))}
        </div>
        {enabled && !config.performanceMode && (
          <SliderRow
            label="动画幅度"
            hint={`当前约 ${amplitudeOf(speed)}% 缩放；平移会自动限制在安全范围内`}
            min={10}
            max={100}
            value={speed}
            onChange={(v) => setConfig('kenBurnsSpeed', v)}
          />
        )}
        {config.performanceMode && (
          <ClockRow label="动画幅度">
            <span className="clock-muted-value">性能模式下已停用</span>
          </ClockRow>
        )}
      </ClockSection>

      <ClockSection title="转场">
        <SegmentedRow
          label="图片切换动画"
          value={config.transitionEffect || 'fade'}
          options={[
            { value: 'fade', label: '淡入' },
            { value: 'zoom', label: '缩放' },
            { value: 'slide', label: '滑动' },
            { value: 'blur', label: '模糊' },
          ]}
          compact
          onChange={(v) => setConfig('transitionEffect', v)}
        />
      </ClockSection>

      <ClockSection title="性能与预览">
        <ToggleRow
          label="性能模式"
          hint="关闭毛玻璃、柔光与 Ken Burns，适合低端 GPU、远程桌面或省电场景"
          checked={config.performanceMode || false}
          onChange={(v) => setConfig('performanceMode', v)}
        />
        <ClockRow label="全屏预览" hint="按当前设置立即进入屏保；移动鼠标或按任意键退出">
          <button className="macos-btn macos-btn-primary" onClick={() => window.electronAPI?.startPreview?.()}>
            打开全屏预览
          </button>
        </ClockRow>
      </ClockSection>
    </div>
  );
}
