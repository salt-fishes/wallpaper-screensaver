import { useState } from 'react';
import ThemeGallery from './clock/ThemeGallery';
import TypographyPanel from './clock/TypographyPanel';
import ColorPanel from './clock/ColorPanel';
import MotionPanel from './clock/MotionPanel';

const TABS = [
  { id: 'theme', label: '主题' },
  { id: 'type', label: '排版' },
  { id: 'color', label: '颜色与背景' },
  { id: 'motion', label: '位置与动效' },
];

export default function ClockSettings({ config, setConfig, setMany }) {
  const [activeTab, setActiveTab] = useState('theme');

  return (
    <div className="clock-settings">
      <div className="clock-settings-head">
        <h2 className="settings-panel-title">时钟样式</h2>
        <div className="clock-tabs" role="tablist" aria-label="时钟设置分组">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`clock-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'theme' && (
        <ThemeGallery config={config} setMany={setMany} setConfig={setConfig} />
      )}
      {activeTab === 'type' && (
        <TypographyPanel config={config} setConfig={setConfig} setMany={setMany} />
      )}
      {activeTab === 'color' && (
        <ColorPanel config={config} setConfig={setConfig} />
      )}
      {activeTab === 'motion' && (
        <MotionPanel config={config} setConfig={setConfig} setMany={setMany} />
      )}
    </div>
  );
}
