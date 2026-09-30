@echo off
title ARU STONE Backend API
cd /d "%~dp0"
echo ===================================================
echo   ARU STONE: Запуск бэкенда (FastAPI + PostgreSQL)
echo ===================================================
echo Сервер доступен по адресу: http://localhost:8000
echo Документация API (Swagger): http://localhost:8000/docs
echo.
python -m uvicorn backend.main:app --reload --port 8000
pause
