@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Запуск эмулятора BaaS (порт 5000) и сайта (порт 3000)...
start "BaaS Platform (эмулятор)" cmd /k node survey-website\mock-baas\server.js
timeout /t 1 /nobreak >nul
start "Survey Website" cmd /k node survey-website\server\server.js
timeout /t 2 /nobreak >nul
start http://localhost:3000
echo Готово. Закрыть серверы: закройте два новых окна.
