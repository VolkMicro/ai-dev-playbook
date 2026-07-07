#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Scaffold a target project from the AI Dev Playbook templates.
.EXAMPLE
  ./bootstrap.ps1 -Target C:\path\to\new-project
.EXAMPLE
  ./bootstrap.ps1 -Target ../new-project -Force
#>
param(
  [Parameter(Mandatory = $true)][string]$Target,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$kit = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $kit 'templates'

if (-not (Test-Path $Target)) {
  New-Item -ItemType Directory -Path $Target -Force | Out-Null
  Write-Host "Created target directory: $Target"
}

$items = Get-ChildItem -Path $src -Recurse -File
foreach ($item in $items) {
  $rel = $item.FullName.Substring($src.Length).TrimStart('\', '/')
  $dest = Join-Path $Target $rel
  $destDir = Split-Path -Parent $dest
  if (-not (Test-Path $destDir)) { New-Item -ItemType Directory -Path $destDir -Force | Out-Null }
  if ((Test-Path $dest) -and -not $Force) {
    Write-Host "skip (exists): $rel   [use -Force to overwrite]" -ForegroundColor Yellow
    continue
  }
  Copy-Item -Path $item.FullName -Destination $dest -Force
  Write-Host "copied: $rel" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done. Next:" -ForegroundColor Cyan
Write-Host "  1. Fill in the TODOs in $Target\AGENTS.md (routing map + scoped commands)."
Write-Host "  2. Adjust permissions.deny in $Target\.claude\settings.json for this repo."
Write-Host "  3. Open the project in your agent and say: 'Read AGENTS.md and apply the dev playbook.'"
Write-Host "  4. For non-Claude agents, wire the adapter (see adapters/README.md)."
