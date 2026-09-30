@echo off
title ARU STONE Frontend
cd /d "%~dp0frontend"
echo ===================================================
echo   ARU STONE: Запуск фронтенда (React 19 + Vite)
echo ===================================================
echo Магазин доступен по адресу: http://localhost:3000
echo.
npm run dev
pause
