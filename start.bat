@echo off
cd /d %~dp0
start "404 API" cmd /k "python backend\app.py"
cd frontend
start "404 Game" cmd /k "npm run dev"
timeout /t 4 >nul
start http://localhost:5173
