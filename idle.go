package main

import (
	"sync"
	"time"

	"github.com/egoist/mygo"
)

const fullscreenRecheckInterval = 10 * time.Second

type idleDetector struct {
	mu       sync.Mutex
	detector *fullscreenDetector

	threshold        time.Duration
	active           bool
	skipIfFullscreen bool
	onIdle           func()
	onActivity       func()

	fullscreenPending   bool
	lastFullscreenCheck time.Time

	started bool
	stopCh  chan struct{}
	doneCh  chan struct{}
}

func newIdleDetector(detector *fullscreenDetector) *idleDetector {
	return &idleDetector{
		detector:         detector,
		threshold:        5 * time.Minute,
		skipIfFullscreen: true,
	}
}

func (d *idleDetector) setThreshold(minutes, seconds int) {
	if minutes < 0 {
		minutes = 0
	}
	if seconds < 0 {
		seconds = 0
	}
	d.mu.Lock()
	d.threshold = time.Duration(minutes*60+seconds) * time.Second
	d.mu.Unlock()
}

func (d *idleDetector) setSkipIfFullscreen(skip bool) {
	d.mu.Lock()
	d.skipIfFullscreen = skip
	d.mu.Unlock()
}

func (d *idleDetector) resetScreensaverActive() {
	d.mu.Lock()
	d.active = false
	d.mu.Unlock()
}

func (d *idleDetector) start() {
	d.mu.Lock()
	if d.started {
		d.mu.Unlock()
		return
	}
	stopCh := make(chan struct{})
	doneCh := make(chan struct{})
	d.stopCh = stopCh
	d.doneCh = doneCh
	d.started = true
	d.mu.Unlock()

	go func() {
		defer close(doneCh)
		ticker := time.NewTicker(time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-stopCh:
				return
			case <-ticker.C:
				d.tick()
			}
		}
	}()
}

func (d *idleDetector) stop() {
	d.mu.Lock()
	if !d.started {
		d.mu.Unlock()
		return
	}
	stopCh := d.stopCh
	doneCh := d.doneCh
	d.started = false
	d.stopCh = nil
	d.doneCh = nil
	d.mu.Unlock()

	close(stopCh)
	<-doneCh
}

func (d *idleDetector) tick() {
	idleTime := mygo.Power.IdleTime()

	d.mu.Lock()
	if d.active {
		if idleTime == 0 {
			d.active = false
			onActivity := d.onActivity
			d.mu.Unlock()
			if onActivity != nil {
				onActivity()
			}
			return
		}
		d.mu.Unlock()
		return
	}

	threshold := d.threshold
	skipIfFullscreen := d.skipIfFullscreen
	if idleTime < threshold {
		d.mu.Unlock()
		return
	}
	if !skipIfFullscreen {
		if d.active {
			d.mu.Unlock()
			return
		}
		d.active = true
		onIdle := d.onIdle
		d.mu.Unlock()
		if onIdle != nil {
			onIdle()
		}
		return
	}

	if d.detector == nil || d.fullscreenPending {
		d.mu.Unlock()
		return
	}
	now := time.Now()
	if !d.lastFullscreenCheck.IsZero() && now.Sub(d.lastFullscreenCheck) < fullscreenRecheckInterval {
		d.mu.Unlock()
		return
	}
	d.lastFullscreenCheck = now
	d.fullscreenPending = true
	d.mu.Unlock()

	go func() {
		fullscreen := d.detector.isOtherAppFullscreen()

		d.mu.Lock()
		d.fullscreenPending = false
		active := d.active
		threshold := d.threshold
		detector := d.detector
		skip := d.skipIfFullscreen
		d.mu.Unlock()

		if fullscreen || active || detector == nil {
			return
		}
		if skip && mygo.Power.IdleTime() < threshold {
			return
		}

		d.mu.Lock()
		if d.active {
			d.mu.Unlock()
			return
		}
		d.active = true
		onIdle := d.onIdle
		d.mu.Unlock()
		if onIdle != nil {
			onIdle()
		}
	}()
}
