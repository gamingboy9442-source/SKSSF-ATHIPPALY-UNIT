@echo off
title SKSSF Athippaly Unit - Localhost Server
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  echo Starting SKSSF Kuri Full-Stack Node.js Server at http://127.0.0.1:8080/
  start "" http://127.0.0.1:8080/
  node backend\node-server.js
) else (
  echo Node.js not found on PATH. Please install Node.js 18+ or run from PATH.
)
pause
