; Custom NSIS hooks for Wallpaper Screensaver (MyGo)

; Install: remove artifacts left by the legacy Electron build when upgrading
; in place. MyGo's installer already stops the running app and installs the
; new executable with the same name.
!macro customInstall
  ; Electron-builder's per-user uninstall entry.
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\6411b9c1-c087-5ef5-81ac-10d5e07933d0"
  Delete "$INSTDIR\Uninstall WallpaperScreensaver.exe"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  ; Electron/Chromium runtime files from the old build.
  Delete "$INSTDIR\debug.log"
  Delete "$INSTDIR\dxcompiler.dll"
  Delete "$INSTDIR\dxil.dll"
  Delete "$INSTDIR\electron_wer.dll"
  Delete "$INSTDIR\version"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\chrome_100_percent.pak"
  Delete "$INSTDIR\chrome_200_percent.pak"
  Delete "$INSTDIR\d3dcompiler_47.dll"
  Delete "$INSTDIR\ffmpeg.dll"
  Delete "$INSTDIR\icudtl.dat"
  Delete "$INSTDIR\libEGL.dll"
  Delete "$INSTDIR\libGLESv2.dll"
  Delete "$INSTDIR\resources.pak"
  Delete "$INSTDIR\snapshot_blob.bin"
  Delete "$INSTDIR\v8_context_snapshot.bin"
  Delete "$INSTDIR\vk_swiftshader.dll"
  Delete "$INSTDIR\vulkan-1.dll"
!macroend

; Uninstall: remove the Run entries left by both the Electron build and the
; new MyGo app (MyGo normally removes its own identifier entry itself).
!macro customUnInstallBefore
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "WallpaperScreensaver"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "WallpaperScreensaver"
!macroend
