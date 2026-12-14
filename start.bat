@echo off
cd /d %~dp0
start "Pixel Pond API" cmd /k "python backend\app.py"
cd frontend
start "Pixel Pond UI" cmd /k "npm run dev"
timeout /t 4 >nul
start http://localhost:5173
