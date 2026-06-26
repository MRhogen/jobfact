@echo off
chcp 65001 >nul
title أجور المصنع
cd /d "%~dp0"

set "PATH=C:\Program Files\nodejs;%PATH%"

echo.
echo  ========================================
echo    🏭  أجور المصنع — النسخة النهائية
echo  ========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo  [خطأ] Node.js غير مثبت. ثبّته من https://nodejs.org
  pause
  exit /b 1
)

sc query MongoDB | find "RUNNING" >nul 2>&1
if errorlevel 1 (
  echo  [تنبيه] MongoDB غير شغّال — جاري المحاولة...
  net start MongoDB >nul 2>&1
)

if not exist "node_modules\" (
  echo  [1/2] تثبيت الحزم...
  call npm install
)

if not exist "client\dist\" (
  echo  [2/2] بناء التطبيق...
  call npm run build
)

echo.
echo  ✅ التطبيق يعمل — لا تغلق هذه النافذة
echo  💻 الكمبيوتر: http://localhost:5000
echo  📱 الجوال:    استخدم الرابط الذي يظهر أدناه (نفس Wi-Fi)
echo.

call npm start
pause
