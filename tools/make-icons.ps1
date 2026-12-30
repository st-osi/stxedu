# Generates the PWA PNG icons for stxmath from code (no external tools needed).
# Run from the repo root: powershell -NoProfile -ExecutionPolicy Bypass -File tools/make-icons.ps1
Add-Type -AssemblyName System.Drawing

function New-RoundRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function New-StxMathIcon([int]$size, [string]$outPath, [string]$mode) {
    # mode: "any" (cream bg + teal tile), "maskable" (full teal, small art), "apple" (full teal, large art)
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    # Opaque background everywhere: iOS fills transparent corners with black.
    $cream = [System.Drawing.ColorTranslator]::FromHtml("#fbf8f1")
    $g.Clear($cream)

    $teal = [System.Drawing.ColorTranslator]::FromHtml("#0d9488")
    $tealLight = [System.Drawing.ColorTranslator]::FromHtml("#14b8a6")
    $white = [System.Drawing.Color]::White
    $yellow = [System.Drawing.ColorTranslator]::FromHtml("#fde047")
    $coral = [System.Drawing.ColorTranslator]::FromHtml("#fb7185")

    if ($mode -eq "any") {
        $pad = $size * 0.05
        $r = $size * 0.24
        $path = New-RoundRectPath $pad $pad ($size - 2 * $pad) ($size - 2 * $pad) $r
        $p1 = New-Object System.Drawing.PointF 0, 0
        $p2 = New-Object System.Drawing.PointF $size, $size
        $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $p1, $p2, $tealLight, $teal
        $g.FillPath($bg, $path)
        $bg.Dispose()
        $path.Dispose()
        $scale = 1.0
    } else {
        # Full-bleed square gradient; iOS applies its own rounded mask.
        $p1 = New-Object System.Drawing.PointF 0, 0
        $p2 = New-Object System.Drawing.PointF $size, $size
        $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $p1, $p2, $tealLight, $teal
        $g.FillRectangle($bg, 0, 0, $size, $size)
        $bg.Dispose()
        $scale = if ($mode -eq "maskable") { 0.78 } else { 0.86 }
    }

    # Draw the "+" and "=" marks in a 64x64 coordinate space, centered and scaled.
    $g.TranslateTransform($size / 2, $size / 2)
    $k = [float](($size * $scale) / 64.0)
    $g.ScaleTransform($k, $k)
    $g.TranslateTransform(-32, -32)

    $penW = $size * $scale / 64.0
    $whitePen = New-Object System.Drawing.Pen $white, ([float](6.5 * $penW))
    $whitePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $whitePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($whitePen, 18, 25, 35, 25)
    $g.DrawLine($whitePen, 26.5, 16.5, 26.5, 33.5)
    $whitePen.Dispose()

    $yellowPen = New-Object System.Drawing.Pen $yellow, ([float](5.5 * $penW))
    $yellowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $yellowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $g.DrawLine($yellowPen, 34, 41, 47, 41)
    $g.DrawLine($yellowPen, 34, 48, 47, 48)
    $yellowPen.Dispose()

    $coralBrush = New-Object System.Drawing.SolidBrush $coral
    $g.FillEllipse($coralBrush, 42, 14, 12, 12)
    $coralBrush.Dispose()

    $g.Dispose()
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "wrote $outPath"
}

$outDir = Join-Path (Get-Location) "public\icons"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

New-StxMathIcon 180 (Join-Path $outDir "icon-180.png") "apple"
New-StxMathIcon 192 (Join-Path $outDir "icon-192.png") "any"
New-StxMathIcon 512 (Join-Path $outDir "icon-512.png") "any"
New-StxMathIcon 512 (Join-Path $outDir "icon-maskable-512.png") "maskable"
