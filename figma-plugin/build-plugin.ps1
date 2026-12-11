# Собирает code.js: встраивает фотографии из images/ в src/code.js
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$srcPath = Join-Path $root "src\code.js"
$imgDir = Join-Path $root "images"
$outPath = Join-Path $root "code.js"

$src = Get-Content -Raw -Encoding UTF8 $srcPath
$files = Get-ChildItem $imgDir -Filter *.jpg | Sort-Object Name
$pairs = @()
foreach ($f in $files) {
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName))
  $pairs += '  "' + $f.Name + '": "' + $b64 + '"'
}
$json = "{`n" + ($pairs -join ",`n") + "`n}"
$code = $src.Replace("const IMAGES = __IMAGES__;", "const IMAGES = $json;")
[IO.File]::WriteAllText($outPath, $code, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Готово: $outPath ($([math]::Round((Get-Item $outPath).Length / 1MB, 2)) МБ)"
