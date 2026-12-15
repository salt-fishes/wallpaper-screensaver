package main

import (
	"log"
	"os"
	"os/exec"
	"runtime"
	"sync"

	"github.com/egoist/mygo"
)

const legacyAutoLaunchValue = "WallpaperScreensaver"

const disableRegistryEnv = "WALLPAPER_SCREENSAVER_NO_REGISTRY"

var autoLaunchMu sync.Mutex

func registrySideEffectsDisabled() bool {
	// Development builds should not rewrite the user's startup entries, and
	// the environment switch lets automated UI checks run isolated.
	return mygo.IsDev() || os.Getenv(disableRegistryEnv) == "1"
}

// syncAutoLaunch keeps MyGo's Windows Run entry in sync with config.autoStart.
func syncAutoLaunch(cfg Config) {
	if registrySideEffectsDisabled() {
		return
	}
	autoLaunchMu.Lock()
	defer autoLaunchMu.Unlock()

	want := cfg.Bool("autoStart", false)
	current := mygo.App.OpenAtLogin()
	if current == want {
		return
	}
	if err := mygo.App.SetOpenAtLogin(want); err != nil {
		log.Printf("同步开机自启失败: %v", err)
	}
}

// cleanupLegacyAutoLaunch removes the Run entry written by the Electron build.
// MyGo writes its own entry under the app identifier, so this never touches
// the new entry.
func cleanupLegacyAutoLaunch() {
	if runtime.GOOS != "windows" || registrySideEffectsDisabled() {
		return
	}
	cleanupRegValue(`HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, legacyAutoLaunchValue)
	cleanupRegValue(`HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run`, legacyAutoLaunchValue)
}

func cleanupRegValue(key, value string) {
	cmd := exec.Command("reg.exe", "delete", key, "/v", value, "/f")
	hideChildWindow(cmd)
	// A missing value is the normal case; ignore errors.
	_ = cmd.Run()
}
