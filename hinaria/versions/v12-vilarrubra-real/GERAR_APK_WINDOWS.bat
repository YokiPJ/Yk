@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

echo ========================================
echo HINARIA V12 - GERADOR DE APK DEBUG
echo ========================================

rem Pin the build to the installed JDK 21 and keep all Android build caches on G:
set "JAVA_HOME=G:\Android\JDK21"
set "ANDROID_HOME=G:\Android\Sdk"
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
set "GRADLE_USER_HOME=G:\Android\Gradle"
set "npm_config_cache=G:\Android\npm-cache"
set "PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\cmdline-tools\latest\bin;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\build-tools\35.0.0;%PATH%"

if not exist "%JAVA_HOME%\bin\java.exe" (
  echo ERRO: JDK 21 nao encontrado em %JAVA_HOME%.
  goto :erro
)
if not exist "%ANDROID_HOME%\platform-tools\adb.exe" (
  echo ERRO: Android SDK nao encontrado em %ANDROID_HOME%.
  goto :erro
)
where node >nul 2>nul || (echo ERRO: Node.js nao encontrado. & goto :erro)
where npm >nul 2>nul || (echo ERRO: npm nao encontrado. & goto :erro)

echo.
echo === JAVA SELECIONADO ===
echo JAVA_HOME=%JAVA_HOME%
where java
java -version
if errorlevel 1 goto :erro

echo.
echo === ANDROID SDK ===
echo ANDROID_SDK_ROOT=%ANDROID_SDK_ROOT%
where adb
adb version

echo.
echo === INSTALANDO / CONFERINDO DEPENDENCIAS ===
call npm install || goto :erro

echo.
echo === GERANDO WEB OFFLINE ===
call npm run build:web || goto :erro

if not exist android\gradlew.bat (
  call npx cap add android || goto :erro
)

echo.
echo === SINCRONIZANDO CAPACITOR ===
call npx cap sync android || goto :erro

echo.
echo === COMPILANDO APK COM JDK 21 ===
call node tools\assemble-debug.mjs || goto :erro

echo.
echo APK GERADO: APK_GERADO\HINARIA_V12_DEBUG.apk
echo Pronto para instalar no celular Android como app de testes.
pause
exit /b 0

:erro
echo.
echo FALHA NA GERACAO DO APK. Confira o erro acima.
pause
exit /b 1
