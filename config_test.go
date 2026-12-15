package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func writeJSONFile(t *testing.T, path string, value any) {
	t.Helper()
	data, err := json.Marshal(value)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, data, 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestConfigLoadMergesDefaultsAndRemovesStaleKeys(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "config.json")
	writeJSONFile(t, path, map[string]any{
		"themeSchema":       currentThemeSchema,
		"clockPreset":       "orbit",
		"idleMinutes":       12,
		"customQuotes":      []string{"hello"},
		"outlineWidth":      4,
		"lastVersion":       "3.0.0",
		"smokeTestOptional": "kept",
	})

	store := &configStore{path: path, data: defaultConfig()}
	store.load()
	cfg := store.snapshot()

	if got := cfg.Int("idleMinutes", 0); got != 12 {
		t.Fatalf("idleMinutes = %d, want 12", got)
	}
	if got := cfg.Bool("kenBurns", false); !got {
		t.Fatal("default kenBurns was not merged")
	}
	for _, stale := range []string{"outlineWidth", "lastVersion"} {
		if _, ok := cfg[stale]; ok {
			t.Errorf("stale key %q was not removed", stale)
		}
	}
	if got := cfg.String("smokeTestOptional", ""); got != "kept" {
		t.Errorf("unknown key should be preserved, got %q", got)
	}
}

func TestConfigThemeMigration(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "config.json")
	// 4.0.1 paper theme still using the old dark default colour.
	writeJSONFile(t, path, map[string]any{
		"themeSchema": 2,
		"clockPreset": "riso",
		"clockColor":  "#183C8F",
	})

	store := &configStore{path: path, data: defaultConfig()}
	store.load()
	cfg := store.snapshot()

	if got := cfg.Int("themeSchema", 0); got != currentThemeSchema {
		t.Errorf("themeSchema = %d, want %d", got, currentThemeSchema)
	}
	if got := cfg.String("clockColor", ""); got != "#F4EAD8" {
		t.Errorf("clockColor = %q, want paper colour", got)
	}
}

func TestConfigThemeMigrationCustomColorKept(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "config.json")
	writeJSONFile(t, path, map[string]any{
		"themeSchema": 2,
		"clockPreset": "riso",
		"clockColor":  "#123456",
	})

	store := &configStore{path: path, data: defaultConfig()}
	store.load()
	if got := store.snapshot().String("clockColor", ""); got != "#123456" {
		t.Errorf("custom colour should be kept, got %q", got)
	}
}

func TestConfigLegacyThemeMapping(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "config.json")
	writeJSONFile(t, path, map[string]any{
		"clockPreset": "noir",
		"clockPosition": map[string]any{
			"x": 0.2,
			"y": 0.8,
		},
	})

	store := &configStore{path: path, data: defaultConfig()}
	store.load()
	cfg := store.snapshot()
	if got := cfg.String("clockPreset", ""); got != "cinema" {
		t.Errorf("clockPreset = %q, want cinema", got)
	}
	if got := cfg.String("clockColor", ""); got != "#D33A2C" {
		t.Errorf("clockColor = %q, want #D33A2C", got)
	}
	if !cfg.Bool("themeMigratedTo4", false) {
		t.Error("themeMigratedTo4 should be true")
	}
	pos := cfg.Object("clockPosition")
	if pos == nil || pos["x"] != 0.5 || pos["y"] != 0.5 {
		t.Errorf("clockPosition should reset to center, got %#v", pos)
	}
}

func TestConfigUnknownThemeFallsBackToOrbit(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "config.json")
	writeJSONFile(t, path, map[string]any{
		"themeSchema": 1,
		"clockPreset": "unknown-theme",
	})
	store := &configStore{path: path, data: defaultConfig()}
	store.load()
	cfg := store.snapshot()
	if got := cfg.String("clockPreset", ""); got != "orbit" {
		t.Errorf("clockPreset = %q, want orbit", got)
	}
	if got := cfg.String("clockColor", ""); got != "#EAF1FF" {
		t.Errorf("clockColor = %q, want orbit default", got)
	}
}

func TestConfigImportsLegacyElectronFile(t *testing.T) {
	configRoot := t.TempDir()
	t.Setenv("APPDATA", configRoot)
	legacyDir := filepath.Join(configRoot, "wallpaper-screensaver")
	writeJSONFile(t, filepath.Join(legacyDir, "wallpaper-screensaver-config.json"), map[string]any{
		"wallpaperPath": `C:\Wallpapers`,
		"themeSchema":   2,
		"clockPreset":   "herbarium",
		"clockColor":    "#2F3A2A",
	})

	newPath := filepath.Join(t.TempDir(), "wallpaper-screensaver-config.json")
	store := &configStore{path: newPath, data: defaultConfig()}
	store.load()
	cfg := store.snapshot()

	if got := cfg.String("wallpaperPath", ""); got != `C:\Wallpapers` {
		t.Errorf("wallpaperPath = %q, want imported value", got)
	}
	if got := cfg.String("clockColor", ""); got != "#F1EBDD" {
		t.Errorf("clockColor = %q, want migrated paper colour", got)
	}
	if _, err := os.Stat(newPath); err != nil {
		t.Errorf("migrated config should be persisted: %v", err)
	}
}

func TestConfigSetBroadcastsAndPersists(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "config.json")
	store := &configStore{path: path, data: defaultConfig()}
	var gotOld, gotNew Config
	store.setOnChange(func(oldValue, newValue Config) {
		gotOld = oldValue
		gotNew = newValue
	})

	result := store.SetConfig("idleSeconds", 30)
	if got := result.Int("idleSeconds", 0); got != 30 {
		t.Fatalf("set result idleSeconds = %d", got)
	}
	if gotOld == nil || gotNew == nil {
		t.Fatal("onChange was not called")
	}
	if gotOld.Int("idleSeconds", 0) != 0 || gotNew.Int("idleSeconds", 0) != 30 {
		t.Errorf("old/new mismatch: %v -> %v", gotOld, gotNew)
	}

	reloaded := &configStore{path: path, data: defaultConfig()}
	reloaded.load()
	if got := reloaded.snapshot().Int("idleSeconds", 0); got != 30 {
		t.Errorf("persisted idleSeconds = %d, want 30", got)
	}
}
