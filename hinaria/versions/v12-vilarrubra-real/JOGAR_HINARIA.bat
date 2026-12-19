@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instale o Node.js 20 ou mais recente para jogar.
  pause
  exit /b 1
)
echo HINARIA 12.0 - VILARRUBRA REAL
echo Mantenha esta janela aberta. Use Ctrl+C para encerrar.
echo Se o navegador nao abrir, acesse http://localhost:8080/
set "PORT=8080"
node server.js --open
if errorlevel 1 pause
