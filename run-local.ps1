param(
    [switch]$BackendChild,
    [switch]$FrontendChild
)

$ErrorActionPreference = "Stop"
$workspace = $PSScriptRoot

function Get-MavenCommand {
    $maven = Get-Command "mvn.cmd" -ErrorAction SilentlyContinue
    if ($maven) {
        return $maven.Source
    }

    $candidates = @(
        (Join-Path $HOME ".maven\maven-3.10.3\bin\mvn.cmd"),
        (Join-Path $HOME ".m2\wrapper\dists\apache-maven-3.10.2\029671b4cede4cdd1ecdf50317a87c5a891b68e78ab1d012b4086b815835387d\bin\mvn.cmd")
    )
    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) {
            return $candidate
        }
    }
    throw "Maven was not found. Install Maven or add mvn.cmd to PATH."
}

if ($BackendChild) {
    Set-Location (Join-Path $workspace "backend")
    & (Get-MavenCommand) "spring-boot:run"
    exit $LASTEXITCODE
}

if ($FrontendChild) {
    Set-Location (Join-Path $workspace "frontend")
    if (Get-Command "py.exe" -ErrorAction SilentlyContinue) {
        & py.exe -3 -m http.server 5500 --bind 127.0.0.1
    } elseif (Get-Command "python.exe" -ErrorAction SilentlyContinue) {
        & python.exe -m http.server 5500 --bind 127.0.0.1
    } else {
        throw "Python was not found. Install Python or enable the Windows Python launcher."
    }
    exit $LASTEXITCODE
}

$apiUrl = "http://127.0.0.1:8080/api/courses"
$frontendUrl = "http://127.0.0.1:5500/"
$backendReady = $false
$frontendReady = $false

try {
    $null = Invoke-RestMethod -Uri $apiUrl -TimeoutSec 3
    $backendReady = $true
} catch {
}

if (-not $backendReady) {
    $listener = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if ($listener) {
        throw "Port 8080 is occupied by PID $($listener.OwningProcess), but it is not the VertexLearn API. Stop that process, then run this script again."
    }

    if (-not $env:JAVA_HOME) {
        $javaHome = Get-ChildItem (Join-Path $env:ProgramFiles "Java") -Directory -Filter "jdk*" -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending |
            Select-Object -First 1
        if (-not $javaHome) {
            throw "A JDK was not found. Install the JDK required by backend\pom.xml."
        }
        $env:JAVA_HOME = $javaHome.FullName
    }

    if (-not $env:DB_URL) {
        $env:DB_URL = "jdbc:mysql://127.0.0.1:3306/vertexlearn"
    }
    if (-not $env:GEMINI_MODEL) {
        $env:GEMINI_MODEL = "gemini-3.8-flash"
    }
    if (-not $env:DB_USERNAME) {
        $username = Read-Host "MySQL username [root]"
        $env:DB_USERNAME = if ([string]::IsNullOrWhiteSpace($username)) { "root" } else { $username }
    }
    if (-not $env:DB_PASSWORD) {
        $securePassword = Read-Host "MySQL password" -AsSecureString
        $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
        try {
            $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
        } finally {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
        }
    }
    if (-not $env:APP_JWT_SECRET) {
        $secretBytes = New-Object byte[] 32
        $random = [Security.Cryptography.RandomNumberGenerator]::Create()
        $random.GetBytes($secretBytes)
        $random.Dispose()
        $env:APP_JWT_SECRET = [Convert]::ToBase64String($secretBytes)
    }

    $backendArgs = '-NoExit -ExecutionPolicy Bypass -File "' + $PSCommandPath + '" -BackendChild'
    Start-Process -FilePath "powershell.exe" -ArgumentList $backendArgs -WorkingDirectory $workspace

    $deadline = (Get-Date).AddSeconds(90)
    do {
        Start-Sleep -Seconds 2
        try {
            $null = Invoke-RestMethod -Uri $apiUrl -TimeoutSec 3
            $backendReady = $true
            break
        } catch {
        }
    } while ((Get-Date) -lt $deadline)

    if (-not $backendReady) {
        throw "The backend did not become ready. Check the backend PowerShell window for the MySQL or startup error."
    }
}

try {
    $page = Invoke-WebRequest -Uri $frontendUrl -UseBasicParsing -TimeoutSec 3
    $frontendReady = $page.StatusCode -eq 200 -and $page.Content.Contains("VertexLearn AI")
} catch {
}

if (-not $frontendReady) {
    $listener = Get-NetTCPConnection -LocalPort 5500 -State Listen -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if ($listener) {
        throw "Port 5500 is occupied by PID $($listener.OwningProcess), but it is not serving the VertexLearn frontend."
    }

    $frontendArgs = '-NoExit -ExecutionPolicy Bypass -File "' + $PSCommandPath + '" -FrontendChild'
    Start-Process -FilePath "powershell.exe" -ArgumentList $frontendArgs -WorkingDirectory $workspace

    $deadline = (Get-Date).AddSeconds(20)
    do {
        Start-Sleep -Seconds 1
        try {
            $page = Invoke-WebRequest -Uri $frontendUrl -UseBasicParsing -TimeoutSec 3
            $frontendReady = $page.StatusCode -eq 200 -and $page.Content.Contains("VertexLearn AI")
        } catch {
        }
    } while (-not $frontendReady -and (Get-Date) -lt $deadline)

    if (-not $frontendReady) {
        throw "The frontend did not become ready. Check the frontend PowerShell window."
    }
}

Write-Host "Backend:  $apiUrl (ready)"
Write-Host "Frontend: $frontendUrl (ready)"
$browserCandidates = @(
    (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
    (Join-Path ([Environment]::GetEnvironmentVariable("ProgramFiles(x86)")) "Google\Chrome\Application\chrome.exe"),
    (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe"),
    (Join-Path ([Environment]::GetEnvironmentVariable("ProgramFiles(x86)")) "Microsoft\Edge\Application\msedge.exe")
)
$browser = $browserCandidates |
    Where-Object { $_ -and (Test-Path $_) } |
    Select-Object -First 1
if ($browser) {
    Write-Host "Opening in $([System.IO.Path]::GetFileNameWithoutExtension($browser)) so YouTube can use the system browser's video codecs."
    Start-Process -FilePath $browser -ArgumentList $frontendUrl
} else {
    Write-Host "Opening the app in your default browser."
    Start-Process $frontendUrl
}
