import { useState } from 'react';
import {
  CLOCK_THEMES,
  TIERS,
  normalizeThemeId,
  getThemeDefaults,
  getThemeLayoutDefaults,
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
    // 新主题是整套构图：切换时同时应用主色与推荐位置。
    setMany(getThemeDefaults(themeId));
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
            <strong>4.0 主题已重做。</strong> 旧主题已迁移到新的构图，原来的字号、对齐与字体不再适用，可在下方重新选择。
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
          <span className="theme-gallery-hint">每套主题自带构图</span>
          <button
            className="macos-btn macos-btn-secondary theme-action-btn"
            onClick={handleApplyLayout}
            title="把当前主题移回推荐位置，不改变颜色与内容"
          >
            复位构图
          </button>
          <button
            className="macos-btn clock-btn-quiet theme-action-btn"
            onClick={handleResetTheme}
            title="恢复当前主题的主色与推荐位置"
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
