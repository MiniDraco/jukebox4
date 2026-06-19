@echo off
title Jukebox4 stop
echo.
echo  Stopping any Jukebox4 server on ports 8753-8772...
set "found="
REM serve.py rolls forward from 8753, so sweep the whole roll range.
for /l %%p in (8753,1,8772) do (
  for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%%p " ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>nul && set "found=1" && echo   stopped process %%a on port %%p
  )
)
if not defined found echo   nothing was running on ports 8753-8772.
echo.
timeout /t 2 >nul
exit /b 0
