param(
  [string]$Tools = "C:\Users\USER\Documents\Codex\2026-11-16\files-pasted-by-the-user-master\work\android-tools",
  [string]$Output = (Join-Path $PSScriptRoot "..\..\RaiRubRaiJai-Lite-1.7.0.apk")
)

$ErrorActionPreference = "Stop"

$Jdk = (Get-ChildItem -LiteralPath (Join-Path $Tools "jdk") -Directory | Select-Object -First 1).FullName
$BuildTools = Join-Path $Tools "buildtools\android-15"
$AndroidJar = Join-Path $Tools "platform\android-35\android.jar"

if (!(Test-Path $Jdk) -or !(Test-Path $BuildTools) -or !(Test-Path $AndroidJar)) {
  throw "Android build tools not found at $Tools"
}

$KeyStore = Join-Path $PSScriptRoot "witchy-lite-test.jks"
$KeyAlias = "witchylite"
$KeyPass = "android"

if (!(Test-Path -LiteralPath $KeyStore)) {
  & (Join-Path $Jdk "bin\keytool.exe") -genkeypair -v -keystore $KeyStore -alias $KeyAlias -keyalg RSA -keysize 2048 -validity 10000 -storepass $KeyPass -keypass $KeyPass -dname "CN=Witchy Ledger Lite, OU=Lite, O=WitchyLedger, L=Bangkok, C=TH"
  if ($LASTEXITCODE -ne 0) { throw "Failed to generate keystore" }
}

$stage = Join-Path $env:TEMP ("witchy-lite-apk-" + [guid]::NewGuid().ToString("N"))
$assets = Join-Path $stage "assets\www"
$classes = Join-Path $stage "classes"
$dex = Join-Path $stage "dex"
New-Item -ItemType Directory -Force $assets, $classes, $dex | Out-Null

$webRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Copy-Item -LiteralPath (Join-Path $webRoot "index.html") -Destination $assets
Copy-Item -LiteralPath (Join-Path $webRoot "styles.css") -Destination $assets
Copy-Item -LiteralPath (Join-Path $webRoot "app.js") -Destination $assets
$webAssets = Join-Path $assets "assets"
New-Item -ItemType Directory -Force $webAssets | Out-Null
Copy-Item -LiteralPath (Join-Path $webRoot "assets\witchbrook-magic-5x5.png") -Destination $webAssets -Force
Copy-Item -LiteralPath (Join-Path $webRoot "assets\greek-gods-5x5.png") -Destination $webAssets -Force
Copy-Item -LiteralPath (Join-Path $webRoot "assets\pokemon-pixel-5x5.png") -Destination $webAssets -Force
Copy-Item -LiteralPath (Join-Path $webRoot "assets\gundam-mecha-5x5.png") -Destination $webAssets -Force
Copy-Item -LiteralPath (Join-Path $webRoot "assets\gundam-bg-dark.jpg") -Destination $webAssets -Force
Copy-Item -LiteralPath (Join-Path $webRoot "assets\gundam-bg-light.jpg") -Destination $webAssets -Force
Copy-Item -LiteralPath (Join-Path $webRoot "assets\gundam-face-dark.jpg") -Destination $webAssets -Force
Copy-Item -LiteralPath (Join-Path $webRoot "assets\gundam-face-light.jpg") -Destination $webAssets -Force

function Run([string]$Executable, [string[]]$Arguments) {
  & $Executable @Arguments
  if ($LASTEXITCODE -ne 0) { throw "Build command failed: $Executable" }
}

Run (Join-Path $Jdk "bin\javac.exe") @("-encoding", "UTF-8", "-source", "8", "-target", "8", "-classpath", $AndroidJar, "-d", $classes, (Join-Path $PSScriptRoot "MainActivity.java"), (Join-Path $PSScriptRoot "AlarmReceiver.java"), (Join-Path $PSScriptRoot "ApkFileProvider.java"))
Run (Join-Path $BuildTools "aapt2.exe") @("compile", "--dir", (Join-Path $PSScriptRoot "res"), "-o", (Join-Path $stage "resources.zip"))
Run (Join-Path $BuildTools "aapt2.exe") @("link", "-I", $AndroidJar, "--manifest", (Join-Path $PSScriptRoot "AndroidManifest.xml"), "-A", (Join-Path $stage "assets"), "--min-sdk-version", "30", "--target-sdk-version", "35", "-o", (Join-Path $stage "unsigned.apk"), (Join-Path $stage "resources.zip"))

$classFiles = @(Get-ChildItem -LiteralPath $classes -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName)
Run (Join-Path $Jdk "bin\java.exe") (@("-cp", (Join-Path $BuildTools "lib\d8.jar"), "com.android.tools.r8.D8", "--lib", $AndroidJar, "--min-api", "30", "--output", $dex) + $classFiles)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open((Join-Path $stage "unsigned.apk"), [IO.Compression.ZipArchiveMode]::Update)
try {
  foreach ($entry in @($zip.Entries | Where-Object { $_.FullName.Contains("\") })) {
    $name = $entry.FullName.Replace("\", "/")
    $stream = $entry.Open()
    $memory = [IO.MemoryStream]::new()
    $stream.CopyTo($memory)
    $stream.Dispose()
    $entry.Delete()
    $replacement = $zip.CreateEntry($name)
    $out = $replacement.Open()
    $memory.Position = 0
    $memory.CopyTo($out)
    $out.Dispose()
    $memory.Dispose()
  }
  [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $dex "classes.dex"), "classes.dex") | Out-Null
} finally {
  $zip.Dispose()
}

Run (Join-Path $BuildTools "zipalign.exe") @("-f", "4", (Join-Path $stage "unsigned.apk"), (Join-Path $stage "aligned.apk"))
Run (Join-Path $Jdk "bin\java.exe") @("-jar", (Join-Path $BuildTools "lib\apksigner.jar"), "sign", "--ks", $KeyStore, "--ks-key-alias", $KeyAlias, "--ks-pass", "pass:$KeyPass", "--key-pass", "pass:$KeyPass", "--out", $Output, (Join-Path $stage "aligned.apk"))
Run (Join-Path $Jdk "bin\java.exe") @("-jar", (Join-Path $BuildTools "lib\apksigner.jar"), "verify", "--verbose", $Output)
Run (Join-Path $BuildTools "aapt.exe") @("dump", "badging", $Output)
Get-FileHash -Algorithm SHA256 -LiteralPath $Output
