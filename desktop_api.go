package main

import (
	"context"
	"log"
	"net/url"

	"github.com/egoist/mygo"
)

var ConfigChanged = mygo.NewEvent[map[string]any]("configChanged")

type ScreenSize struct {
	Width  int     `json:"width"`
	Height int     `json:"height"`
	Ratio  float64 `json:"ratio"`
}

// Desktop is the service bound to the frontend by MyGo. The generated
// TypeScript client in src/mygo.ts mirrors these methods.
type Desktop struct {
	app *WallpaperApp
}

func (d *Desktop) GetConfig() map[string]any {
	return map[string]any(d.app.currentConfig())
}

func (d *Desktop) SetConfig(key string, value any) map[string]any {
	store := d.app.configStore()
	if store == nil {
		return map[string]any(defaultConfig())
	}
	return map[string]any(store.SetConfig(key, value))
}

func (d *Desktop) SetConfigs(patch map[string]any) map[string]any {
	store := d.app.configStore()
	if store == nil {
		return map[string]any(defaultConfig())
	}
	return map[string]any(store.SetConfigs(patch))
}

func (d *Desktop) OpenFolder(ctx context.Context) *string {
	paths, err := mygo.Dialog.Open(mygo.OpenDialogOptions{
		Parent:    mygo.CallerWindow(ctx),
		Directory: true,
	})
	if err != nil {
		log.Printf("打开文件夹选择框失败: %v", err)
		return nil
	}
	if len(paths) == 0 {
		return nil
	}
	selected := paths[0]
	return &selected
}

func (d *Desktop) OpenImages(ctx context.Context) []string {
	paths, err := mygo.Dialog.Open(mygo.OpenDialogOptions{
		Parent:   mygo.CallerWindow(ctx),
		Multiple: true,
		Filters: []mygo.FileFilter{{
			Name:       "图片",
			Extensions: []string{"jpg", "jpeg", "png", "webp", "bmp"},
		}},
	})
	if err != nil {
		log.Printf("打开图片选择框失败: %v", err)
		return []string{}
	}
	if paths == nil {
		return []string{}
	}
	return paths
}

func (d *Desktop) OpenVideos(ctx context.Context) []string {
	paths, err := mygo.Dialog.Open(mygo.OpenDialogOptions{
		Parent:   mygo.CallerWindow(ctx),
		Multiple: true,
		Filters: []mygo.FileFilter{{
			Name:       "视频",
			Extensions: []string{"mp4", "webm", "mkv", "avi", "hevc", "h265", "mov"},
		}},
	})
	if err != nil {
		log.Printf("打开视频选择框失败: %v", err)
		return []string{}
	}
	if paths == nil {
		return []string{}
	}
	return paths
}

func (d *Desktop) ScanWallpaper() []WallpaperFile {
	store := d.app.configStore()
	if store == nil {
		return []WallpaperFile{}
	}
	return scanWallpapers(store.snapshot())
}

func (d *Desktop) GetVersion() string {
	return mygo.App.Version()
}

func (d *Desktop) CheckUpdate() UpdateResult {
	return checkForUpdate(mygo.App.Version())
}

func (d *Desktop) OpenExternal(rawURL string) bool {
	if !isAllowedExternalURL(rawURL) {
		return false
	}
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return false
	}
	if err := mygo.Shell.OpenExternal(parsed.String()); err != nil {
		log.Printf("打开外部链接失败: %v", err)
		return false
	}
	return true
}

func (d *Desktop) GetScreenSize() ScreenSize {
	display := mygo.Screen.PrimaryDisplay()
	width := display.Bounds.Width
	height := display.Bounds.Height
	if width <= 0 || height <= 0 {
		return ScreenSize{Width: 1920, Height: 1080, Ratio: 16.0 / 9.0}
	}
	return ScreenSize{
		Width:  width,
		Height: height,
		Ratio:  float64(width) / float64(height),
	}
}

func (d *Desktop) StartPreview() bool {
	d.app.showScreensaver()
	return true
}

func (d *Desktop) UserActivity() {
	d.app.closeScreensaver()
}
