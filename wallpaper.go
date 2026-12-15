package main

import (
	"log"
	"mime"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"

	"github.com/egoist/mygo"
)

type WallpaperFile struct {
	Name string `json:"name"`
	Path string `json:"path"`
	Type string `json:"type"`
	Src  string `json:"src"`
}

const (
	maxWallpaperFiles = 5000
	maxScanDepth      = 5
)

var imageExts = map[string]bool{
	".jpg":  true,
	".jpeg": true,
	".png":  true,
	".webp": true,
	".bmp":  true,
}

var videoExts = map[string]bool{
	".mp4":  true,
	".webm": true,
	".mkv":  true,
	".avi":  true,
	".hevc": true,
	".h265": true,
	".mov":  true,
}

var mimeTypes = map[string]string{
	".jpg":  "image/jpeg",
	".jpeg": "image/jpeg",
	".png":  "image/png",
	".webp": "image/webp",
	".bmp":  "image/bmp",
	".mp4":  "video/mp4",
	".webm": "video/webm",
	".mkv":  "video/x-matroska",
	".mov":  "video/quicktime",
	".avi":  "video/x-msvideo",
}

var allowedWallpaperSet = struct {
	sync.RWMutex
	paths map[string]struct{}
}{paths: make(map[string]struct{})}

func normalizeWallpaperPath(filePath string) string {
	resolved, err := filepath.Abs(filePath)
	if err != nil {
		resolved = filepath.Clean(filePath)
	}
	return resolved
}

func wallpaperPathKey(filePath string) string {
	normalized := normalizeWallpaperPath(filePath)
	if runtime.GOOS == "windows" {
		return strings.ToLower(normalized)
	}
	return normalized
}

func allowWallpaperPath(filePath string) {
	key := wallpaperPathKey(filePath)
	allowedWallpaperSet.Lock()
	allowedWallpaperSet.paths[key] = struct{}{}
	allowedWallpaperSet.Unlock()
}

func isWallpaperPathAllowed(filePath string) bool {
	key := wallpaperPathKey(filePath)
	allowedWallpaperSet.RLock()
	_, ok := allowedWallpaperSet.paths[key]
	allowedWallpaperSet.RUnlock()
	return ok
}

func toWallpaperURL(filePath string) string {
	resolved := normalizeWallpaperPath(filePath)
	encoded := url.PathEscape(resolved)
	// On Windows MyGo serves custom schemes through WebView2 at
	// http://<scheme>.localhost, while other platforms use <scheme>://localhost.
	if runtime.GOOS == "windows" {
		return "http://wallpaper.localhost/" + encoded
	}
	return "wallpaper://localhost/" + encoded
}

func wallpaperHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	escaped := strings.TrimPrefix(r.URL.EscapedPath(), "/")
	rawPath, err := url.PathUnescape(escaped)
	if err != nil {
		http.Error(w, "Bad request", http.StatusBadRequest)
		return
	}
	filePath := normalizeWallpaperPath(rawPath)
	if !isWallpaperPathAllowed(filePath) {
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}

	file, err := os.Open(filePath)
	if err != nil {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}
	defer file.Close()

	info, err := file.Stat()
	if err != nil || info.IsDir() {
		http.Error(w, "Not found", http.StatusNotFound)
		return
	}

	ext := strings.ToLower(filepath.Ext(filePath))
	if mimeType, ok := mimeTypes[ext]; ok {
		w.Header().Set("Content-Type", mimeType)
	} else if detected := mime.TypeByExtension(ext); detected != "" {
		w.Header().Set("Content-Type", detected)
	}
	w.Header().Set("Accept-Ranges", "bytes")
	http.ServeContent(w, r, filepath.Base(filePath), info.ModTime(), file)
}

func registerWallpaperProtocol() {
	if err := mygo.Protocol.HandleFunc("wallpaper", wallpaperHandler); err != nil {
		log.Printf("注册壁纸协议失败: %v", err)
	}
}

func scanWallpapers(cfg Config) []WallpaperFile {
	files := make([]WallpaperFile, 0)
	seen := make(map[string]bool)

	addFile := func(filePath string, fileType string) {
		normalized := normalizeWallpaperPath(filePath)
		key := wallpaperPathKey(normalized)
		if seen[key] {
			return
		}
		info, err := os.Stat(normalized)
		if err != nil || info.IsDir() {
			return
		}
		seen[key] = true
		allowWallpaperPath(normalized)
		files = append(files, WallpaperFile{
			Name: filepath.Base(normalized),
			Path: normalized,
			Type: fileType,
			Src:  toWallpaperURL(normalized),
		})
	}

	var scanDirectory func(dir string, depth int)
	scanDirectory = func(dir string, depth int) {
		if depth > maxScanDepth || len(files) >= maxWallpaperFiles {
			return
		}
		entries, err := os.ReadDir(dir)
		if err != nil {
			return
		}
		for _, entry := range entries {
			if len(files) >= maxWallpaperFiles {
				return
			}
			name := entry.Name()
			if strings.HasPrefix(name, ".") {
				continue
			}
			fullPath := filepath.Join(dir, name)
			if entry.IsDir() {
				scanDirectory(fullPath, depth+1)
				continue
			}
			if !entry.Type().IsRegular() {
				continue
			}
			ext := strings.ToLower(filepath.Ext(name))
			fileType := ""
			if imageExts[ext] {
				fileType = "image"
			} else if videoExts[ext] {
				fileType = "video"
			}
			if fileType != "" {
				addFile(fullPath, fileType)
			}
		}
	}

	if wallpaperPath := cfg.String("wallpaperPath", ""); wallpaperPath != "" {
		scanDirectory(wallpaperPath, 0)
	}
	for _, imgPath := range cfg.StringSlice("extraImages") {
		addFile(imgPath, "image")
	}
	for _, vidPath := range cfg.StringSlice("extraVideos") {
		addFile(vidPath, "video")
	}
	return files
}
