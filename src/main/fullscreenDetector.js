const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const SCRIPT_PATH = path.join(__dirname, '_fullscreen_check.ps1');

function ensureScript() {
  if (fs.existsSync(SCRIPT_PATH)) return;
  // Detection strategy:
  // 1. Foreground window: if fullscreen (covers a monitor) OR maximized → true
  // 2. Enum topmost windows: fullscreen + topmost → true (catches games)
  const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WinFS {
  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")]
  public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")]
  public static extern int GetWindowLong(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", CharSet=CharSet.Auto)]
  public static extern int GetClassName(IntPtr hWnd, System.Text.StringBuilder lpClassName, int nMaxCount);
  [DllImport("user32.dll")]
  public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")]
  public static extern bool GetWindowPlacement(IntPtr hWnd, out WINDOWPLACEMENT lpwndpl);
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left, Top, Right, Bottom; }
  [StructLayout(LayoutKind.Sequential)]
  public struct WINDOWPLACEMENT {
    public int length;
    public int flags;
    public int showCmd;
    public POINT ptMinPosition;
    public POINT ptMaxPosition;
    public RECT rcNormalPosition;
  }
  [StructLayout(LayoutKind.Sequential)]
  public struct POINT { public int X, Y; }
  public const int GWL_EXSTYLE = -20;
  public const uint WS_EX_TOPMOST = 0x00000008;
  public const int SW_SHOWMAXIMIZED = 3;
}
"@

Add-Type -AssemblyName System.Windows.Forms
$monitors = [System.Windows.Forms.Screen]::AllScreens

$sysClasses = @('Progman','Shell_TrayWnd','Shell_SecondaryTrayWnd','WorkerW',
  'Windows.UI.Core.CoreWindow','ApplicationFrameWindow',
  'MSNATIVEWINDOW','tooltips_class32','DwmWindowComposition',
  'EdgeUiInputOwnerWindow','TaskManagerWindow',
  'Microsoft.Windows.Shell.HardwareChangeWidget')

function Get-WinClassName {
  param([IntPtr]$hWnd)
  $sb = New-Object System.Text.StringBuilder(256)
  [void][WinFS]::GetClassName($hWnd, $sb, 256)
  return $sb.ToString()
}

function Is-SysWindow {
  param([string]$cls)
  return ($cls -in $sysClasses -or $cls -match '^Windows\.UI\.Composition')
}

function Test-Fullscreen {
  param([IntPtr]$hWnd)
  $rect = New-Object WinFS+RECT
  [void][WinFS]::GetWindowRect($hWnd, [ref]$rect)
  $w = $rect.Right - $rect.Left
  $h = $rect.Bottom - $rect.Top
  if ($w -lt 200 -or $h -lt 200) { return $false }
  foreach ($mon in $monitors) {
    $bw = $mon.Bounds.Width; $bh = $mon.Bounds.Height
    $bx = $mon.Bounds.Left; $by = $mon.Bounds.Top
    if ([Math]::Abs($rect.Left - $bx) -le 4 -and [Math]::Abs($rect.Top - $by) -le 4 -and [Math]::Abs($w - $bw) -le 8 -and [Math]::Abs($h - $bh) -le 8) {
      return $true
    }
  }
  return $false
}

function Test-Maximized {
  param([IntPtr]$hWnd)
  $wp = New-Object WinFS+WINDOWPLACEMENT
  $wp.length = [System.Runtime.InteropServices.Marshal]::SizeOf([type][WinFS+WINDOWPLACEMENT])
  [void][WinFS]::GetWindowPlacement($hWnd, [ref]$wp)
  return ($wp.showCmd -eq [WinFS]::SW_SHOWMAXIMIZED)
}

# 1. Foreground window: fullscreen OR maximized
$fg = [WinFS]::GetForegroundWindow()
if ($fg -ne [IntPtr]::Zero -and [WinFS]::IsWindowVisible($fg)) {
  $cls = Get-WinClassName $fg
  if (-not (Is-SysWindow $cls)) {
    if (Test-Fullscreen $fg) { Write-Output True; return }
    if (Test-Maximized $fg) { Write-Output True; return }
  }
}

# 2. Enum topmost windows: fullscreen + topmost (catches games that lose foreground)
$found = $false
$callback = [WinFS+EnumWindowsProc]{
  param($hWnd, $lParam)
  if ($found) { return $false }
  if (-not [WinFS]::IsWindowVisible($hWnd)) { return $true }

  $cls = Get-WinClassName $hWnd
  if (Is-SysWindow $cls) { return $true }

  $exStyle = [WinFS]::GetWindowLong($hWnd, [WinFS]::GWL_EXSTYLE)
  $isTopmost = (($exStyle -band [WinFS]::WS_EX_TOPMOST) -ne 0)

  if ($isTopmost -and (Test-Fullscreen $hWnd)) {
    $found = $true; return $false
  }
  return $true
}
[void][WinFS]::EnumWindows($callback, [IntPtr]::Zero)
if ($found) { Write-Output True; return }

Write-Output False
`;
  fs.writeFileSync(SCRIPT_PATH, script, 'utf-8');
}

function isOtherAppFullscreen() {
  try {
    ensureScript();
    const result = execSync(
      `powershell -NoProfile -ExecutionPolicy Bypass -File "${SCRIPT_PATH}"`,
      { timeout: 4000, windowsHide: true }
    ).toString().trim();
    return result === 'True';
  } catch {
    return false;
  }
}

module.exports = { isOtherAppFullscreen };
