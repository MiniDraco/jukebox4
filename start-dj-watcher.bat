@echo off
title Jukebox4 DJ Watcher
REM Run from this script's own folder.
cd /d "%~dp0"

REM --- find a Python command (python, then the py launcher) ---
set "PY="
where python >nul 2>nul && set "PY=python"
if not defined PY ( where py >nul 2>nul && set "PY=py" )
if not defined PY (
  echo.
  echo  Python was not found on your PATH.
  echo  Install Python from https://python.org and tick "Add to PATH", then run this again.
  echo.
  pause
  exit /b 1
)

echo.
echo  Jukebox4 DJ Watcher
echo  -------------------
echo  Reads Suno links from your open Discord window and feeds them to the jukebox.
echo  Make sure: (1) start-jukebox4.bat is running and DJ mode is ON,
echo             (2) the Discord window with the request channel is open.
echo.
echo  First run only - install the readers (do the accurate one FIRST):
echo     1) Accessibility (try this alone first):   %PY% -m pip install uiautomation
echo     2) OCR fallback only if needed:            %PY% -m pip install pytesseract pillow
echo        + the Tesseract ENGINE (native, NOT pip):  winget install UB-Mannheim.TesseractOCR
echo  NOTE: "pip install tesseract" is the WRONG package - ignore/uninstall it.
echo.
echo  Leave this window open while you DJ. Close it (or Ctrl+C) to stop.
echo.

%PY% "%~dp0dj-watcher.py"
pause
