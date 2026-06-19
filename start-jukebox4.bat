@echo off
title Jukebox4 launcher
REM Always run from this script's own folder so it serves jukebox4.html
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

REM --- prefer pythonw (no console window) so the server survives closing this prompt ---
set "PYW="
where pythonw >nul 2>nul && set "PYW=pythonw"
if not defined PYW ( where pyw >nul 2>nul && set "PYW=pyw" )

echo.
echo  Starting Jukebox4 (no-cache server).
echo  If port 8753 is busy it rolls to the next free port automatically.
echo  It opens your browser to the right address by itself.
echo.

if defined PYW (
  echo  Running in the background with no window - stop it with stop-jukebox4.bat.
  start "" %PYW% "%~dp0serve.py" jukebox4.html
) else (
  echo  pythonw not found - running in a window. Close the window to stop.
  start "Jukebox4 Server (close to stop)" cmd /k %PY% "%~dp0serve.py" jukebox4.html
)
exit /b 0
