package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestWallpaperScanAndServe(t *testing.T) {
	root := t.TempDir()
	imagePath := filepath.Join(root, "photo.jpg")
	videoPath := filepath.Join(root, "clip.mp4")
	if err := os.WriteFile(imagePath, []byte("0123456789"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(videoPath, []byte("video"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(root, ".hidden.jpg"), []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(root, "notes.txt"), []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	nested := filepath.Join(root, "a", "b")
	if err := os.MkdirAll(nested, 0o755); err != nil {
		t.Fatal(err)
	}
	nestedImage := filepath.Join(nested, "deep.png")
	if err := os.WriteFile(nestedImage, []byte("png"), 0o644); err != nil {
		t.Fatal(err)
	}

	cfg := defaultConfig()
	cfg["wallpaperPath"] = root
	files := scanWallpapers(cfg)
	if len(files) != 3 {
		t.Fatalf("scanned %d files, want 3: %#v", len(files), files)
	}
	byPath := make(map[string]WallpaperFile)
	for _, f := range files {
		byPath[normalizeWallpaperPath(f.Path)] = f
	}
	if f, ok := byPath[normalizeWallpaperPath(imagePath)]; !ok || f.Type != "image" || !strings.Contains(f.Src, "wallpaper.localhost") && !strings.Contains(f.Src, "wallpaper://") {
		t.Errorf("unexpected image entry: %#v", f)
	}
	if f, ok := byPath[normalizeWallpaperPath(videoPath)]; !ok || f.Type != "video" {
		t.Errorf("unexpected video entry: %#v", f)
	}
	if f, ok := byPath[normalizeWallpaperPath(nestedImage)]; !ok || f.Type != "image" {
		t.Errorf("unexpected nested entry: %#v", f)
	}
	if !isWallpaperPathAllowed(imagePath) {
		t.Fatal("scanned file should be added to allowlist")
	}

	req := httptest.NewRequest(http.MethodGet, "http://wallpaper.localhost/"+url.PathEscape(normalizeWallpaperPath(imagePath)), nil)
	req.Header.Set("Range", "bytes=2-5")
	rec := httptest.NewRecorder()
	wallpaperHandler(rec, req)
	resp := rec.Result()
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusPartialContent {
		t.Fatalf("status = %d, want 206, body=%q", resp.StatusCode, rec.Body.String())
	}
	body, _ := io.ReadAll(resp.Body)
	if string(body) != "2345" {
		t.Errorf("range body = %q, want 2345", body)
	}
	if ct := resp.Header.Get("Content-Type"); ct != "image/jpeg" {
		t.Errorf("Content-Type = %q, want image/jpeg", ct)
	}

	notAllowed := httptest.NewRequest(http.MethodGet, "http://wallpaper.localhost/"+url.PathEscape(filepath.Join(root, "notes.txt")), nil)
	rec = httptest.NewRecorder()
	wallpaperHandler(rec, notAllowed)
	if rec.Code != http.StatusForbidden {
		t.Errorf("disallowed status = %d, want 403", rec.Code)
	}
}

func TestWallpaperScanExtraFiles(t *testing.T) {
	dir := t.TempDir()
	extraImage := filepath.Join(dir, "extra.custom")
	if err := os.WriteFile(extraImage, []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	cfg := defaultConfig()
	cfg["extraImages"] = []string{extraImage}
	files := scanWallpapers(cfg)
	if len(files) != 1 || files[0].Type != "image" {
		t.Fatalf("extra image not scanned: %#v", files)
	}
}
