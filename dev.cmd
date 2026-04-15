@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo.
  echo Chua tim thay Node.js. Cai ban LTS: https://nodejs.org/
  echo Sau khi cai: dong het cua so terminal, mo lai, vao thu muc nay roi chay:
  echo   node dev-server.cjs
  echo hoac: npm run dev
  echo.
  pause
  exit /b 1
)
echo Dang chay dev server...
node dev-server.cjs
