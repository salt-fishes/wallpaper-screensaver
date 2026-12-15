import { useState, useEffect } from 'react';
import { desktop } from '../desktop';

const GITHUB_URL = 'https://github.com/salt-fishes/wallpaper-screensaver';
const RELEASES_URL = `${GITHUB_URL}/releases`;

// 过去的版本记录保持原样；以后每次发版时在数组顶部追加新版本。
const CHANGELOG = [
  {
    version: '4.0.2',
    items: [
      { type: 'breaking', text: '桌面外壳从 Electron 完整迁移到 MyGo（Go + 系统 WebView2），安装包体积约 4 MB；Windows 10 需安装 WebView2 Runtime，托盘改为单击打开设置、右键显示菜单' },
      { type: 'feature', text: '首次启动自动导入旧 Electron 配置并迁移主题；自动清理旧版开机自启项与旧安装残留' },
      { type: 'improve', text: '8 套主题移除整屏压暗底色与纸面填充，壁纸不再被遮挡；孔版、字范、标本、卷轴改用纸色文字与透明线框' },
      { type: 'improve', text: '智能配色直接按壁纸实际亮度计算；升级时自动把纸面主题旧深色默认主色迁移为纸色，自定义主色保持不变' },
    ],
  },
  {
    version: '4.0.1',
    items: [
      { type: 'feature', text: '8 套全新主题 — 轨道 / 网格 / 片头 / 地平线 / 孔版 / 字范 / 标本 / 卷轴，每套有独立构图，不再共用居中卡片' },
      { type: 'feature', text: '时钟设置改为 4 段标签页：主题 / 排版 / 颜色与背景 / 位置与动效，窗口扩大到 920×760' },
      { type: 'feature', text: '主题卡片使用共享 ClockFace 与真实主题 CSS 渲染，缩略图与全屏构图一致' },
      { type: 'feature', text: '性能模式与全屏预览 — 性能模式关闭主题动效与 Ken Burns，一键进入真实屏保' },
      { type: 'feature', text: '关于页新增 GitHub 项目链接和检查更新，不展示个人邮箱' },
      { type: 'improve', text: '底部实时预览只在壁纸源 / 视频设置 / 滤镜 / 时钟样式页显示，闲置时间、信息展示与通用页留出更多空间' },
      { type: 'improve', text: '切换主题会套用该主题的完整构图与主色；整套构图仍可拖动，字号、字体、对齐由主题固定' },
      { type: 'improve', text: 'Ken Burns 重写 — 安全平移保证不露黑边，去掉来回摆动，换图缩放差更小' },
      { type: 'improve', text: '智能配色重写 — 纸面主题按纸张颜色、深色主题按整屏底色计算对比度，支持视频抽帧' },
      { type: 'improve', text: '主题微调暂时收起，后续围绕新主题重新设计字重、间距与材质参数' },
      { type: 'breaking', text: '旧主题按构图迁移：瑞士→网格、海报→孔版、活字→字范、黑色电影→片头、羊皮纸→标本、水墨→卷轴、磨砂→轨道、日落→地平线；未知主题回退到轨道' },
    ],
  },
  {
    version: '4.0.0',
    items: [
      { type: 'feature', text: '8 个精品主题 — 新增「活字」与「日落」，移除终端/描边/粗野/极光/霓虹/液态' },
      { type: 'feature', text: '时钟设置改为 4 段标签页：主题 / 排版 / 颜色与背景 / 位置与动效，窗口扩大到 920×760' },
      { type: 'feature', text: '主题卡片使用真实字体与 CSS 渲染，不再是一组抽象小方块' },
      { type: 'feature', text: '性能模式与全屏预览 — 低端 GPU 可关闭毛玻璃/柔光/Ken Burns，一键进入真实屏保' },
      { type: 'feature', text: '关于页新增 GitHub 项目链接和检查更新，不展示个人邮箱' },
      { type: 'improve', text: '底部实时预览只在壁纸源 / 视频设置 / 滤镜 / 时钟样式页显示，闲置时间、信息展示与通用页留出更多空间' },
      { type: 'improve', text: '切换主题只更换皮肤，保留用户调好的字号、对齐和位置；需要时再点「应用推荐布局」' },
      { type: 'improve', text: 'Ken Burns 重写 — 安全平移保证不露黑边，去掉来回摆动，换图缩放差更小' },
      { type: 'improve', text: '智能配色重写 — 按实际时钟区域采样，合成主题面板与滤镜，用对比度选色，支持视频抽帧' },
      { type: 'fix', text: '修复黑色电影/水墨底栏不透明度被当成百分比、背景几乎透明的问题' },
      { type: 'improve', text: '排版支持致密体；主题字重、字距、分隔线、暖色强度等微调归入对应标签页' },
      { type: 'breaking', text: '已移除的旧主题不再做别名映射，统一回退到「磨砂」；旧主题专属配置键会在启动时清理' },
    ],
  },
  {
    version: '3.1.5',
    items: [
      { type: 'fix', text: '修复打包后全屏检测脚本无法执行、最大化窗口被误判为全屏的问题' },
      { type: 'fix', text: '修复 Ken Burns 与缩放/滑动/模糊转场冲突，转场动画现在可以正常播放' },
      { type: 'fix', text: '修复视频音量设置无效、视频格式不支持时卡在黑屏的问题' },
      { type: 'fix', text: '修复开发模式无法加载本地壁纸、农历在开发模式为空的问题' },
      { type: 'feature', text: '多显示器屏保 — 每个显示器独立全屏显示' },
      { type: 'improve', text: '预览与屏保共用同一套渲染、天气/电池/座右铭逻辑，效果保持一致' },
      { type: 'improve', text: '清理旧配置键；设置滑杆写入防抖，减少磁盘和注册表操作' },
      { type: 'improve', text: '安全加固 — 移除 no-sandbox、默认拒绝权限、生产构建加入 CSP' },
    ],
  },
  {
    version: '3.1.0',
    items: [
      { type: 'feature', text: '时钟主题系统重构 — 12种全新设计风格，每种有独特排版/字体/边框/背景' },
      { type: 'feature', text: '主题微调系统 — 每种主题提供专属细节调节（字重、描边、色调、发光强度等）' },
      { type: 'feature', text: '新增字体：致密体（海报主题）、等宽终端体（终端主题）' },
      { type: 'improve', text: '滤镜系统统一 — 预览与屏保共享同一套滤镜逻辑，新增滤镜只需一处定义' },
      { type: 'improve', text: '预览框信息展示完全对齐屏保 — 农历真实计算、座右铭动态读取、倒计时真实天数' },
      { type: 'improve', text: '倒计时支持智能配色 — 开启 autoColor 时倒计时跟随自动调整颜色' },
      { type: 'improve', text: 'Ken Burns 效果重写 — 动画周期与壁纸切换间隔联动，幅度随设置线性增长' },
      { type: 'improve', text: '全屏检测增强 — 覆盖最大化窗口和置顶窗口，多显示器支持' },
      { type: 'improve', text: '智能配色采样区域精确化 — 只检测时钟所在区域而非整张壁纸' },
      { type: 'fix', text: '修复滤镜在预览框部分情况下不生效的问题' },
      { type: 'fix', text: '修复预览框座右铭显示为硬编码文本而非用户配置的问题' },
    ],
  },
  {
    version: '3.0.0',
    items: [
      { type: 'feature', text: 'Ken Burns 效果 — 壁纸缓慢平移缩放，让静态图片有呼吸感' },
      { type: 'feature', text: '倒计时 — 自定义事件倒计时（生日、假期等），到期当天脉冲发光' },
      { type: 'feature', text: '智能配色 — 根据壁纸亮度自动调整时钟文字和毛玻璃背景颜色' },
      { type: 'feature', text: '座右铭 — 自定义座右铭轮换显示，默认 "One Step Ahead"' },
      { type: 'feature', text: '新手教程 — 托盘菜单可打开图文教程页面' },
      { type: 'improve', text: '预设主题全部推倒重做 — 12种全新艺术风格，按GPU开销分三档' },
      { type: 'improve', text: '主题微调重新组织 — 拖拽调整位置、排版/色彩/格式/背景效果分组' },
      { type: 'improve', text: '安装包点击 Finish 不再卡死（托盘应用无需自动启动）' },
      { type: 'fix', text: '移除导致GPU崩溃的音律波动功能' },
      { type: 'fix', text: '清理死代码和孤立样式，减小包体积' },
    ],
  },
  {
    version: '2.5.0',
    items: [
      { type: 'fix', text: '修复毛玻璃参数调整预览和实际无反应的问题' },
      { type: 'fix', text: '修复暗角滤镜导致预览和实际黑屏的问题' },
      { type: 'improve', text: '毛玻璃/液态玻璃样式参数调整实时生效' },
    ],
  },
  {
    version: '2.4.0',
    items: [
      { type: 'fix', text: '修复通用设置白屏问题' },
      { type: 'improve', text: '预览框与实际屏保效果完全一致' },
      { type: 'improve', text: '预览框按屏幕实际比例等比缩放' },
      { type: 'improve', text: '全屏检测开关移至闲置时间设置中' },
      { type: 'improve', text: '改用 electron-builder 内置 NSIS 打包，降低误报率' },
    ],
  },
  {
    version: '2.3.0',
    items: [
      { type: 'feature', text: '显示时间可独立关闭，日期/天气等不受影响' },
      { type: 'feature', text: '全屏应用检测 — 其他应用全屏时不触发屏保' },
      { type: 'improve', text: '版本信息与更新记录移至通用设置' },
    ],
  },
  {
    version: '2.2.0',
    items: [
      { type: 'feature', text: '壁纸滤镜系统 — 11种滤镜效果，只影响壁纸不影响时钟文本' },
      { type: 'feature', text: '新增滤镜：复古/鲜艳/高对比/冷色调/暖色调/反色/暗角' },
      { type: 'fix', text: '修复更新后不显示更新说明的问题' },
      { type: 'fix', text: '安装程序自动检测并关闭运行中的应用' },
    ],
  },
  {
    version: '2.1.0',
    items: [
      { type: 'feature', text: '8种预设主题 — 经典/电影/悬浮/纪念碑/镂空/霓虹/禅意/极光' },
      { type: 'feature', text: '7种文本形态 — 毛玻璃/实底/镂空/液态玻璃/极简/描边/霓虹' },
      { type: 'feature', text: '3种文本对齐 — 左对齐/居中/右对齐' },
      { type: 'feature', text: '时钟和日期可独立隐藏' },
      { type: 'fix', text: '修复视频播放后不切换到图片的问题' },
    ],
  },
  {
    version: '2.0.0',
    items: [
      { type: 'feature', text: '全新 Electron + React 架构重写' },
      { type: 'feature', text: '支持图片和视频混合壁纸' },
      { type: 'feature', text: '自定义闲置触发时间' },
      { type: 'feature', text: '毛玻璃时钟效果' },
    ],
  },
];

export default function GeneralSettings({ config, setConfig }) {
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [appVersion, setAppVersion] = useState('');
  const [updateState, setUpdateState] = useState({ status: 'idle' });

  useEffect(() => {
    desktop.getVersion().then((v) => {
      if (v) setAppVersion(v);
    }).catch(() => {});
  }, []);

  const handleAutoStartToggle = (e) => {
    setConfig('autoStart', e.target.checked);
  };

  const openExternal = (url) => {
    try {
      desktop.openExternal(url).catch(() => {});
    } catch {
      // 忽略打开浏览器失败，页面内仍可手动复制链接。
    }
  };

  const handleCheckUpdate = async () => {
    if (updateState.status === 'checking') return;

    setUpdateState({ status: 'checking' });
    try {
      const result = await desktop.checkUpdate();
      if (!result) {
        setUpdateState({ status: 'error', message: '当前环境不支持检查更新' });
        return;
      }
      if (!result.ok) {
        setUpdateState({ status: 'error', message: result.error || '网络请求失败' });
        return;
      }
      if (result.hasUpdate) {
        setUpdateState({
          status: 'available',
          latestVersion: result.latestVersion,
          releaseUrl: result.releaseUrl || RELEASES_URL,
        });
      } else {
        setUpdateState({ status: 'latest', latestVersion: result.latestVersion });
      }
    } catch (error) {
      setUpdateState({
        status: 'error',
        message: error?.message || '检查更新失败',
      });
    }
  };

  const updateStatusText = (() => {
    switch (updateState.status) {
      case 'checking':
        return '正在连接 GitHub…';
      case 'latest':
        return `已是最新版本${appVersion ? `（v${appVersion}）` : ''}`;
      case 'available':
        return `发现新版本 v${updateState.latestVersion}`;
      case 'error':
        return `检查失败：${updateState.message}`;
      default:
        return '从 GitHub Releases 获取最新版本';
    }
  })();

  return (
    <>
      <h2 className="settings-panel-title">通用</h2>

      <div className="settings-card">
        <div className="settings-row">
          <div>
            <div className="settings-row-label">开机自启</div>
            <div className="settings-row-sublabel">系统启动时自动运行应用</div>
          </div>
          <div className="settings-row-right">
            <label className="macos-toggle">
              <input
                type="checkbox"
                checked={config.autoStart}
                onChange={handleAutoStartToggle}
              />
              <span className="macos-toggle-track" />
              <span className="macos-toggle-thumb" />
            </label>
          </div>
        </div>
      </div>

      <h2 className="settings-panel-title" style={{ marginTop: 20 }}>关于</h2>

      <div className="settings-card">
        <div className="about-info">
          <div className="about-row">
            <span className="about-label">应用名称</span>
            <span className="about-value">壁纸屏保</span>
          </div>
          <div className="about-row">
            <span className="about-label">当前版本</span>
            <span className="about-value">v{appVersion || '—'}</span>
          </div>
          <div className="about-row">
            <span className="about-label">开发者</span>
            <span className="about-value">salt-fishes</span>
          </div>
          <div className="about-row">
            <span className="about-label">GitHub</span>
            <button
              type="button"
              className="about-link"
              onClick={() => openExternal(GITHUB_URL)}
              title={GITHUB_URL}
            >
              <span className="about-link-text">github.com/salt-fishes/wallpaper-screensaver</span>
              <span className="about-link-arrow">↗</span>
            </button>
          </div>
        </div>

        <div className="about-update">
          <div className="about-row about-row-update">
            <span className="about-label">版本更新</span>
            <button
              type="button"
              className="macos-btn macos-btn-secondary about-update-btn"
              onClick={handleCheckUpdate}
              disabled={updateState.status === 'checking'}
            >
              {updateState.status === 'checking' ? '检查中…' : '检查更新'}
            </button>
          </div>
          <div className={`about-update-result about-update-result-${updateState.status}`}>
            <span>{updateStatusText}</span>
            {updateState.status === 'available' && (
              <button
                type="button"
                className="about-inline-link"
                onClick={() => openExternal(updateState.releaseUrl)}
              >
                前往下载 →
              </button>
            )}
            {updateState.status === 'error' && (
              <button
                type="button"
                className="about-inline-link"
                onClick={() => openExternal(RELEASES_URL)}
              >
                在 GitHub 查看 →
              </button>
            )}
          </div>
        </div>

        <div className="changelog-toggle" onClick={() => setChangelogOpen(!changelogOpen)}>
          <span className="changelog-toggle-label">更新记录</span>
          <span className={`changelog-toggle-arrow ${changelogOpen ? 'open' : ''}`}>▸</span>
        </div>

        {changelogOpen && (
          <div className="changelog-list">
            {CHANGELOG.map((release) => (
              <div key={release.version} className="changelog-version">
                <div className="changelog-version-title">v{release.version}</div>
                {release.items.map((item, i) => (
                  <div key={i} className={`changelog-item changelog-item-${item.type}`}>
                    <span className="changelog-badge">
                      {item.type === 'feature' ? '新功能' : item.type === 'fix' ? '修复' : item.type === 'breaking' ? '变更' : '改进'}
                    </span>
                    <span className="changelog-text">{item.text}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
