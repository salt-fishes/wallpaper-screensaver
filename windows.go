package main

import (
	_ "embed"
	"fmt"
	"log"
	"net/url"
	"os"
	"sync"
	"sync/atomic"
	"time"

	"github.com/egoist/mygo"
)

//go:embed assets/tray-icon.png
var trayIconPNG []byte

type WallpaperApp struct {
	cfg        atomic.Pointer[configStore]
	fullscreen *fullscreenDetector
	idle       *idleDetector

	wmMu               sync.Mutex
	settingsWindow     *mygo.Window
	screensaverWindows []*mygo.Window
	tutorialWindow     *mygo.Window
	screensaverOpMu    sync.Mutex

	trayMu sync.Mutex
	tray   *mygo.Tray

	quitting atomic.Bool
}

func newWallpaperApp() *WallpaperApp {
	a := &WallpaperApp{}
	a.fullscreen = newFullscreenDetector()
	a.idle = newIdleDetector(a.fullscreen)
	a.idle.onIdle = a.showScreensaver
	a.idle.onActivity = a.closeScreensaver
	return a
}

func (a *WallpaperApp) configStore() *configStore {
	return a.cfg.Load()
}

func (a *WallpaperApp) currentConfig() Config {
	if store := a.configStore(); store != nil {
		return store.snapshot()
	}
	return defaultConfig()
}

func (a *WallpaperApp) onReady() {
	store, err := newConfigStore()
	if err != nil {
		log.Printf("初始化配置失败: %v", err)
		mygo.App.Quit()
		return
	}
	a.cfg.Store(store)
	store.setOnChange(a.onConfigChanged)

	cfg := store.snapshot()
	syncAutoLaunch(cfg)
	go cleanupLegacyAutoLaunch()

	a.createTray()

	a.idle.setThreshold(cfg.Int("idleMinutes", 5), cfg.Int("idleSeconds", 0))
	a.idle.setSkipIfFullscreen(cfg.Bool("skipIfFullscreen", true))
	a.idle.start()

	mygo.Power.OnResume(func() {
		a.idle.resetScreensaverActive()
		a.closeScreensaver()
	})
	mygo.Power.OnUnlockScreen(func() {
		a.idle.resetScreensaverActive()
		a.closeScreensaver()
	})

	if cfg.Bool("firstRun", true) {
		a.showSettings()
	}
}

func (a *WallpaperApp) onConfigChanged(oldValue, newValue Config) {
	ConfigChanged.Broadcast(map[string]any(newValue))

	if oldValue != nil {
		if oldValue.Bool("autoStart", false) != newValue.Bool("autoStart", false) {
			go syncAutoLaunch(newValue)
		}
		if oldValue.Int("idleMinutes", 5) != newValue.Int("idleMinutes", 5) ||
			oldValue.Int("idleSeconds", 0) != newValue.Int("idleSeconds", 0) {
			a.idle.setThreshold(newValue.Int("idleMinutes", 5), newValue.Int("idleSeconds", 0))
		}
		if oldValue.Bool("skipIfFullscreen", true) != newValue.Bool("skipIfFullscreen", true) {
			a.idle.setSkipIfFullscreen(newValue.Bool("skipIfFullscreen", true))
		}
	}
}

func writeCrashLog(message string) {
	userData, err := mygo.App.Path(mygo.PathUserData)
	if err != nil {
		return
	}
	file, err := os.OpenFile(
		userData+string(os.PathSeparator)+"crash.log",
		os.O_CREATE|os.O_WRONLY|os.O_APPEND,
		0o644,
	)
	if err != nil {
		return
	}
	defer file.Close()
	_, _ = fmt.Fprintf(file, "[%s] %s\n", time.Now().UTC().Format(time.RFC3339Nano), message)
}

func isAppNavigationURL(raw string) bool {
	parsed, err := url.Parse(raw)
	if err != nil {
		return false
	}
	switch parsed.Scheme {
	case "mygo":
		return parsed.Host == "localhost"
	case "http":
		if parsed.Host == "mygo.localhost" {
			return true
		}
		// Vite dev server used by `mygo dev`.
		return parsed.Host == "localhost:5174" || parsed.Host == "127.0.0.1:5174"
	}
	return false
}

func (a *WallpaperApp) hardenPage(win *mygo.Window) {
	page := win.Page()
	if page == nil {
		return
	}
	// The app needs no camera, microphone, notifications or geolocation.
	page.SetPermissionHandler(func(mygo.PermissionRequest) bool {
		return false
	})
	page.SetWindowOpenHandler(func(req mygo.WindowOpenRequest) *mygo.WindowOptions {
		if req.UserInitiated && isAllowedExternalURL(req.URL) {
			target := req.URL
			go func() {
				if err := mygo.Shell.OpenExternal(target); err != nil {
					log.Printf("打开外部链接失败: %v", err)
				}
			}()
		}
		return nil
	})
	page.OnWillNavigate(func(e *mygo.NavigateEvent) {
		if isAppNavigationURL(e.URL) {
			return
		}
		e.PreventDefault()
		if e.UserInitiated && isAllowedExternalURL(e.URL) {
			target := e.URL
			go func() {
				if err := mygo.Shell.OpenExternal(target); err != nil {
					log.Printf("打开外部链接失败: %v", err)
				}
			}()
		}
	})
}

func (a *WallpaperApp) attachRendererRecovery(win *mygo.Window, label string, reload func()) {
	page := win.Page()
	if page == nil {
		return
	}
	var mu sync.Mutex
	crashCount := 0
	var lastCrashAt time.Time

	page.OnRenderProcessGone(func(reason string) {
		now := time.Now()
		mu.Lock()
		if now.Sub(lastCrashAt) > time.Minute {
			crashCount = 0
		}
		crashCount++
		lastCrashAt = now
		count := crashCount
		mu.Unlock()

		writeCrashLog(fmt.Sprintf("%s renderer gone: %s (attempt %d)", label, reason, count))
		if count > 3 {
			writeCrashLog(fmt.Sprintf("%s renderer crashed repeatedly; giving up", label))
			if !win.IsDestroyed() {
				win.Destroy()
			}
			return
		}

		delay := time.Duration(count) * time.Second
		if delay > 5*time.Second {
			delay = 5 * time.Second
		}
		go func() {
			time.Sleep(delay)
			if !win.IsDestroyed() {
				reload()
			}
		}()
	})
}

func (a *WallpaperApp) showSettings() {
	a.wmMu.Lock()
	existing := a.settingsWindow
	if existing != nil && !existing.IsDestroyed() {
		a.wmMu.Unlock()
		existing.Show()
		existing.Focus()
		return
	}
	a.wmMu.Unlock()

	primary := mygo.Screen.PrimaryDisplay()
	workWidth, workHeight := primary.WorkArea.Width, primary.WorkArea.Height
	if workWidth <= 0 || workHeight <= 0 {
		workWidth, workHeight = primary.Bounds.Width, primary.Bounds.Height
	}
	if workWidth <= 0 {
		workWidth = 920
	}
	if workHeight <= 0 {
		workHeight = 760
	}
	width := minInt(920, maxInt(720, workWidth-40))
	height := minInt(760, maxInt(540, workHeight-40))

	win := mygo.NewWindow(mygo.WindowOptions{
		Title:             "壁纸屏保设置",
		URL:               "/?window=settings",
		Width:             width,
		Height:            height,
		MinWidth:          720,
		MinHeight:         540,
		TitleBarStyle:     mygo.TitleBarHidden,
		TitleBarHeight:    38,
		HideWindowButtons: true,
		BackgroundColor:   "#f5f5f7",
		Page: mygo.PageOptions{
			DevTools: mygo.DevToolsAuto,
		},
	})

	a.wmMu.Lock()
	a.settingsWindow = win
	a.wmMu.Unlock()

	a.hardenPage(win)
	page := win.Page()
	a.attachRendererRecovery(win, "Settings", func() {
		if page != nil {
			page.Reload()
		}
	})

	win.OnClose(func(e *mygo.CloseEvent) {
		if !a.quitting.Load() {
			e.PreventDefault()
			win.Hide()
		}
	})
	win.OnClosed(func() {
		a.wmMu.Lock()
		if a.settingsWindow == win {
			a.settingsWindow = nil
		}
		a.wmMu.Unlock()
	})
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func (a *WallpaperApp) createScreensaverWindow(display mygo.Display) *mygo.Window {
	bounds := display.Bounds
	win := mygo.NewWindow(mygo.WindowOptions{
		Title:           "壁纸屏保",
		URL:             "/?window=screensaver",
		X:               bounds.X,
		Y:               bounds.Y,
		Width:           bounds.Width,
		Height:          bounds.Height,
		Frameless:       true,
		FullScreen:      true,
		AlwaysOnTop:     true,
		SkipTaskbar:     true,
		DisableResize:   true,
		DisableMove:     true,
		DisableMinimize: true,
		DisableMaximize: true,
		BackgroundColor: "#000000",
		Page: mygo.PageOptions{
			Autoplay:             mygo.AutoplayAllow,
			BackgroundThrottling: mygo.ThrottlingOff,
			DevTools:             mygo.DevToolsAuto,
		},
	})

	a.wmMu.Lock()
	a.screensaverWindows = append(a.screensaverWindows, win)
	a.wmMu.Unlock()

	a.hardenPage(win)
	page := win.Page()
	a.attachRendererRecovery(win, fmt.Sprintf("Screensaver[%d]", display.ID), func() {
		if page != nil {
			page.Reload()
		}
	})

	win.OnClosed(func() {
		a.wmMu.Lock()
		next := a.screensaverWindows[:0]
		for _, w := range a.screensaverWindows {
			if w != win {
				next = append(next, w)
			}
		}
		a.screensaverWindows = next
		empty := len(a.screensaverWindows) == 0
		a.wmMu.Unlock()
		if empty {
			a.idle.resetScreensaverActive()
		}
	})
	return win
}

func (a *WallpaperApp) showScreensaver() {
	a.screensaverOpMu.Lock()
	defer a.screensaverOpMu.Unlock()

	a.wmMu.Lock()
	alive := make([]*mygo.Window, 0, len(a.screensaverWindows))
	for _, win := range a.screensaverWindows {
		if !win.IsDestroyed() {
			alive = append(alive, win)
		}
	}
	a.wmMu.Unlock()

	if len(alive) > 0 {
		for _, win := range alive {
			win.Show()
			win.SetAlwaysOnTop(true)
		}
		alive[0].Focus()
		return
	}

	displays := mygo.Screen.Displays()
	if len(displays) == 0 {
		return
	}
	primary := mygo.Screen.PrimaryDisplay()

	var primaryWindow *mygo.Window
	for _, display := range displays {
		win := a.createScreensaverWindow(display)
		if display.ID == primary.ID {
			primaryWindow = win
		}
	}

	a.wmMu.Lock()
	candidates := append([]*mygo.Window(nil), a.screensaverWindows...)
	a.wmMu.Unlock()
	if primaryWindow == nil && len(candidates) > 0 {
		primaryWindow = candidates[0]
	}
	if primaryWindow != nil && !primaryWindow.IsDestroyed() {
		primaryWindow.Focus()
	}
}

func (a *WallpaperApp) closeScreensaver() {
	a.screensaverOpMu.Lock()
	defer a.screensaverOpMu.Unlock()

	a.wmMu.Lock()
	windows := append([]*mygo.Window(nil), a.screensaverWindows...)
	a.wmMu.Unlock()
	if len(windows) == 0 {
		a.idle.resetScreensaverActive()
		return
	}
	for _, win := range windows {
		if !win.IsDestroyed() {
			win.Close()
		}
	}
}

func (a *WallpaperApp) showTutorial() {
	a.wmMu.Lock()
	existing := a.tutorialWindow
	if existing != nil && !existing.IsDestroyed() {
		a.wmMu.Unlock()
		existing.Show()
		existing.Focus()
		return
	}
	a.wmMu.Unlock()

	win := mygo.NewWindow(mygo.WindowOptions{
		Title:           "新手教程",
		URL:             "/tutorial.html",
		Width:           760,
		Height:          800,
		AutoHideMenuBar: true,
	})
	a.wmMu.Lock()
	a.tutorialWindow = win
	a.wmMu.Unlock()

	a.hardenPage(win)
	win.OnClosed(func() {
		a.wmMu.Lock()
		if a.tutorialWindow == win {
			a.tutorialWindow = nil
		}
		a.wmMu.Unlock()
	})
}

func (a *WallpaperApp) buildTrayMenu() *mygo.Menu {
	cfg := a.currentConfig()
	return mygo.NewMenu([]*mygo.MenuItem{
		{
			Label: "设置",
			Click: func(*mygo.MenuItem, *mygo.Window) {
				a.closeScreensaver()
				a.showSettings()
			},
		},
		{
			Label: "立即预览",
			Click: func(*mygo.MenuItem, *mygo.Window) {
				go a.showScreensaver()
			},
		},
		{
			Label: "新手教程",
			Click: func(*mygo.MenuItem, *mygo.Window) {
				go a.showTutorial()
			},
		},
		mygo.Separator(),
		{
			Label:   "开机自启",
			Type:    mygo.MenuItemCheckbox,
			Checked: cfg.Bool("autoStart", false),
			Click: func(item *mygo.MenuItem, _ *mygo.Window) {
				if store := a.configStore(); store != nil {
					store.SetConfig("autoStart", item.IsChecked())
				}
			},
		},
		mygo.Separator(),
		{
			Label: "退出",
			Click: func(*mygo.MenuItem, *mygo.Window) {
				mygo.App.Quit()
			},
		},
	})
}

func (a *WallpaperApp) createTray() {
	tray, err := mygo.NewTray(mygo.TrayOptions{
		ID:      "main",
		Icon:    trayIconPNG,
		ToolTip: "壁纸屏保",
	})
	if err != nil {
		log.Printf("创建托盘失败: %v", err)
		return
	}
	a.trayMu.Lock()
	a.tray = tray
	a.trayMu.Unlock()

	// MyGo's tray with no permanent menu delivers primary clicks to OnClick
	// and lets us pop up the menu only on secondary click.
	tray.OnClick(func() {
		go func() {
			a.closeScreensaver()
			a.showSettings()
		}()
	})
	tray.OnRightClick(func() {
		a.trayMu.Lock()
		t := a.tray
		a.trayMu.Unlock()
		if t == nil {
			return
		}
		t.SetMenu(a.buildTrayMenu())
		defer t.SetMenu(nil)
		t.PopUpMenu()
	})
}

func (a *WallpaperApp) destroyTray() {
	a.trayMu.Lock()
	t := a.tray
	a.tray = nil
	a.trayMu.Unlock()
	if t != nil {
		t.Destroy()
	}
}
