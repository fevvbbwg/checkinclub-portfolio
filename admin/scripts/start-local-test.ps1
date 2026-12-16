param(
    [switch]$SkipEmulator,
    [switch]$SkipMinio
)

$ErrorActionPreference = 'Stop'

$AdminRoot = Split-Path -Parent $PSScriptRoot
$BackendRoot = 'C:\Users\user\checkinclub_back'
$AppRoot = 'C:\check_in_club_front_app_design_v4'
$LogRoot = Join-Path $env:LOCALAPPDATA 'CheckInClub\logs'
$BackendPort = 8082
$AdminPort = 3001
$MetroPort = 8081
$AvdName = 'Pixel_5_Korean'
$BackendJar = Join-Path $BackendRoot 'build\libs\CheckInClub_Back-0.0.1-SNAPSHOT.jar'
$AppApk = Join-Path $AppRoot 'android\app\build\outputs\apk\debug\app-debug.apk'

New-Item -ItemType Directory -Force -Path $LogRoot | Out-Null

function Write-Step([string]$Message) {
    Write-Host "`n==> $Message" -ForegroundColor Cyan
}

function Test-TcpPort([string]$HostName, [int]$Port, [int]$TimeoutMs = 700) {
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
        $async = $client.BeginConnect($HostName, $Port, $null, $null)
        if (-not $async.AsyncWaitHandle.WaitOne($TimeoutMs, $false)) { return $false }
        $client.EndConnect($async)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

function Wait-TcpPort([string]$HostName, [int]$Port, [int]$TimeoutSeconds, [string]$Name) {
    $until = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $until) {
        if (Test-TcpPort $HostName $Port) { return }
        Start-Sleep -Seconds 2
    }
    throw "$Name did not open port $Port within $TimeoutSeconds seconds. Check logs in $LogRoot."
}

function Start-LoggedProcess([string]$Name, [string]$FilePath, [string[]]$Arguments, [string]$WorkingDirectory) {
    $stdout = Join-Path $LogRoot "$Name.out.log"
    $stderr = Join-Path $LogRoot "$Name.err.log"
    $proc = Start-Process -FilePath $FilePath -ArgumentList $Arguments -WorkingDirectory $WorkingDirectory `
        -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru -WindowStyle Hidden
    Write-Host "$Name started (PID $($proc.Id)); logs: $LogRoot"
    return $proc
}

function Resolve-Adb {
    $sdkAdb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
    if (Test-Path $sdkAdb) { return $sdkAdb }
    $command = Get-Command adb.exe -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    throw 'adb.exe was not found. Install Android platform-tools or set ANDROID_HOME.'
}

function Invoke-Adb([string]$AdbPath, [string[]]$Arguments) {
    & $AdbPath @Arguments
    if ($LASTEXITCODE -ne 0) { throw "adb command failed: $($Arguments -join ' ')" }
}

if (-not (Test-Path $BackendRoot)) { throw "Backend folder not found: $BackendRoot" }
if (-not (Test-Path $AppRoot)) { throw "User app folder not found: $AppRoot" }
if (-not (Test-Path $BackendJar)) {
    $gradleWrapper = Join-Path $BackendRoot 'gradlew.bat'
    if (-not (Test-Path $gradleWrapper)) { throw "Backend JAR and Gradle wrapper are missing: $BackendJar" }
    Write-Step 'Building missing backend JAR'
    Push-Location $BackendRoot
    try {
        & $gradleWrapper bootJar
        if ($LASTEXITCODE -ne 0) { throw 'Gradle bootJar failed. Check the backend build output.' }
    } finally {
        Pop-Location
    }
    if (-not (Test-Path $BackendJar)) { throw "Gradle completed but the expected JAR was not created: $BackendJar" }
}
if (-not (Test-Path (Join-Path $AdminRoot 'node_modules\next\dist\bin\next'))) {
    throw 'Admin dependencies are missing. Run npm install in the admin project first.'
}
if (-not (Test-Path (Join-Path $AppRoot 'node_modules\expo\bin\cli'))) {
    throw 'User app dependencies are missing. Run npm install in the user app first.'
}

Write-Step 'PostgreSQL'
if (-not (Test-TcpPort '127.0.0.1' 5432)) {
    try {
        Start-Service -Name 'postgresql-x64-17'
    } catch {
        throw "PostgreSQL is stopped and could not be started. Run this script as administrator, then retry. $($_.Exception.Message)"
    }
    Wait-TcpPort '127.0.0.1' 5432 60 'PostgreSQL'
} else {
    Write-Host 'PostgreSQL is ready.' -ForegroundColor Green
}

Write-Step 'Optional MinIO'
if (-not $SkipMinio -and -not (Test-TcpPort '127.0.0.1' 9000)) {
    $docker = Get-Command docker.exe -ErrorAction SilentlyContinue
    if ($docker) {
        try {
            $desktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
            if (Test-Path $desktop) {
                $desktopRunning = Get-Process -Name 'Docker Desktop' -ErrorAction SilentlyContinue
                if (-not $desktopRunning) {
                    Start-Process -FilePath $desktop -WindowStyle Hidden | Out-Null
                    Write-Host 'Starting Docker Desktop for MinIO.'
                }
            }

            $dockerReady = $false
            $dockerDeadline = (Get-Date).AddSeconds(75)
            while (-not $dockerReady -and (Get-Date) -lt $dockerDeadline) {
                $dockerProc = Start-Process -FilePath $docker.Source -ArgumentList @('info') -PassThru -WindowStyle Hidden `
                    -RedirectStandardOutput (Join-Path $LogRoot 'docker-info.out.log') `
                    -RedirectStandardError (Join-Path $LogRoot 'docker-info.err.log')
                if ($dockerProc.WaitForExit(5000)) {
                    $dockerReady = ($dockerProc.ExitCode -eq 0)
                } else {
                    $dockerProc.Kill()
                }
                if (-not $dockerReady) { Start-Sleep -Seconds 3 }
            }

            if ($dockerReady) {
                Push-Location $BackendRoot
                try { & $docker.Source compose up -d minio } finally { Pop-Location }
                if ($LASTEXITCODE -eq 0) {
                    Wait-TcpPort '127.0.0.1' 9000 45 'MinIO'
                    Write-Host 'MinIO is ready.' -ForegroundColor Green
                } else {
                    Write-Warning 'Docker is ready, but the MinIO container did not start. Image upload/storage may be unavailable.'
                }
            } else {
                Write-Warning 'Docker is installed but its engine is unavailable. The app can load data, but image upload/storage may not work until MinIO is started.'
            }
        } catch {
            Write-Warning "MinIO was not started: $($_.Exception.Message). Image upload/storage may be unavailable."
        }
    } else {
        Write-Warning 'Docker is not installed; MinIO-backed image upload/storage may be unavailable.'
    }
} elseif (Test-TcpPort '127.0.0.1' 9000) {
    Write-Host 'MinIO is ready.' -ForegroundColor Green
}

Write-Step 'Backend'
if (-not (Test-TcpPort '127.0.0.1' $BackendPort)) {
    Start-LoggedProcess 'backend' 'java.exe' @('-jar', $BackendJar, '--spring.profiles.active=local') $BackendRoot | Out-Null
}
Wait-TcpPort '127.0.0.1' $BackendPort 120 'Spring Boot backend'
Write-Host "Backend is ready at http://localhost:$BackendPort (database: check_in_club)." -ForegroundColor Green

Write-Step 'Admin web'
if (-not (Test-TcpPort '127.0.0.1' $AdminPort)) {
    $nextCli = Join-Path $AdminRoot 'node_modules\next\dist\bin\next'
    Start-LoggedProcess 'admin' 'node.exe' @($nextCli, 'dev', '--webpack', '--hostname', '0.0.0.0', '--port', "$AdminPort") $AdminRoot | Out-Null
}
Wait-TcpPort '127.0.0.1' $AdminPort 90 'Admin Next.js'
Write-Host "Admin web is ready at http://localhost:$AdminPort/login." -ForegroundColor Green

if (-not $SkipEmulator) {
    Write-Step 'Android emulator and user app'
    $adb = Resolve-Adb
    Invoke-Adb $adb @('start-server') | Out-Null
    $devices = & $adb devices
    $online = @($devices | Where-Object { $_ -match '^emulator-\d+\s+device(?:\s|$)' })
    if ($online.Count -eq 0) {
        $emulatorExe = Join-Path $env:LOCALAPPDATA 'Android\Sdk\emulator\emulator.exe'
        if (-not (Test-Path $emulatorExe)) { throw 'No Android emulator is running and emulator.exe was not found.' }
        Start-Process -FilePath $emulatorExe -ArgumentList @('-avd', $AvdName) -PassThru | Out-Null
        $bootUntil = (Get-Date).AddMinutes(3)
        do {
            Start-Sleep -Seconds 4
            $devices = & $adb devices
            $online = @($devices | Where-Object { $_ -match '^emulator-\d+\s+device(?:\s|$)' })
        } while ($online.Count -eq 0 -and (Get-Date) -lt $bootUntil)
        if ($online.Count -eq 0) { throw "Android emulator '$AvdName' did not come online." }
        $serial = ($online[0] -split '\s+')[0]
        $bootUntil = (Get-Date).AddMinutes(3)
        do {
            $booted = (& $adb -s $serial shell getprop sys.boot_completed).Trim()
            if ($booted -eq '1') { break }
            Start-Sleep -Seconds 3
        } while ((Get-Date) -lt $bootUntil)
    }

    $devices = & $adb devices
    $online = @($devices | Where-Object { $_ -match '^emulator-\d+\s+device(?:\s|$)' })
    if ($online.Count -eq 0) { throw 'Android emulator is not online.' }
    $serial = ($online[0] -split '\s+')[0]
    Invoke-Adb $adb @('-s', $serial, 'reverse', "tcp:$MetroPort", "tcp:$MetroPort") | Out-Null

    if (-not (Test-TcpPort '127.0.0.1' $MetroPort)) {
        $expoCli = Join-Path $AppRoot 'node_modules\expo\bin\cli'
        $env:EXPO_PUBLIC_API_URL = 'http://10.0.2.2:8082'
        Start-LoggedProcess 'expo-metro' 'node.exe' @($expoCli, 'start', '--localhost', '--port', "$MetroPort") $AppRoot | Out-Null
    }
    Wait-TcpPort '127.0.0.1' $MetroPort 90 'Expo Metro'

    $packageName = 'com.youngseojjang.CheckInClubFrontApp'
    $installed = & $adb -s $serial shell pm path $packageName
    if (-not $installed -and (Test-Path $AppApk)) {
        Invoke-Adb $adb @('-s', $serial, 'install', '-r', $AppApk) | Out-Null
    }
    if (-not (Test-Path $AppApk) -and -not $installed) { throw "User app APK not found: $AppApk" }

    # Start only after the backend and Metro are ready; this avoids the initial home-load race.
    Invoke-Adb $adb @('-s', $serial, 'shell', 'am', 'force-stop', $packageName) | Out-Null
    Invoke-Adb $adb @('-s', $serial, 'shell', 'monkey', '-p', $packageName, '1') | Out-Null
    Write-Host 'User app launched after backend and Metro became reachable.' -ForegroundColor Green
}

Write-Host "`nLocal test stack is ready. Logs: $LogRoot" -ForegroundColor Green
Write-Host 'If the app still shows an error, capture it with: adb logcat -d -t 1500'
