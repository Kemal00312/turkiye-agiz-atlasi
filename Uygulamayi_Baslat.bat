@echo off
chcp 65001 >nul
title Turkiye Agiz Atlasi - TUBITAK Sunucusu
cd /d "%~dp0"
echo.
echo Turkiye Agiz Atlasi baslatiliyor...
echo Tarayici otomatik olarak http://localhost:3000 adresinde acilacaktir.
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
node local-server.js
pause
