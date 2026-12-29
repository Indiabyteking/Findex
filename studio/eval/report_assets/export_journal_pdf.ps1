$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$docxPath = Join-Path $repoRoot '金融计量学结课报告.docx'
$pdfPath  = Join-Path $repoRoot '金融计量学结课报告.pdf'

$beforePids = @(Get-Process -Name WINWORD -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id)
$word = $null
$doc  = $null
try {
    $word = New-Object -ComObject Word.Application
    $word.Visible = $false
    $word.DisplayAlerts = 0
    try { $word.AutomationSecurity = 3 } catch {}
    try { $word.Options.UpdateFieldsAtPrint = $true } catch {}

    # Office 16 PIA Interop [ref] boxing for strict Read-Only open
    [object]$pDocx  = [string]$docxPath
    [object]$fFalse = $false
    [object]$fTrue  = $true
    $doc = $word.Documents.Open([ref]$pDocx, [ref]$fFalse, [ref]$fTrue, [ref]$fFalse)

    # wdExportFormatPDF=17, wdExportCreateHeadingBookmarks=1
    $doc.ExportAsFixedFormat([string]$pdfPath, 17, $false, 0, 0, 1, 1, 0, $true, $true, 1)
    $pages = $doc.ComputeStatistics(2)
    Write-Output "Journal PDF exported cleanly: $pdfPath (Word pages=$pages)"
} finally {
    [object]$noSave = [int]0
    if ($null -ne $doc) {
        try { $doc.Close([ref]$noSave) } catch {}
        [System.Runtime.Interopservices.Marshal]::ReleaseComObject($doc) | Out-Null
    }
    if ($null -ne $word) {
        try { $word.Quit([ref]$noSave) } catch {}
        [System.Runtime.Interopservices.Marshal]::ReleaseComObject($word) | Out-Null
    }
    [GC]::Collect()
    [GC]::WaitForPendingFinalizers()
    [GC]::Collect()
    Start-Sleep -Milliseconds 400
    $afterProcs = Get-Process -Name WINWORD -ErrorAction SilentlyContinue | Where-Object {
        ($_.Id -notin $beforePids) -and ($_.MainWindowHandle -eq 0)
    }
    foreach ($p in $afterProcs) {
        try { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } catch {}
    }
}
