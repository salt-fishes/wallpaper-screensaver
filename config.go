package main

import (
	"bytes"
	"encoding/json"
	"log"
	"os"
	"path/filepath"
	"sync"

	"github.com/egoist/mygo"
)

// Config is the persisted application configuration. It is kept as a JSON
// object (like the old electron-store file) so all existing keys and values
// survive the migration without a rigid Go struct having to track every UI
// field.
type Config map[string]any

func defaultConfig() Config {
	return Config{
		// 壁纸源
		"wallpaperPath": "",
		"extraImages":   []string{},
		"extraVideos":   []string{},

		// 闲置触发
		"idleMinutes":      5,
		"idleSeconds":      0,
		"skipIfFullscreen": true,

		// 视频设置
		"videoBehavior": "loop",
		"volume":        0,

		// 壁纸展示
		"switchInterval":   30,
		"transitionEffect": "fade",
		"imageFit":         "cover",
		"wallpaperFilter":  "none",
		"filterIntensity":  30,
		"kenBurns":         true,
		"kenBurnsSpeed":    45,

		// 时钟样式
		"showTime":        true,
		"showDate":        true,
		"clockPreset":     "orbit",
		"clockColor":      "#EAF1FF",
		"clockFormat":     "24h",
		"showSeconds":     true,
		"clockPosition":   map[string]any{"x": 0.5, "y": 0.5},
		"autoColor":       false,
		"performanceMode": false,

		// 主题数据迁移（4.0 构图重做 / 4.0.2 主题透明化）
		"themeSchema":      3,
		"themeMigratedTo4": false,

		// 信息展示
		"showWeather":   false,
		"showLunar":     false,
		"showQuote":     false,
		"customQuotes":  []string{},
		"showBattery":   false,
		"showCountdown": false,
		"countdowns":    []any{},

		// 通用
		"autoStart": false,
		"firstRun":  true,
	}
}

var staleConfigKeys = []string{
	"clockStyle",
	"clockAlign",
	"clockFont",
	"clockFontSize",
	"glassBlur",
	"glassOpacity",
	"glassRadius",
	"showClock",
	"showAudioVisualizer",
	"lastVersion",
	// 4.0 移除的主题专属微调键
	"monoAccent",
	"monoBorder",
	"outlineWidth",
	"outlineGlow",
	"brutBorderW",
	"brutBorderC",
	"auroraSpeed",
	"neonColor",
	"neonIntensity",
	"liquidSheen",
	"swissWeight",
	"swissSpacing",
	"posterCondense",
	"typeWeight",
	"typeTracking",
	"typeRule",
	"noirOpacity",
	"paperTone",
	"inkOpacity",
	"solarWarmth",
	"solarGlow",
}

const currentThemeSchema = 3

var validClockPresets = map[string]bool{
	"orbit":     true,
	"grid":      true,
	"cinema":    true,
	"horizon":   true,
	"riso":      true,
	"specimen":  true,
	"herbarium": true,
	"scroll":    true,
}

type themeMapping struct {
	id    string
	color string
}

var themeMigration = map[string]themeMapping{
	"swiss":   {id: "grid", color: "#F4F1EA"},
	"poster":  {id: "riso", color: "#F4EAD8"},
	"type":    {id: "specimen", color: "#F2EFE6"},
	"noir":    {id: "cinema", color: "#D33A2C"},
	"paper":   {id: "herbarium", color: "#F1EBDD"},
	"ink":     {id: "scroll", color: "#F1E7D0"},
	"frosted": {id: "orbit", color: "#EAF1FF"},
	"solar":   {id: "horizon", color: "#FFF3E2"},
}

var defaultThemeColors = map[string]string{
	"orbit":     "#EAF1FF",
	"grid":      "#F4F1EA",
	"cinema":    "#D33A2C",
	"horizon":   "#FFF3E2",
	"riso":      "#F4EAD8",
	"specimen":  "#F2EFE6",
	"herbarium": "#F1EBDD",
	"scroll":    "#F1E7D0",
}

// 4.0.1 纸面主题的默认深色主色。4.0.2 去掉纸面后，只迁移仍在用旧默认值的配置，
// 用户自己调过的颜色保持不变。
var legacyPaperThemeColors = map[string]string{
	"riso":      "#183C8F",
	"specimen":  "#161616",
	"herbarium": "#2F3A2A",
	"scroll":    "#1D1A16",
}

func (c Config) String(key, fallback string) string {
	if v, ok := c[key]; ok {
		if s, ok := v.(string); ok {
			return s
		}
	}
	return fallback
}

func (c Config) Bool(key string, fallback bool) bool {
	if v, ok := c[key]; ok {
		if b, ok := v.(bool); ok {
			return b
		}
	}
	return fallback
}

func (c Config) Int(key string, fallback int) int {
	v, ok := c[key]
	if !ok {
		return fallback
	}
	switch n := v.(type) {
	case int:
		return n
	case int32:
		return int(n)
	case int64:
		return int(n)
	case float32:
		return int(n)
	case float64:
		return int(n)
	case json.Number:
		i, err := n.Int64()
		if err == nil {
			return int(i)
		}
		f, err := n.Float64()
		if err == nil {
			return int(f)
		}
	}
	return fallback
}

func (c Config) StringSlice(key string) []string {
	v, ok := c[key]
	if !ok {
		return []string{}
	}
	switch list := v.(type) {
	case []string:
		return append([]string{}, list...)
	case []any:
		out := make([]string, 0, len(list))
		for _, item := range list {
			if s, ok := item.(string); ok {
				out = append(out, s)
			}
		}
		return out
	}
	return []string{}
}

func (c Config) Object(key string) map[string]any {
	if m, ok := c[key].(map[string]any); ok {
		return m
	}
	return nil
}

func cloneValue(v any) any {
	switch x := v.(type) {
	case Config:
		return map[string]any(cloneConfig(x))
	case map[string]any:
		out := make(map[string]any, len(x))
		for k, val := range x {
			out[k] = cloneValue(val)
		}
		return out
	case []any:
		out := make([]any, len(x))
		for i, val := range x {
			out[i] = cloneValue(val)
		}
		return out
	case []string:
		return append([]string{}, x...)
	case []map[string]any:
		out := make([]map[string]any, len(x))
		for i, val := range x {
			out[i] = cloneValue(val).(map[string]any)
		}
		return out
	default:
		return v
	}
}

func cloneConfig(c Config) Config {
	out := make(Config, len(c))
	for k, v := range c {
		out[k] = cloneValue(v)
	}
	return out
}

func decodeConfigFile(path string) (Config, error) {
	b, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	b = bytes.TrimPrefix(b, []byte{0xEF, 0xBB, 0xBF})
	var raw map[string]any
	if err := json.Unmarshal(b, &raw); err != nil {
		return nil, err
	}
	if raw == nil {
		raw = map[string]any{}
	}
	return Config(raw), nil
}

// findLegacyConfigPath locates the JSON file written by the Electron build.
func findLegacyConfigPath(currentPath string) string {
	base, err := os.UserConfigDir()
	if err != nil || base == "" {
		return ""
	}
	candidates := []string{
		// Packaged Electron app identifier; confirmed on this machine.
		filepath.Join(base, "wallpaper-screensaver", "wallpaper-screensaver-config.json"),
		// Unpackaged Electron defaults to the "Electron" app name.
		filepath.Join(base, "Electron", "wallpaper-screensaver-config.json"),
		filepath.Join(base, "WallpaperScreensaver", "wallpaper-screensaver-config.json"),
		filepath.Join(base, "Wallpaper Screensaver", "wallpaper-screensaver-config.json"),
	}
	for _, candidate := range candidates {
		if candidate == currentPath {
			continue
		}
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			return candidate
		}
	}
	return ""
}

func migrateThemeConfig(data Config) {
	storedPreset := data.String("clockPreset", "")
	if !validClockPresets[storedPreset] {
		mapped, ok := themeMigration[storedPreset]
		if !ok {
			mapped = themeMapping{
				id:    "orbit",
				color: defaultThemeColors["orbit"],
			}
		}
		data["clockPreset"] = mapped.id
		data["clockColor"] = mapped.color
		data["clockPosition"] = map[string]any{"x": 0.5, "y": 0.5}
		data["themeMigratedTo4"] = true
	}

	preset := data.String("clockPreset", "")
	if legacyColor, ok := legacyPaperThemeColors[preset]; ok {
		if data.String("clockColor", "") == legacyColor {
			data["clockColor"] = defaultThemeColors[preset]
		}
	}
	data["themeSchema"] = currentThemeSchema
}

type configStore struct {
	mu       sync.RWMutex
	path     string
	data     Config
	onChange func(oldValue, newValue Config)
}

func newConfigStore() (*configStore, error) {
	userData, err := mygo.App.Path(mygo.PathUserData)
	if err != nil {
		return nil, err
	}
	path := filepath.Join(userData, "wallpaper-screensaver-config.json")
	store := &configStore{path: path, data: defaultConfig()}
	store.load()
	return store, nil
}

func (s *configStore) load() {
	data := defaultConfig()
	existed := false
	var stored Config
	var err error

	if _, statErr := os.Stat(s.path); statErr == nil {
		stored, err = decodeConfigFile(s.path)
		if err != nil {
			log.Printf("读取配置失败，将尝试恢复默认值: %v", err)
		} else {
			existed = true
		}
	}

	if !existed {
		if legacyPath := findLegacyConfigPath(s.path); legacyPath != "" {
			stored, err = decodeConfigFile(legacyPath)
			if err != nil {
				log.Printf("导入旧 Electron 配置失败: %v", err)
			} else {
				existed = true
				log.Printf("已导入旧 Electron 配置: %s", legacyPath)
			}
		}
	}

	storedSchema := 0
	if existed {
		if v, ok := stored["themeSchema"]; ok {
			storedSchema = Config(stored).IntFromValue(v, 0)
		}
		// electron-store supplied defaults for missing keys before the app
		// read them. Do the same, then apply the keys stored in the file.
		for k, v := range stored {
			data[k] = cloneValue(v)
		}
	}

	for _, key := range staleConfigKeys {
		delete(data, key)
	}

	if !existed {
		data["themeSchema"] = currentThemeSchema
	} else if storedSchema != currentThemeSchema {
		migrateThemeConfig(data)
	}

	s.data = data
	if err := s.writeSnapshot(data); err != nil {
		log.Printf("写入配置失败: %v", err)
	}
}

func (c Config) IntFromValue(v any, fallback int) int {
	tmp := Config{"v": v}
	return tmp.Int("v", fallback)
}

func (s *configStore) snapshot() Config {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return cloneConfig(s.data)
}

func (s *configStore) setOnChange(fn func(oldValue, newValue Config)) {
	s.mu.Lock()
	s.onChange = fn
	s.mu.Unlock()
}

func (s *configStore) SetConfig(key string, value any) Config {
	return s.update(func(data Config) {
		data[key] = cloneValue(value)
	})
}

func (s *configStore) SetConfigs(patch map[string]any) Config {
	return s.update(func(data Config) {
		for key, value := range patch {
			data[key] = cloneValue(value)
		}
	})
}

func (s *configStore) update(fn func(Config)) Config {
	s.mu.Lock()
	oldValue := cloneConfig(s.data)
	fn(s.data)
	newValue := cloneConfig(s.data)
	callback := s.onChange
	s.mu.Unlock()

	if err := s.writeSnapshot(newValue); err != nil {
		log.Printf("写入配置失败: %v", err)
	}
	if callback != nil {
		callback(oldValue, newValue)
	}
	return newValue
}

func (s *configStore) writeSnapshot(data Config) error {
	encoded, err := json.MarshalIndent(data, "", "\t")
	if err != nil {
		return err
	}
	encoded = append(encoded, '\n')
	dir := filepath.Dir(s.path)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".wallpaper-config-*.tmp")
	if err != nil {
		return err
	}
	tmpName := tmp.Name()
	cleanup := true
	defer func() {
		if cleanup {
			_ = os.Remove(tmpName)
		}
	}()
	if _, err := tmp.Write(encoded); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Sync(); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	// os.Rename replaces the destination on Windows in Go's implementation.
	if err := os.Rename(tmpName, s.path); err != nil {
		return err
	}
	cleanup = false
	return nil
}
