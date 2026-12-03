import { FILTERS } from '../data/filters';
import ConfigSlider from './ConfigSlider';

export default function FilterSettings({ config, setConfig }) {
  const currentFilter = config.wallpaperFilter || 'none';

  const handleFilterSelect = (filterId) => {
    setConfig('wallpaperFilter', filterId);
  };

  const handleIntensityChange = (value) => {
    setConfig('filterIntensity', value);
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
                <ConfigSlider
                  min={5}
                  max={100}
                  value={config.filterIntensity ?? 30}
                  onChange={handleIntensityChange}
                />
                <span className="macos-slider-value">{config.filterIntensity ?? 30}%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
