package main

import "testing"

func TestVersionCompare(t *testing.T) {
	tests := []struct {
		candidate string
		current   string
		want      bool
	}{
		{"4.1.0", "4.0.1", true},
		{"v4.0.2", "4.0.1", true},
		{"4.0.1", "4.0.1", false},
		{"4.0.0", "4.0.1", false},
		{"v5", "4.9.9", true},
		{"not-a-version", "4.0.1", false},
	}
	for _, test := range tests {
		if got := isNewerVersion(test.candidate, test.current); got != test.want {
			t.Errorf("isNewerVersion(%q, %q) = %v, want %v", test.candidate, test.current, got, test.want)
		}
	}
}

func TestAllowedExternalURL(t *testing.T) {
	allowed := []string{
		"https://github.com/salt-fishes/wallpaper-screensaver",
		"https://github.com/salt-fishes/wallpaper-screensaver/releases/tag/v4.0.1",
		"https://github.com/salt-fishes/wallpaper-screensaver/releases",
	}
	for _, raw := range allowed {
		if !isAllowedExternalURL(raw) {
			t.Errorf("expected allowed: %s", raw)
		}
	}
	blocked := []string{
		"http://github.com/salt-fishes/wallpaper-screensaver",
		"https://github.com/other/repo",
		"https://github.com/salt-fishes/wallpaper-screensaver-evil",
		"https://evil.example/salt-fishes/wallpaper-screensaver",
		"javascript:alert(1)",
		"",
	}
	for _, raw := range blocked {
		if isAllowedExternalURL(raw) {
			t.Errorf("expected blocked: %s", raw)
		}
	}
}
