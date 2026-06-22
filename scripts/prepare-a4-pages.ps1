param(
  [string]$SourceRoot = (Join-Path $PSScriptRoot '..\approved-images'),
  [string]$OutputRoot = (Join-Path $PSScriptRoot '..\print-prep\a4'),
  [ValidateSet('both', 'english', 'hatam')]
  [string]$Language = 'both',
  [double]$TrimWidthInches = 8.27,
  [double]$TrimHeightInches = 11.69,
  [double]$BleedInches = 0,
  [int]$TargetDpi = 300,
  [ValidateSet('png', 'jpg')]
  [string]$Format = 'png',
  [int]$JpegQuality = 92,
  [switch]$Overwrite
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

function Get-LanguageTag {
  param([string]$FileName)

  $lower = $FileName.ToLowerInvariant()
  if ($lower -match 'hatam') { return 'hatam' }
  if ($lower -match 'english') { return 'english' }
  return $null
}

function Save-Bitmap {
  param(
    [System.Drawing.Bitmap]$Bitmap,
    [string]$Path,
    [string]$Format,
    [int]$JpegQuality
  )

  if ($Format -eq 'png') {
    $Bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    return
  }

  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq 'image/jpeg' } |
    Select-Object -First 1

  $encoder = [System.Drawing.Imaging.Encoder]::Quality
  $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter($encoder, [long]$JpegQuality)
  try {
    $Bitmap.Save($Path, $codec, $encoderParams)
  }
  finally {
    $encoderParams.Dispose()
  }
}

function New-PreparedBitmap {
  param(
    [System.Drawing.Image]$SourceImage,
    [int]$TargetWidth,
    [int]$TargetHeight
  )

  $target = New-Object System.Drawing.Bitmap($TargetWidth, $TargetHeight)
  $target.SetResolution(300, 300)

  $graphics = [System.Drawing.Graphics]::FromImage($target)
  try {
    $graphics.Clear([System.Drawing.Color]::White)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    $scale = [Math]::Min($TargetWidth / $SourceImage.Width, $TargetHeight / $SourceImage.Height)
    $drawWidth = [int][Math]::Round($SourceImage.Width * $scale)
    $drawHeight = [int][Math]::Round($SourceImage.Height * $scale)
    $offsetX = [int][Math]::Floor(($TargetWidth - $drawWidth) / 2)
    $offsetY = [int][Math]::Floor(($TargetHeight - $drawHeight) / 2)

    if ($offsetX -gt 0) {
      $leftFill = [System.Drawing.Rectangle]::new(0, $offsetY, $offsetX, $drawHeight)
      $rightFill = [System.Drawing.Rectangle]::new(($offsetX + $drawWidth), $offsetY, ($TargetWidth - ($offsetX + $drawWidth)), $drawHeight)
      $leftSample = [System.Drawing.Rectangle]::new(0, 0, 1, $SourceImage.Height)
      $rightSample = [System.Drawing.Rectangle]::new(($SourceImage.Width - 1), 0, 1, $SourceImage.Height)

      if ($leftFill.Width -gt 0) {
        $graphics.DrawImage($SourceImage, $leftFill, $leftSample, [System.Drawing.GraphicsUnit]::Pixel)
      }

      if ($rightFill.Width -gt 0) {
        $graphics.DrawImage($SourceImage, $rightFill, $rightSample, [System.Drawing.GraphicsUnit]::Pixel)
      }
    }

    if ($offsetY -gt 0) {
      $topFill = [System.Drawing.Rectangle]::new(0, 0, $TargetWidth, $offsetY)
      $bottomFill = [System.Drawing.Rectangle]::new(0, ($offsetY + $drawHeight), $TargetWidth, ($TargetHeight - ($offsetY + $drawHeight)))
      $topSample = [System.Drawing.Rectangle]::new(0, 0, $SourceImage.Width, 1)
      $bottomSample = [System.Drawing.Rectangle]::new(0, ($SourceImage.Height - 1), $SourceImage.Width, 1)

      if ($topFill.Height -gt 0) {
        $graphics.DrawImage($SourceImage, $topFill, $topSample, [System.Drawing.GraphicsUnit]::Pixel)
      }

      if ($bottomFill.Height -gt 0) {
        $graphics.DrawImage($SourceImage, $bottomFill, $bottomSample, [System.Drawing.GraphicsUnit]::Pixel)
      }
    }

    $drawRect = [System.Drawing.Rectangle]::new($offsetX, $offsetY, $drawWidth, $drawHeight)
    $graphics.DrawImage($SourceImage, $drawRect)
  }
  finally {
    $graphics.Dispose()
  }

  return $target
}

function Convert-InchesToPixels {
  param(
    [double]$Inches,
    [int]$Dpi
  )

  return [int][Math]::Round($Inches * $Dpi)
}

if (-not (Test-Path -LiteralPath $SourceRoot)) {
  throw "Source root not found: $SourceRoot"
}

$resolvedSourceRoot = (Resolve-Path -LiteralPath $SourceRoot).Path
if (-not (Test-Path -LiteralPath $OutputRoot)) {
  New-Item -ItemType Directory -Path $OutputRoot | Out-Null
}
$resolvedOutputRoot = (Resolve-Path -LiteralPath $OutputRoot).Path
$pageWidthInches = $TrimWidthInches + ($BleedInches * 2)
$pageHeightInches = $TrimHeightInches + ($BleedInches * 2)
$targetWidth = Convert-InchesToPixels -Inches $pageWidthInches -Dpi $TargetDpi
$targetHeight = Convert-InchesToPixels -Inches $pageHeightInches -Dpi $TargetDpi

$languageLabel = if ($Language -eq 'both') { 'all languages' } else { $Language }
Write-Output "Preparing print pages from $resolvedSourceRoot"
Write-Output "Writing $languageLabel output to $resolvedOutputRoot"
Write-Output "Trim size: ${TrimWidthInches}in x ${TrimHeightInches}in"
Write-Output "Bleed: ${BleedInches}in"
Write-Output "Canvas: ${targetWidth}px x ${targetHeight}px @ ${TargetDpi}dpi"

$summary = New-Object System.Collections.Generic.List[object]
$directories = Get-ChildItem -LiteralPath $resolvedSourceRoot -Directory | Sort-Object Name

foreach ($directory in $directories) {
  $pngFiles = Get-ChildItem -LiteralPath $directory.FullName -File -Filter *.png | Sort-Object Name
  foreach ($file in $pngFiles) {
    $fileLanguage = Get-LanguageTag -FileName $file.Name
    if (-not $fileLanguage) {
      Write-Warning "Skipping file with no language tag: $($file.FullName)"
      continue
    }

    if ($Language -ne 'both' -and $fileLanguage -ne $Language) {
      continue
    }

    $languageFolder = Join-Path $resolvedOutputRoot $fileLanguage
    $pageFolder = Join-Path $languageFolder $directory.Name
    if (-not (Test-Path -LiteralPath $pageFolder)) {
      New-Item -ItemType Directory -Path $pageFolder -Force | Out-Null
    }

    $extension = if ($Format -eq 'png') { '.png' } else { '.jpg' }
    $pageCode = if ($directory.Name -match '^(page-\d{3})') { $Matches[1] } else { $directory.Name }
    $outputPath = Join-Path $pageFolder ($pageCode + '-' + $fileLanguage + '-a4' + $extension)

    if ((Test-Path -LiteralPath $outputPath) -and -not $Overwrite) {
      Write-Output "Skipping existing file: $outputPath"
      continue
    }

    $sourceImage = [System.Drawing.Image]::FromFile($file.FullName)
    try {
      $preparedBitmap = New-PreparedBitmap -SourceImage $sourceImage -TargetWidth $targetWidth -TargetHeight $targetHeight
      try {
        Save-Bitmap -Bitmap $preparedBitmap -Path $outputPath -Format $Format -JpegQuality $JpegQuality
      }
      finally {
        $preparedBitmap.Dispose()
      }
    }
    finally {
      $sourceImage.Dispose()
    }

    $summary.Add([PSCustomObject]@{
      source = $file.FullName
      output = $outputPath
      language = $fileLanguage
      trimWidthInches = $TrimWidthInches
      trimHeightInches = $TrimHeightInches
      bleedInches = $BleedInches
      targetDpi = $TargetDpi
      targetWidth = $targetWidth
      targetHeight = $targetHeight
      format = $Format
    }) | Out-Null

    Write-Output "Prepared $($directory.Name) [$fileLanguage] -> $outputPath"
  }
}

$summaryPath = Join-Path $resolvedOutputRoot 'manifest.json'
$summary | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $summaryPath -Encoding UTF8
Write-Output "Wrote manifest: $summaryPath"
Write-Output "Prepared files: $($summary.Count)"
