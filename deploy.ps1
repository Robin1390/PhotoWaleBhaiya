# Deploy PhotoWale Bhaiya to Azure Static Web Apps
#   pwsh -File deploy.ps1              → package + deploy to production
#   pwsh -File deploy.ps1 -PackageOnly → just build the dist\ folder
#
# Needs Node.js once:  winget install OpenJS.NodeJS.LTS
# Deployment token: Azure portal → your Static Web App → Overview → "Manage deployment token".
# Keep the token private: don't commit it or paste it into chats. This script asks for it with hidden input,
# or reads it from the SWA_CLI_DEPLOYMENT_TOKEN environment variable.
param([switch]$PackageOnly)
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$dist = Join-Path $root "dist"

# 1. Package only the files the website needs (no scripts, notes or dev config)
$include = @("index.html", "admin.html", "staticwebapp.config.json", "css", "js", "assets")
if (Test-Path $dist) { Remove-Item $dist -Recurse -Force }
New-Item -ItemType Directory $dist | Out-Null
foreach ($item in $include) {
  $src = Join-Path $root $item
  if (Test-Path $src) { Copy-Item $src -Destination $dist -Recurse }
  else { Write-Warning "Missing: $item" }
}
# The original 2000px logo isn't used by the site; keep the upload small
Remove-Item (Join-Path $dist "assets\brand\logo-original.png") -ErrorAction SilentlyContinue

$files = Get-ChildItem $dist -Recurse -File
$sizeKb = [math]::Round(($files | Measure-Object Length -Sum).Sum / 1KB)
Write-Host "Packaged $($files.Count) files ($sizeKb KB) into dist\" -ForegroundColor Green
$files | ForEach-Object { "  " + $_.FullName.Substring($dist.Length + 1) }

if ($PackageOnly) { return }

# 2. Deploy
if (-not (Get-Command npx -ErrorAction SilentlyContinue)) {
  Write-Host "`nNode.js is needed for the Azure deploy tool. Install it with:" -ForegroundColor Yellow
  Write-Host "  winget install OpenJS.NodeJS.LTS"
  Write-Host "then close and reopen the terminal, and run this script again."
  exit 1
}
if (-not $env:SWA_CLI_DEPLOYMENT_TOKEN) {
  $secure = Read-Host "Paste the deployment token (input hidden)" -AsSecureString
  $env:SWA_CLI_DEPLOYMENT_TOKEN = [System.Net.NetworkCredential]::new("", $secure).Password
}
try {
  npx --yes @azure/static-web-apps-cli deploy $dist --env production
} finally {
  Remove-Item Env:SWA_CLI_DEPLOYMENT_TOKEN -ErrorAction SilentlyContinue
}
