param(
    [string]$PresentationPath = (Join-Path $PSScriptRoot 'proof-explanation-proposal-clean.pptx')
)

$ErrorActionPreference = 'Stop'
$resolvedDeck = (Resolve-Path -LiteralPath $PresentationPath).Path
$pdfPath = [System.IO.Path]::ChangeExtension($resolvedDeck, '.pdf')
$previewPath = Join-Path (Split-Path $PSScriptRoot -Parent) '.local/presentation-preview'
New-Item -ItemType Directory -Path $previewPath -Force | Out-Null

$powerPoint = New-Object -ComObject PowerPoint.Application
$presentation = $null
$originalCount = $powerPoint.Presentations.Count
$originalAlerts = $powerPoint.DisplayAlerts
try {
    $powerPoint.DisplayAlerts = 1
    $presentation = $powerPoint.Presentations.Open($resolvedDeck, 0, 0, 0)
    $effectCount = 0
    $clickCount = 0
    foreach ($slide in $presentation.Slides) {
        $sequence = $slide.TimeLine.MainSequence
        while ($sequence.Count -gt 0) { $sequence.Item(1).Delete() }
        $stages = @{}
        foreach ($shape in $slide.Shapes) {
            if ($shape.Name -match '^reveal_(\d+)_') {
                $stage = [int]$Matches[1]
                if (-not $stages.ContainsKey($stage)) { $stages[$stage] = @() }
                $stages[$stage] += $shape
            }
        }
        foreach ($stage in ($stages.Keys | Sort-Object)) {
            $first = $true
            foreach ($shape in $stages[$stage]) {
                $trigger = if ($first) { 1 } else { 2 }
                $effect = $sequence.AddEffect($shape, 10, 0, $trigger)
                $effect.Timing.Duration = 0.35
                $first = $false
                $effectCount++
            }
            $clickCount++
        }
    }
    $presentation.SaveAs($resolvedDeck, 24, -1)
    $presentation.SaveAs($pdfPath, 32)
    Get-ChildItem -LiteralPath $previewPath -File |
        Where-Object { $_.Name -match '^Slide\d+\.PNG$' } |
        ForEach-Object { Remove-Item -LiteralPath $_.FullName }
    $presentation.Export($previewPath, 'PNG', 1600, 900)
    $overflow = @()
    foreach ($slide in $presentation.Slides) {
        foreach ($shape in $slide.Shapes) {
            if ($shape.HasTextFrame -eq -1 -and $shape.TextFrame.HasText -eq -1) {
                $range = $shape.TextFrame.TextRange
                if ($range.BoundHeight -gt ($shape.Height + 2) -or $range.BoundWidth -gt ($shape.Width + 2)) {
                    $overflow += ('Slide {0}, {1}: bound {2:N1}x{3:N1}, box {4:N1}x{5:N1}: {6}' -f $slide.SlideIndex, $shape.Name, $range.BoundWidth, $range.BoundHeight, $shape.Width, $shape.Height, $range.Text)
                }
            }
        }
    }
    if ($overflow.Count -gt 0) {
        $overflow | Write-Output
        throw 'Presentation has text outside its assigned text box.'
    }
    Write-Output ('Exported {0} slides; no text-box overflow detected.' -f $presentation.Slides.Count)
    Write-Output ('Added {0} click stages across {1} fade effects.' -f $clickCount, $effectCount)
    Write-Output $pdfPath
    Write-Output $previewPath
} finally {
    if ($null -ne $presentation) {
        $presentation.Close()
        [System.Runtime.InteropServices.Marshal]::ReleaseComObject($presentation) | Out-Null
    }
    $powerPoint.DisplayAlerts = $originalAlerts
    if ($originalCount -eq 0) { $powerPoint.Quit() }
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($powerPoint) | Out-Null
}
