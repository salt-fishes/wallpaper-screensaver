import { useState } from 'react';
import {
  CLOCK_THEMES,
  TIERS,
  normalizeThemeId,
  getThemeDefaults,
  getThemeLayoutDefaults,
  getThemeVisualDefaults,
} from '../../data/clockThemes';
import ThemeThumb from './ThemeThumb';

const TIER_GPU = { 1: 'GPU 0', 2: 'GPU 低', 3: 'GPU 高' };

export default function ThemeGallery({ config, setMany, setConfig }) {
  const [tierFilter, setTierFilter] = useState('all');
  const currentId = normalizeThemeId(config.clockPreset);

  const visibleThemes =
    tierFilter === 'all'
      ? CLOCK_THEMES
      : CLOCK_THEMES.filter((t) => t.tier === Number(tierFilter));

  const handleSelect = (themeId) => {
    // 只换皮肤：字体、颜色、玻璃/面板与主题微调，保留字号、对齐和位置。
    setMany(getThemeVisualDefaults(themeId));
  };

  const handleApplyLayout = () => {
    setMany(getThemeLayoutDefaults(currentId));
  };

  const handleResetTheme = () => {
    setMany(getThemeDefaults(currentId));
  };

  return (
    <div className="theme-gallery">
      {config.themeMigratedTo4 && (
        <div className="theme-migration-note">
          <div>
            <strong>4.0 主题已精简。</strong> 旧版本的主题已回退到「磨砂」，可在下方重新选择。
          </div>
          <button className="theme-migration-dismiss" onClick={() => setConfig('themeMigratedTo4', false)}>
            知道了
          </button>
        </div>
      )}

      <div className="theme-filter-row">
        <div className="theme-filter">
          {[{ value: 'all', label: '全部' }, ...TIERS.map((t) => ({ value: t.key, label: t.label }))].map((item) => (
            <button
              key={item.value}
              className={`theme-filter-chip ${tierFilter === item.value ? 'active' : ''}`}
              onClick={() => setTierFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="theme-filter-actions">
          <span className="theme-gallery-hint">换主题只换皮肤</span>
          <button
            className="macos-btn macos-btn-secondary theme-action-btn"
            onClick={handleApplyLayout}
            title="应用当前主题的字号、对齐与位置，不影响其他设置"
          >
            应用推荐布局
          </button>
          <button
            className="macos-btn clock-btn-quiet theme-action-btn"
            onClick={handleResetTheme}
            title="恢复当前主题的皮肤与推荐布局"
          >
            恢复默认
          </button>
        </div>
      </div>

      <div className="theme-grid">
        {visibleThemes.map((theme) => {
          const active = theme.id === currentId;
          return (
            <button
              key={theme.id}
              className={`theme-card ${active ? 'active' : ''}`}
              onClick={() => handleSelect(theme.id)}
              title={`${theme.name} · ${theme.desc}`}
            >
              <ThemeThumb theme={theme} />
              <div className="theme-card-info">
                <div className="theme-card-title-row">
                  <span className="theme-card-name">{theme.name}</span>
                  <span className="theme-card-tier">{TIER_GPU[theme.tier]}</span>
                </div>
                <div className="theme-card-desc">{theme.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
