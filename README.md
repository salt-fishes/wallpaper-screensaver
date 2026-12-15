# Wallpaper Screensaver

让闲置的屏幕变成一幅会呼吸的画。

Windows 桌面壁纸屏保：电脑闲置时全屏展示图片/视频壁纸与艺术时钟，移动鼠标或按任意键退出。

[![Build](https://github.com/salt-fishes/wallpaper-screensaver/actions/workflows/build.yml/badge.svg)](https://github.com/salt-fishes/wallpaper-screensaver/actions/workflows/build.yml)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078d4.svg)](#安装)
[![MyGo](https://img.shields.io/badge/MyGo-1.0-2ea44f.svg)](https://mygo.run/)
[![Go](https://img.shields.io/badge/Go-1.27%2B-00add8.svg)](https://go.dev/)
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
- MyGo 自定义 `wallpaper` 协议：开发模式和生产模式都能可靠加载本地壁纸，支持 Range 分段请求与 CORS 亮度采样

### 艺术时钟

8 套完整构图主题，按 GPU 开销分三档：

| 分档 | 主题 | 风格 |
|------|------|------|
| 极简 | 网格、字范 | 瑞士网格 / 字体样本，纯排版 |
| 均衡 | 片头、孔版、标本、卷轴 | 红色片头 / 双色套印 / 椭圆标本 / 竖排印章 |
| 华丽 | 轨道、地平线 | 轨道环动效 / 太阳圆盘与光晕 |

- 4 段式设置：主题 / 排版 / 颜色与背景 / 位置与动效
- 所有主题默认透明：只绘制文字、线条与装饰，不铺整屏底色或纸面，壁纸始终完整可见
- 主题卡片使用共享 `ClockFace` 与真实主题 CSS 渲染，缩略图与全屏构图一致，可按分档筛选
- 每套主题自带字号、字体、对齐与信息分区；切换主题会套用完整构图与主色
- 整套构图仍可拖动，或使用九宫格快速定位；位置按屏幕比例保存
- 主色、12/24 小时制、秒数显示与内容开关可调
- 智能配色：直接按壁纸实际亮度选择深色或浅色文字；视频壁纸也会抽帧适配
- 性能模式：关闭主题动效与 Ken Burns，适合低端 GPU / 远程桌面
- 设置页内置“全屏预览”，在壁纸源 / 视频设置 / 滤镜 / 时钟样式等带预览的页面可直接查看真实屏保效果；底部实时预览也只在这些页面显示

### 信息展示

- 天气（IP 定位，数据来自 wttr.in）
- 农历日期、节气与传统节日
- 座右铭（自定义轮换，默认 “One Step Ahead”）
- 电池状态
- 倒计时（自定义事件，到期当天脉冲发光）

### 系统集成

- 系统托盘常驻；单击托盘图标打开设置，右键显示菜单，关闭设置窗口不退出应用
- 闲置自动触发屏保，可精确到秒
- 全屏应用检测：只识别真正的全屏窗口，最大化窗口不会阻止屏保
- 多显示器：每个显示器独立全屏显示
- 开机自启（通过 MyGo 写入当前用户注册表 Run 项，按需同步，并自动清理旧 Electron 启动项）
- 锁屏/休眠恢复后自动清理屏保窗口
- 新手教程（托盘菜单入口）
- 关于页检查更新：读取 GitHub Releases 最新版本，发现新版本可直接打开发布页
- 崩溃日志与有上限的渲染进程自动恢复

### 安全与隐私

- 桌面外壳迁移到 MyGo（Go 进程 + 系统 WebView2），页面通过类型化 Go 绑定访问桌面能力，不暴露 Node / Electron API，也不打包浏览器内核
- 默认拒绝所有页面权限请求，阻止页面跳转到应用外地址，新窗口/外部链接只允许本项目 GitHub 地址
- 生产构建注入 CSP
- 壁纸协议只允许读取用户选择并扫描到的文件（会话内累计，不扩大权限范围）
- 天气请求只在开启天气时发送，且只访问 `wttr.in`
- 检查更新只访问本项目 GitHub Releases；外部链接只允许打开本项目 GitHub 地址

## 安装

1. 从 [Releases](https://github.com/salt-fishes/wallpaper-screensaver/releases) 下载最新安装包
2. 运行 `wallpaper-screensaver-setup-x.x.x-amd64.exe`
3. 安装完成后双击桌面快捷方式启动

系统要求：Windows 10/11 x64。Windows 11 已自带 WebView2 Runtime；Windows 10 需要安装 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。安装包为当前用户安装，无需管理员权限。

> 从旧 Electron 版本升级时会自动导入 `%APPDATA%\wallpaper-screensaver\wallpaper-screensaver-config.json` 中的配置并迁移主题；旧的自定义启动项会在首次运行时清理。

> 安装包当前未做代码签名，Windows SmartScreen 可能提示“未知发布者”；请确认文件来自本仓库的 Releases 页面。

## 使用

1. **打开设置与添加壁纸**：单击托盘图标打开设置（右键托盘图标显示菜单）→ 壁纸源 → 选择文件夹或添加图片/视频
2. **选择主题**：时钟样式 → 主题 → 选择 8 套主题之一；切换时会套用该主题的完整构图与主色
3. **调整细节**：排版页控制显示内容与时间格式；颜色与背景调整主色/智能配色；位置与动效调整整体位置与 Ken Burns
4. **开启屏保**：设置闲置时间，电脑闲置后自动进入屏保；也可在带预览的页面点“全屏预览”立即查看
5. **退出屏保**：移动鼠标或按任意键；也可右键托盘图标 → 退出应用

> 视频音量大于 0 时才会播放声音；默认音量为 0（静音）。

## 开发

### 环境要求

- Go **1.27+**（MyGo 要求）
- Node.js **20.19+** 或 **22.12+**（Vite 8 要求）
- npm 9+
- Windows 10/11 x64（打包目标为 Windows，需要系统 WebView2 Runtime）
- 不需要单独安装 Bun：项目通过 `go.mod` 中的 tool 依赖运行 `go tool mygo ...`

### 安装依赖

```bash
npm ci
go mod download
```

### 开发模式

```bash
npm run app:dev
```

`go tool mygo dev` 会生成 `src/mygo.ts`、启动 Vite 开发服务器并编译运行 MyGo 开发版；修改 Go 代码、配置或资源会自动重新构建并重启，前端改动由 Vite HMR 生效。也可以只用 `npm run dev` 启动前端在浏览器中调整界面（浏览器里无法调用 Go 绑定）。

### 构建

```bash
# 只构建前端资源
npm run build

# 生成 TypeScript 绑定（修改 Go 绑定/事件后运行，mygo dev/build 也会自动生成）
npm run app:generate

# 构建 Windows 可执行文件和 NSIS 安装包
npm run app:build

# 递增 patch 版本（同步 package.json / package-lock.json / mygo.json）并构建
npm run app:release
```

构建产物输出到 `dist-mygo/windows-amd64/`，包含 `WallpaperScreensaver.exe` 与 `wallpaper-screensaver-setup-<version>-amd64.exe`。首次构建安装包时如果未安装 NSIS，MyGo 会自动下载。

### 发版清单

每次发版时同步更新：

- `CHANGELOG.md`
- 设置页「关于 → 更新记录」的数据：`src/renderer/settings/GeneralSettings.jsx` 顶部的 `CHANGELOG`，新版本置顶，历史记录保留
- `mygo.json` 的 `version`（`bump-version.js` 会自动同步）
- 发布说明放在 `dist-mygo/release-notes-<version>.md`

### MyGo 工具链

项目把 MyGo CLI 作为 Go tool 依赖固定在 `go.mod`，`go tool mygo` 的版本随 `go.mod` / `go.sum` 锁定；`mygo.json` 提供应用名、标识符、版本、前端构建命令和 Windows 安装包配置。

- `mygo.json` 中的 `bindings` 指向 `src/mygo.ts`，该文件由 `go tool mygo generate` 生成并提交到仓库
- `resources/icon.png` 是应用图标，托盘图标由 Go 通过 `//go:embed assets/tray-icon.png` 内置
- `mygo build` 不依赖 cgo，会把前端资源嵌入 Go 可执行文件，再生成安装包
- 应用图标和 NSIS 钩子配置见 `mygo.json` 与 `build/installer.nsh`

### 项目结构

```text
├── main.go                       # MyGo 入口：单实例、绑定服务、生命周期
├── config.go                     # JSON 配置、主题迁移、旧 Electron 配置导入
├── wallpaper.go                  # 壁纸扫描、壁纸协议（Range/MIME/白名单）
├── windows.go                    # 窗口管理、托盘、页面安全加固、渲染进程恢复
├── desktop_api.go                # 暴露给前端的 Go 绑定服务与配置变更事件
├── idle.go                       # 闲置检测
├── fullscreen.go                 # PowerShell 全屏检测（内嵌脚本、异步、缓存）
├── fullscreen_check.ps1          # 全屏检测脚本
├── autolaunch.go                 # 开机自启与旧启动项清理
├── update.go                     # GitHub Releases 更新检查
├── mygo.json                     # MyGo 应用与打包配置
├── index.html                    # Vite 入口
├── vite.config.js                # Vite + 生产 CSP
├── public/                       # 教程页与 favicon，随前端构建复制到 dist/
├── resources/                    # 应用图标等随包资源
├── build/installer.nsh           # NSIS 自定义安装/卸载钩子
├── assets/                       # 图标源文件与托盘图标
├── screenshots/                  # README 截图
├── src/
│   ├── mygo.ts                   # MyGo 生成的类型化客户端（勿手改）
│   └── renderer/
│       ├── desktop.js            # 对生成客户端的轻量适配层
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

- **Go 外壳**：MyGo 在一个 Go 进程里负责窗口生命周期、托盘、配置持久化、开机自启、闲置/全屏检测和壁纸协议，页面运行在系统 WebView2 中。
- **页面绑定**：前端通过 `src/mygo.ts` 生成的类型化客户端调用 Go 服务（`Desktop.*`）并订阅 `configChanged` 事件；`src/renderer/desktop.js` 把这些方法适配为现有 React 组件使用的调用形式。
- **窗口类型**：设置页与屏保页共用同一份前端构建产物，MyGo 通过 `/?window=settings` 和 `/?window=screensaver` 加载；每个显示器创建一个无边框全屏屏保窗口。
- **配置与迁移**：`config.go` 以 JSON 保存配置；首次启动读取旧 Electron 配置，合并默认值、清理废弃键并执行 4.0/4.0.2 主题迁移；修改后通过 `configChanged` 事件同步所有窗口。
- **壁纸协议**：Go 把扫描到的绝对路径编码为 `http://wallpaper.localhost/<encoded-path>`（非 Windows 为 `wallpaper://localhost/...`），协议处理器只放行用户选择并扫描到的文件，支持 Range 请求和 CORS 头。
- **全屏检测**：PowerShell 脚本通过 `go:embed` 内嵌到二进制，运行时写入 MyGo 的 userData 目录再执行；检测异步、单飞、缓存 4 秒，闲置时最多每 10 秒检查一次。
- **预览一致性**：设置页预览和真实屏保共用 `ScreensaverView`，天气/电池/座右铭共用 `useScreensaverInfo`，智能配色共用 `useAutoClockColor`。
- **主题分层**：`clockThemes.js` 把每个主题拆成 `visual`（皮肤）和 `layout`（推荐排版）；换主题只写皮肤，用户布局不会被覆盖。

## 更新记录

见 [CHANGELOG.md](CHANGELOG.md)。当前版本为 v4.0.2。

## License

[GPL-3.0](LICENSE)
