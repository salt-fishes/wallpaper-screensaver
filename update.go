package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/egoist/mygo/netproxy"
)

const (
	githubRepo       = "salt-fishes/wallpaper-screensaver"
	githubRepoURL    = "https://github.com/" + githubRepo
	githubReleases   = githubRepoURL + "/releases"
	latestReleaseURL = githubReleases + "/latest"
)

type UpdateResult struct {
	OK             bool    `json:"ok"`
	CurrentVersion string  `json:"currentVersion"`
	LatestVersion  *string `json:"latestVersion,omitempty"`
	HasUpdate      bool    `json:"hasUpdate"`
	ReleaseURL     string  `json:"releaseUrl,omitempty"`
	Error          string  `json:"error,omitempty"`
}

var versionPattern = regexp.MustCompile(`^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?`)
var releaseTagPattern = regexp.MustCompile(`/releases/tag/([^/?#]+)`)

func parseVersion(value string) ([3]int, bool) {
	match := versionPattern.FindStringSubmatch(strings.TrimSpace(value))
	if match == nil {
		return [3]int{}, false
	}
	var out [3]int
	for i := 0; i < 3; i++ {
		if match[i+1] == "" {
			continue
		}
		n, err := strconv.Atoi(match[i+1])
		if err != nil {
			return [3]int{}, false
		}
		out[i] = n
	}
	return out, true
}

func isNewerVersion(candidate, current string) bool {
	next, okNext := parseVersion(candidate)
	now, okNow := parseVersion(current)
	if !okNext || !okNow {
		return false
	}
	for i := 0; i < 3; i++ {
		if next[i] > now[i] {
			return true
		}
		if next[i] < now[i] {
			return false
		}
	}
	return false
}

type releaseInfo struct {
	latestVersion *string
	releaseURL    string
}

func fetchLatestReleaseVersion(currentVersion string) (releaseInfo, error) {
	client := &http.Client{
		Transport: netproxy.Transport(),
		Timeout:   10 * time.Second,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}

	req, err := http.NewRequest(http.MethodGet, latestReleaseURL, nil)
	if err != nil {
		return releaseInfo{}, err
	}
	req.Header.Set("User-Agent", "WallpaperScreensaver/"+currentVersion)

	resp, err := client.Do(req)
	if err != nil {
		return releaseInfo{}, err
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 64<<10))

	switch resp.StatusCode {
	case http.StatusMovedPermanently, http.StatusFound, http.StatusSeeOther, http.StatusTemporaryRedirect, http.StatusPermanentRedirect:
		location, err := resp.Location()
		if err != nil {
			return releaseInfo{releaseURL: githubReleases}, nil
		}
		match := releaseTagPattern.FindStringSubmatch(location.Path)
		if match == nil {
			return releaseInfo{releaseURL: githubReleases}, nil
		}
		tag, err := url.PathUnescape(match[1])
		if err != nil {
			tag = match[1]
		}
		version := strings.TrimPrefix(tag, "v")
		version = strings.TrimPrefix(version, "V")
		return releaseInfo{latestVersion: &version, releaseURL: location.String()}, nil
	case http.StatusNotFound:
		return releaseInfo{releaseURL: githubReleases}, nil
	default:
		return releaseInfo{}, fmt.Errorf("GitHub 返回 %d", resp.StatusCode)
	}
}

func checkForUpdate(currentVersion string) UpdateResult {
	release, err := fetchLatestReleaseVersion(currentVersion)
	if err != nil {
		message := "无法连接 GitHub"
		var netErr net.Error
		if errors.Is(err, context.DeadlineExceeded) || (errors.As(err, &netErr) && netErr.Timeout()) {
			message = "请求超时，请检查网络"
		}
		return UpdateResult{
			OK:             false,
			CurrentVersion: currentVersion,
			Error:          message,
		}
	}

	result := UpdateResult{
		OK:             true,
		CurrentVersion: currentVersion,
		LatestVersion:  release.latestVersion,
		ReleaseURL:     release.releaseURL,
	}
	if result.ReleaseURL == "" {
		result.ReleaseURL = githubReleases
	}
	if release.latestVersion != nil {
		if _, ok := parseVersion(*release.latestVersion); ok {
			result.HasUpdate = isNewerVersion(*release.latestVersion, currentVersion)
		} else {
			result.LatestVersion = nil
		}
	}
	return result
}

func isAllowedExternalURL(raw string) bool {
	parsed, err := url.Parse(raw)
	if err != nil {
		return false
	}
	if parsed.Scheme != "https" || parsed.Hostname() != "github.com" {
		return false
	}
	path := parsed.EscapedPath()
	repoPath := "/" + githubRepo
	return path == repoPath || strings.HasPrefix(path, repoPath+"/")
}
