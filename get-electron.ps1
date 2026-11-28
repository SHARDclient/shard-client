$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$v = (Get-Content "$PSScriptRoot\node_modules\electron\package.json" -Raw | ConvertFrom-Json).version
$a = switch ($env:PROCESSOR_ARCHITECTURE) { 'ARM64' { 'arm64' } 'x86' { 'ia32' } default { 'x64' } }
$zip = "$env:TEMP\electron-$v.zip"
$name = "electron-v$v-win32-$a.zip"
Write-Host "Lade Electron $v ($a) von GitHub ..."
try {
  Invoke-WebRequest "https://github.com/electron/electron/releases/download/v$v/$name" -OutFile $zip -UseBasicParsing
} catch {
  Write-Host "GitHub nicht erreichbar, versuche Spiegel-Server ..."
  Invoke-WebRequest "https://npmmirror.com/mirrors/electron/$v/$name" -OutFile $zip -UseBasicParsing
}
$d = "$PSScriptRoot\node_modules\electron\dist"
if (Test-Path $d) { Remove-Item $d -Recurse -Force }
Write-Host "Entpacke ..."
Expand-Archive $zip -DestinationPath $d -Force
Set-Content "$PSScriptRoot\node_modules\electron\path.txt" "electron.exe" -NoNewline
Remove-Item $zip -Force
Write-Host "Fertig."
