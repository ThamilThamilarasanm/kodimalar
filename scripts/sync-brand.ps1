# Copies logos, fonts and design tokens from brand/ into each project.
# Edit files in brand/ only, then run this again.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$brand = Join-Path $root 'brand'

$projects = @(
  @{ Name = 'mobile'; Fonts = 'assets\fonts'; Logo = 'assets\logo'; Tokens = 'src\theme' },
  @{ Name = 'admin'; Fonts = 'public\fonts'; Logo = 'public\logo'; Tokens = 'src\theme' }
)

foreach ($project in $projects) {
  $target = Join-Path $root $project.Name
  if (-not (Test-Path (Join-Path $target 'package.json'))) {
    Write-Output "Skipped $($project.Name): project does not exist yet"
    continue
  }
  foreach ($folder in $project.Fonts, $project.Logo, $project.Tokens) {
    New-Item -ItemType Directory -Force (Join-Path $target $folder) | Out-Null
  }
  Copy-Item (Join-Path $brand 'fonts\*') (Join-Path $target $project.Fonts) -Force
  Copy-Item (Join-Path $brand 'logo\*') (Join-Path $target $project.Logo) -Force
  Copy-Item (Join-Path $brand 'tokens.json') (Join-Path $target $project.Tokens) -Force
  Write-Output "Updated $($project.Name)"
}
