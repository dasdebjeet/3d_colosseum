@echo off
setlocal
cd /d "%~dp0"
echo Starting Colosseum Live Preview...
py tools\live_preview.py
if errorlevel 1 (
  echo.
  echo Live Preview stopped with an error.
  pause
)
