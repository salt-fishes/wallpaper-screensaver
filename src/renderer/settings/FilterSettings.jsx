import { FILTERS } from '../data/filters';

export default function FilterSettings({ config, setConfig }) {
  const currentFilter = config.wallpaperFilter || 'none';

  const handleFilterSelect = (filterId) => {
    setConfig('wallpaperFilter', filterId);
  };

  const handleIntensityChange = (e) => {
    setConfig('filterIntensity', parseInt(e.target.value));
  };

  return (
    <>
      <h2 className="settings-panel-title">壁纸滤镜</h2>

      <div className="settings-card">
        <div className="filter-grid">
          {FILTERS.map((filter) => (
            <button
              key={filter.id}
              className={`filter-card ${currentFilter === filter.id ? 'active' : ''}`}
              onClick={() => handleFilterSelect(filter.id)}
            >
              <div
                className="filter-card-preview"
                style={{ filter: filter.preview }}
              />
              <div className="filter-card-info">
                <div className="filter-card-name">{filter.name}</div>
                <div className="filter-card-desc">{filter.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {currentFilter !== 'none' && (
        <div className="settings-card" style={{ marginTop: 12 }}>
          <div className="settings-row">
            <div className="settings-row-label">滤镜强度</div>
            <div className="settings-row-right">
              <div className="macos-slider-container">
                <input
                  type="range"
                  className="macos-slider"
                  min="5"
                  max="100"
                  value={config.filterIntensity ?? 30}
                  onChange={handleIntensityChange}
                />
                <span className="macos-slider-value">{config.filterIntensity ?? 30}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="settings-card" style={{ marginTop: 12 }}>
        <div className="settings-row">
          <div>
            <div className="settings-row-label">Ken Burns 效果</div>
            <div className="settings-row-sublabel">壁纸缓慢平移缩放，让静态图片有呼吸感</div>
          </div>
          <div className="settings-row-right">
            <label className="macos-toggle">
              <input
                type="checkbox"
                checked={config.kenBurns !== false}
                onChange={(e) => setConfig('kenBurns', e.target.checked)}
              />
              <span className="macos-toggle-track" />
              <span className="macos-toggle-thumb" />
            </label>
          </div>
        </div>

        {config.kenBurns !== false && (
          <div className="settings-row">
            <div className="settings-row-label">动画幅度</div>
            <div className="settings-row-right">
              <div className="macos-slider-container">
                <input
                  type="range"
                  className="macos-slider"
                  min="10"
                  max="100"
                  value={config.kenBurnsSpeed ?? 40}
                  onChange={(e) => setConfig('kenBurnsSpeed', parseInt(e.target.value))}
                />
                <span className="macos-slider-value">{config.kenBurnsSpeed ?? 40}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
