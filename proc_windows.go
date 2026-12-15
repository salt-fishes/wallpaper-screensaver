//go:build windows

package main

import (
	"os/exec"
	"syscall"
)

// hideChildWindow prevents helper console processes (PowerShell, reg.exe)
// from flashing a console window.
func hideChildWindow(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
}
