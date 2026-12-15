package main

import (
	"context"
	_ "embed"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	"github.com/egoist/mygo"
)

//go:embed fullscreen_check.ps1
var embeddedFullscreenScript string

const (
	fullscreenCheckCache = 4 * time.Second
	fullscreenTimeout    = 4 * time.Second
)

type fullscreenDetector struct {
	mu            sync.Mutex
	scriptPath    string
	lastCheckAt   time.Time
	lastResult    bool
	inFlight      chan struct{}
	failureLogged bool
}

func newFullscreenDetector() *fullscreenDetector {
	return &fullscreenDetector{}
}

func (d *fullscreenDetector) ensureScript() (string, error) {
	d.mu.Lock()
	if d.scriptPath != "" {
		path := d.scriptPath
		if _, err := os.Stat(path); err == nil {
			d.mu.Unlock()
			return path, nil
		}
	}
	d.mu.Unlock()

	userData, err := mygo.App.Path(mygo.PathUserData)
	if err != nil {
		return "", err
	}
	target := filepath.Join(userData, "fullscreen-check.ps1")
	existing, _ := os.ReadFile(target)
	if string(existing) != embeddedFullscreenScript {
		if err := os.WriteFile(target, []byte(embeddedFullscreenScript), 0o644); err != nil {
			return "", err
		}
	}
	d.mu.Lock()
	d.scriptPath = target
	d.mu.Unlock()
	return target, nil
}

func (d *fullscreenDetector) execute(scriptPath string) bool {
	ctx, cancel := context.WithTimeout(context.Background(), fullscreenTimeout)
	defer cancel()

	cmd := exec.CommandContext(
		ctx,
		"powershell.exe",
		"-NoProfile",
		"-NonInteractive",
		"-ExecutionPolicy",
		"Bypass",
		"-File",
		scriptPath,
	)
	hideChildWindow(cmd)
	output, err := cmd.Output()
	if err != nil {
		d.mu.Lock()
		shouldLog := !d.failureLogged
		d.failureLogged = true
		d.mu.Unlock()
		if shouldLog {
			log.Printf("全屏检测脚本执行失败: %v", err)
		}
		return false
	}
	d.mu.Lock()
	d.failureLogged = false
	d.mu.Unlock()
	return strings.TrimSpace(string(output)) == "True"
}

// isOtherAppFullscreen returns true only when another application is genuinely
// fullscreen. Calls are single-flight and cached for a few seconds, mirroring
// the Electron implementation.
func (d *fullscreenDetector) isOtherAppFullscreen() bool {
	if runtime.GOOS != "windows" {
		return false
	}

	now := time.Now()
	d.mu.Lock()
	if !d.lastCheckAt.IsZero() && now.Sub(d.lastCheckAt) < fullscreenCheckCache {
		result := d.lastResult
		d.mu.Unlock()
		return result
	}
	if d.inFlight != nil {
		ch := d.inFlight
		d.mu.Unlock()
		<-ch
		d.mu.Lock()
		result := d.lastResult
		d.mu.Unlock()
		return result
	}
	ch := make(chan struct{})
	d.inFlight = ch
	d.mu.Unlock()

	result := false
	scriptPath, err := d.ensureScript()
	if err != nil {
		d.mu.Lock()
		shouldLog := !d.failureLogged
		d.failureLogged = true
		d.mu.Unlock()
		if shouldLog {
			log.Printf("准备全屏检测脚本失败: %v", err)
		}
	} else {
		result = d.execute(scriptPath)
	}

	d.mu.Lock()
	d.lastCheckAt = time.Now()
	d.lastResult = result
	d.inFlight = nil
	close(ch)
	d.mu.Unlock()
	return result
}
