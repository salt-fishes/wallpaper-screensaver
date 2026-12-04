# Wallpaper Screensaver

让闲置的屏幕变成一幅会呼吸的画。

Windows 桌面壁纸屏保：电脑闲置时全屏展示图片/视频壁纸与艺术时钟，移动鼠标或按任意键退出。

[![Build](https://github.com/salt-fishes/wallpaper-screensaver/actions/workflows/build.yml/badge.svg)](https://github.com/salt-fishes/wallpaper-screensaver/actions/workflows/build.yml)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078d4.svg)](#安装)
[![Electron](https://img.shields.io/badge/Electron-45-47848f.svg)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)

![片头主题](screenshots/cinema.webp)

![网格主题](screenshots/grid.webp)

![地平线主题](screenshots/horizon.webp)

## 功能特性

### 壁纸轮播

- 图片和视频混合播放：`jpg/jpeg/png/webp/bmp/mp4/webm/mov`；`mkv/avi/hevc/h265` 是否可播放取决于系统解码器
- 文件夹递归扫描（最多 5 层、5000 个文件）+ 单独添加图片/视频
- 4 种过渡动画：淡入、缩放、滑动、模糊
- 10 种滤镜（另有“无滤镜”）：暗化、模糊、黑白、复古、鲜艳、高对比、冷色调、暖色调、反色、暗角
- Ken Burns 效果：静态壁纸缓慢推近，8 方向安全平移，2%–12% 幅度，任何比例都不露黑边
- 3 种缩放模式：覆盖、包含、拉伸；包含/拉伸下自动降级为纯缩放
- 自定义 `wallpaper://` 协议：开发模式和生产模式都能可靠加载本地壁纸，并支持亮度采样

### 艺术时钟

8 套完整构图主题，按 GPU 开销分三档：

| 分档 | 主题 | 风格 |
|------|------|------|
| 极简 | 网格、字范 | 瑞士网格 / 字体样本，纯排版 |
| 均衡 | 片头、孔版、标本、卷轴 | 黑底红字 / 双色套印 / 椭圆标本 / 立轴宣纸 |
| 华丽 | 轨道、地平线 | 轨道环动效 / 太阳圆盘与光晕 |

- 4 段式设置：主题 / 排版 / 颜色与背景 / 位置与动效
- 主题卡片使用共享 `ClockFace` 与真实主题 CSS 渲染，缩略图与全屏构图一致，可按分档筛选
- 每套主题自带字号、字体、对齐与信息分区；切换主题会套用完整构图与主色
- 整套构图仍可拖动，或使用九宫格快速定位；位置按屏幕比例保存
- 主色、12/24 小时制、秒数显示与内容开关可调
- 智能配色：纸面主题按纸张颜色、深色主题按整屏底色计算对比度；视频壁纸也会抽帧适配
- 性能模式：关闭主题动效与 Ken Burns，适合低端 GPU / 远程桌面
- 设置页内置“全屏预览”，在壁纸源 / 视频设置 / 滤镜 / 时钟样式等带预览的页面可直接查看真实屏保效果；底部实时预览也只在这些页面显示

### 信息展示

- 天气（IP 定位，数据来自 wttr.in）
- 农历日期、节气与传统节日
- 座右铭（自定义轮换，默认 “One Step Ahead”）
- 电池状态
- 倒计时（自定义事件，到期当天脉冲发光）

### 系统集成

- 系统托盘常驻；关闭设置窗口不退出应用
- 闲置自动触发屏保，可精确到秒
- 全屏应用检测：只识别真正的全屏窗口，最大化窗口不会阻止屏保
- 多显示器：每个显示器独立全屏显示
- 开机自启（写入当前用户注册表 Run 项，按需同步）
- 锁屏/休眠恢复后自动清理屏保窗口
- 新手教程（托盘菜单入口）
- 关于页检查更新：读取 GitHub Releases 最新版本，发现新版本可直接打开发布页
- 崩溃日志与有上限的渲染进程自动恢复

### 安全与隐私

- 渲染进程启用 `contextIsolation`、`sandbox`，关闭 `nodeIntegration`
- 不全局关闭 Chromium 沙箱
- 默认拒绝所有权限请求
- 生产构建注入 CSP
- 壁纸协议只允许读取用户选择并扫描到的文件（会话内累计，不扩大权限范围）
- 天气请求只在开启天气时发送，且只访问 `wttr.in`
- 检查更新只访问本项目 GitHub Releases；外部链接只允许打开本项目 GitHub 地址

## 安装

1. 从 [Releases](https://github.com/salt-fishes/wallpaper-screensaver/releases) 下载最新安装包
2. 运行 `WallpaperScreensaver-Setup-x.x.x.exe`
3. 安装完成后双击桌面快捷方式启动

系统要求：Windows 10/11 x64。安装包为当前用户安装，无需管理员权限。

> 安装包当前未做代码签名，Windows SmartScreen 可能提示“未知发布者”；请确认文件来自本仓库的 Releases 页面。

## 使用

1. **添加壁纸**：双击托盘图标 → 壁纸源 → 选择文件夹或添加图片/视频
2. **选择主题**：时钟样式 → 主题 → 选择 8 套主题之一；切换时会套用该主题的完整构图与主色
3. **调整细节**：排版页控制显示内容与时间格式；颜色与背景调整主色/智能配色；位置与动效调整整体位置与 Ken Burns
4. **开启屏保**：设置闲置时间，电脑闲置后自动进入屏保；也可在带预览的页面点“全屏预览”立即查看
5. **退出屏保**：移动鼠标或按任意键；也可右键托盘图标 → 退出应用

> 视频音量大于 0 时才会播放声音；默认音量为 0（静音）。

## 开发

### 环境要求

- Node.js **20.19+** 或 **22.12+**（Vite 8 要求）
- npm 9+
- Windows 10/11（打包目标为 Windows）

### 安装依赖

```bash
npm ci
```

### 开发模式

```bash
npm run electron:dev
```

该命令会同时启动 Vite 开发服务器和 Electron。开发模式下壁纸通过 `wallpaper://` 协议加载，不依赖 `file://` 的跨源行为。

### 构建

```bash
# 只构建渲染层
npm run build

# 构建 NSIS 安装包（先构建渲染层，再递增 patch 版本）
npm run electron:build

# 只打包成免安装目录，便于本地验证
npm run package:dir
```

安装包输出到 `dist-installer-new/`。

### 发版清单

每次发版时同步更新：

- `CHANGELOG.md`
- 设置页「关于 → 更新记录」的数据：`src/renderer/settings/GeneralSettings.jsx` 顶部的 `CHANGELOG`，新版本置顶，历史记录保留
- `dist-installer-new/release-notes-<version>.md`

### Electron 工具链

本项目遵循**全局 Electron**约定：`electron` 不在 `devDependencies` 中，`electron-builder.js` 会按以下顺序查找 Electron：

1. 环境变量 `ELECTRON_DIST` 指向的 dist 目录
2. `%APPDATA%\npm\node_modules\electron\dist`（全局 npm 安装）
3. 项目内 `node_modules\electron\dist`（便于 CI 或本地临时安装）

同时从 dist 的 `version` 文件读取 `electronVersion`，避免 electron-builder 因缺少版本而失败。若要在其他机器或 CI 上构建，可安装本地 Electron 或设置 `ELECTRON_DIST`。

### 项目结构

```text
├── main.js                       # Electron 主进程：窗口、托盘、协议、IPC
├── preload.js                    # 安全 IPC 桥接
├── electron-builder.js           # 打包配置（解析全局 Electron）
├── tutorial.html                 # 新手教程页面
├── index.html                    # Vite 入口
├── vite.config.js                # Vite + 生产 CSP
├── build/installer.nsh           # NSIS 自定义安装/卸载钩子
├── assets/                       # 应用图标与托盘图标
├── screenshots/                  # README 截图
├── src/
│   ├── main/
│   │   ├── config.js             # electron-store 配置
│   │   ├── idleDetector.js       # 闲置检测 + 全屏检测节流
│   │   ├── fullscreenDetector.js # PowerShell 全屏检测（异步、缓存）
│   │   ├── _fullscreen_check.ps1 # 全屏检测脚本（运行时复制到 userData）
│   │   └── autoLaunch.js         # 开机自启（注册表）
│   └── renderer/
│       ├── contexts/             # ConfigContext / WindowContext
│       ├── hooks/                # useConfig / useScreensaverInfo / useAutoClockColor
│       ├── data/                 # clockThemes / filters
│       ├── screensaver/
│       │   ├── ScreensaverApp.jsx    # 屏保播放逻辑
│       │   ├── ScreensaverView.jsx   # 预览与屏保共用的渲染组件
│       │   ├── screensaverUtils.js   # 时间/农历/亮度/Ken Burns 工具
│       │   └── ScreensaverApp.css
│       ├── settings/             # 设置界面
│       │   ├── ClockSettings.jsx      # 时钟设置壳 + 4 段标签页
│       │   └── clock/                 # 主题画廊 / 排版 / 颜色 / 动效组件
│       └── styles/macOS.css
└── CHANGELOG.md
```

### 架构说明

- **主进程**负责窗口生命周期、托盘、配置持久化、开机自启、闲置/全屏检测和壁纸协议。
- **渲染进程**只通过 `preload.js` 暴露的 API 访问系统能力，不直接使用 Node。
- **壁纸协议**：主进程把扫描到的绝对路径编码为 `wallpaper://local/<encoded-path>`，协议处理器只放行用户选择并扫描到的文件，并附带 CORS 头，保证画布亮度采样可用。
- **全屏检测**：PowerShell 脚本在运行时复制到 `app.getPath('userData')`，避免从 `app.asar` 内执行；检测异步、单飞、缓存 4 秒，闲置时最多每 10 秒检查一次。
- **预览一致性**：设置页预览和真实屏保共用 `ScreensaverView`，天气/电池/座右铭共用 `useScreensaverInfo`，智能配色共用 `useAutoClockColor`。
- **主题分层**：`clockThemes.js` 把每个主题拆成 `visual`（皮肤）和 `layout`（推荐排版）；换主题只写皮肤，用户布局不会被覆盖。

## 更新记录

见 [CHANGELOG.md](CHANGELOG.md)。当前版本为 v4.0.0。

## License

[GPL-3.0](LICENSE)
