$ErrorActionPreference='Stop'
$root='G:\Games\Dowloadssssssssssssss\01_Projetos\Hinaria_RPG\Versoes_Extraidas\HINARIA_V12_VILARRUBRA_REAL'
$env:JAVA_HOME='G:\Android\JDK21'
$env:ANDROID_HOME='G:\Android\Sdk'
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
$env:GRADLE_USER_HOME='G:\Android\Gradle'
$env:npm_config_cache='G:\Android\npm-cache'
$env:PATH="$env:JAVA_HOME\bin;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\build-tools\35.0.0;C:\Program Files\nodejs;$env:PATH"
Set-Location $root
Write-Output '=== HINARIA V12: TEST SUITE ==='
npm test
if($LASTEXITCODE -ne 0){throw "Hinaria npm test failed ($LASTEXITCODE)"}
Write-Output '=== HINARIA V12: OFFLINE WEB BUILD ==='
npm run build:web
if($LASTEXITCODE -ne 0){throw "Hinaria web build failed ($LASTEXITCODE)"}
Write-Output '=== PRESERVING EXISTING APK ==='
$apkDir=Join-Path $root 'APK_GERADO'
New-Item -ItemType Directory -Force -Path $apkDir | Out-Null
$canonical=Join-Path $apkDir 'HINARIA_V12_DEBUG.apk'
if(Test-Path $canonical){
  $backup=Join-Path $apkDir 'HINARIA_V12_DEBUG_PREVIOUS_2026-12-15.apk'
  if(Test-Path $backup){$backup=Join-Path $apkDir ('HINARIA_V12_DEBUG_PREVIOUS_'+(Get-Date -Format 'HHmmss')+'.apk')}
  Copy-Item -LiteralPath $canonical -Destination $backup
  Write-Output ('BACKUP '+$backup)
}
Write-Output '=== SETTING ANDROID PACKAGE VERSION ==='
$gradleFile=Join-Path $root 'android\app\build.gradle'
$gradle=[System.IO.File]::ReadAllText($gradleFile)
$gradle=[regex]::Replace($gradle,'versionCode\s+\d+','versionCode 12',1)
$gradle=[regex]::Replace($gradle,'versionName\s+"[^"]+"','versionName "12.0.0"',1)
[System.IO.File]::WriteAllText($gradleFile,$gradle,[System.Text.UTF8Encoding]::new($false))
Write-Output '=== CAPACITOR SYNC ==='
npx.cmd --no-install cap sync android
if($LASTEXITCODE -ne 0){throw "Capacitor sync failed ($LASTEXITCODE)"}
Write-Output '=== GRADLE ASSEMBLE DEBUG ==='
Push-Location (Join-Path $root 'android')
& .\gradlew.bat assembleDebug --offline
$code=$LASTEXITCODE
Pop-Location
if($code -ne 0){throw "Gradle assembleDebug failed ($code)"}
$built=Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
if(!(Test-Path $built)){throw "Gradle finished without app-debug.apk"}
Copy-Item -LiteralPath $built -Destination $canonical -Force
$dated=Join-Path $apkDir 'HINARIA_V12_2026-12-15_ICON_DEBUG.apk'
Copy-Item -LiteralPath $built -Destination $dated -Force
Write-Output '=== SIGNATURE VALIDATION ==='
$signer='G:\Android\Sdk\build-tools\35.0.0\apksigner.bat'
if(Test-Path $signer){& $signer verify --verbose $canonical;if($LASTEXITCODE -ne 0){throw 'apksigner verification failed'}}
$aapt='G:\Android\Sdk\build-tools\35.0.0\aapt.exe'
if(Test-Path $aapt){& $aapt dump badging $canonical | Select-String 'package:|application-label:|application-icon';if($LASTEXITCODE -ne 0){throw 'aapt badging failed'}}
Write-Output '=== FINAL APK ==='
Get-Item -LiteralPath $canonical,$dated | Select-Object FullName,Length,LastWriteTime | Format-Table -AutoSize
Write-Output '=== ICON RESOURCE CHECK ==='
Get-ChildItem (Join-Path $root 'android\app\src\main\res') -Recurse -File | Where-Object {$_.Name -match '^ic_launcher(_round|_foreground)?\.png$'} | Select-Object FullName,Length | Format-Table -AutoSize
