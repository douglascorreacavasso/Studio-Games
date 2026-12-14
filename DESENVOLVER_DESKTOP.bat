@echo off
cd /d "%~dp0"
where npm >nul 2>&1 || (echo Node.js e npm sao necessarios para desenvolvimento. & pause & exit /b 1)
call npm install || exit /b 1
call npm test || exit /b 1
call npm start
