@echo off
REM Jukebox4 one-shot runner -- double-click. Starts the server + opens the browser, and
REM SHUTS THE SERVER OFF when you close this window (no orphaned servers). Foreground on
REM purpose: closing this window kills the runner, which kills the server with it.
setlocal
cd /d "%~dp0"

set "PYEXE="
where py >nul 2>nul && set "PYEXE=py"
if not defined PYEXE ( where python >nul 2>nul && set "PYEXE=python" )
if not defined PYEXE (
  echo Could not find Python. Install Python 3, then run this again.
  pause
  exit /b 1
)

"%PYEXE%" run-jukebox4.py
REM When run-jukebox4.py returns, the server has stopped. Window closes.
