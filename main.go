package main

import (
	"log"

	"github.com/egoist/mygo"
)

func main() {
	if !mygo.App.RequestSingleInstanceLock() {
		return
	}

	wallpaperApp := newWallpaperApp()
	registerWallpaperProtocol()
	mygo.Bind(&Desktop{app: wallpaperApp})

	mygo.App.OnSecondInstance(func(args []string, workingDir string) {
		mygo.App.WhenReady(func() {
			wallpaperApp.closeScreensaver()
			wallpaperApp.showSettings()
		})
	})

	// Keep running in the system tray when all windows are hidden/closed.
	mygo.App.OnWindowAllClosed(func() {})

	mygo.App.OnBeforeQuit(func(*mygo.QuitEvent) {
		wallpaperApp.quitting.Store(true)
	})

	mygo.App.WhenReady(func() {
		wallpaperApp.onReady()
	})

	if err := mygo.App.Run(); err != nil {
		log.Fatal(err)
	}
}
