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
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left, Top, Right, Bottom; }
  public const int GWL_EXSTYLE = -20;
  public const uint WS_EX_TOPMOST = 0x00000008;
}
"@

Add-Type -AssemblyName System.Windows.Forms
$monitors = [System.Windows.Forms.Screen]::AllScreens

# Shell-owned windows that should never count as "another app is fullscreen".
$sysClasses = @('Progman','Shell_TrayWnd','Shell_SecondaryTrayWnd','WorkerW',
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

# 1. The foreground window is a true fullscreen window (not just maximized).
$fg = [WinFS]::GetForegroundWindow()
if ($fg -ne [IntPtr]::Zero -and [WinFS]::IsWindowVisible($fg)) {
  $cls = Get-WinClassName $fg
  if (-not (Is-SysWindow $cls)) {
    if (Test-Fullscreen $fg) { Write-Output True; return }
  }
}

# 2. Catch games that lost foreground but are still fullscreen and topmost.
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
