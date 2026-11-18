@echo off
setlocal
cd /d "%~dp0"

where npm.cmd >nul 2>&1
if errorlevel 1 (
    echo Instala Node.js 20.9 o posterior y vuelve a abrir Iniciar.cmd.
    pause
    exit /b 1
)

if not exist "node_modules\next\package.json" goto instalar
if not exist "node_modules\three\package.json" goto instalar
if not exist "node_modules\@react-three\fiber\package.json" goto instalar
goto iniciar

:instalar
call npm ci
if errorlevel 1 (
    pause
    exit /b 1
)

:iniciar
echo Abre en el navegador la direccion Local que aparece al iniciar Next.js.
call npm run dev
if errorlevel 1 pause
