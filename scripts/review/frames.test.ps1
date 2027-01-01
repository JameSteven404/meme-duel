#requires -Version 5.1
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.IO.Compression.FileSystem
$temp = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\', '/')
$key = 'duel-frames-' + [Guid]::NewGuid().ToString('N')
$root = Join-Path $temp $key
if (Test-Path -LiteralPath $root) { throw 'Thư mục thử đã tồn tại' }
$qa = Join-Path $root 'arena/out/qa'
$scripts = Join-Path $root 'scripts/review'
$save = Join-Path $root 'backup'
$run = Join-Path $scripts 'frames.ps1'
function New-Take([string] $Name) {
    $dir = Join-Path $qa $Name
    [void][IO.Directory]::CreateDirectory($dir)
    foreach ($file in '00000.jpg', '00001.jpg', 'audio.wav', 'chapters.tsv', 'chapters-original.tsv', 'player.log', 'keep.jpg') {
        [IO.File]::WriteAllText((Join-Path $dir $file), "fixture $file")
    }
    [IO.File]::WriteAllText((Join-Path $dir 'done.txt'), 'PASS movie 2')
    $dir
}
function Assert-Rejected([string] $Name, [string] $Reason) {
    try { & $run -Label $Name -Destination $save -RemoveFrames }
    catch { if ($_.Exception.Message -like "*$Reason*") { return }; throw }
    throw "Không chặn $Name"
}
try {
    [void][IO.Directory]::CreateDirectory($scripts)
    [void][IO.Directory]::CreateDirectory($save)
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'frames.ps1') -Destination $run
    $one = New-Take 'only-copy'
    $r = & $run -Label 'only-copy' -Destination $save
    if ($r.RemovedBytes -ne 0 -or $r.Verified -ne 6 -or !(Test-Path "$one/00001.jpg")) { throw 'Mất bản gốc' }
    Assert-Rejected 'only-copy' 'Trùng tên'
    # Stop the second read, as when a recorder still has an open write handle.
    # A retry must work without overwriting any prior file or losing the first frame.
    $incomplete = New-Take 'retry'
    $locked = [IO.File]::Open("$incomplete/00001.jpg", 'Open', 'ReadWrite', 'None')
    $interrupted = $false
    try {
        try { & $run -Label 'retry' -Destination $save -RemoveFrames }
        catch [IO.IOException] { $interrupted = $true }
    } finally { $locked.Dispose() }
    if (!$interrupted -or (Test-Path "$save/retry.zip") -or (Get-ChildItem -LiteralPath $save -Force -Filter '*.partial') -or
        !(Test-Path "$incomplete/00000.jpg") -or
        !(Test-Path "$incomplete/00001.jpg")) { throw 'Lần ghi bị ngắt để lại ZIP hoặc mất khung gốc' }
    [IO.File]::WriteAllText("$save/.retry-preexisting.partial", 'keep')
    $again = & $run -Label 'retry' -Destination "$save/" -RemoveFrames
    if ([IO.File]::ReadAllText("$save/.retry-preexisting.partial") -cne 'keep') { throw 'Dọn nhầm bản tạm có sẵn' }
    if ($again.Verified -ne 6 -or !(Test-Path "$save/retry.zip")) { throw 'Không thể lưu lại sau khi gián đoạn' }
    $two = New-Take 'move-2'
    & $run -Label 'move-2' -Destination $save -RemoveFrames -WhatIf
    if ((Test-Path "$save/move-2.zip") -or !(Test-Path "$two/00000.jpg")) { throw 'Duyệt thử đã ghi dữ liệu' }
    $r = & $run -Label 'move-2' -Destination $save -RemoveFrames
    if ($r.RemovedBytes -le 0 -or (Test-Path "$two/00000.jpg") -or (Test-Path "$two/00001.jpg")) { throw 'Còn khung' }
    if ((Get-ChildItem -LiteralPath $two -File).Count -ne 6) { throw 'Dọn nhầm tệp' }
    $zip = [IO.Compression.ZipFile]::OpenRead($r.Archive)
    try {
        $reader = [IO.StreamReader]::new($zip.GetEntry('00001.jpg').Open())
        try { if ($reader.ReadToEnd() -cne 'fixture 00001.jpg') { throw 'Sai nội dung' } }
        finally { $reader.Dispose() }
    } finally { $zip.Dispose() }
    $missing = New-Take 'missing'
    Remove-Item -LiteralPath "$missing/00001.jpg"
    Assert-Rejected 'missing' 'Sai số khung'
    $late = New-Take 'late'
    [IO.File]::SetLastWriteTimeUtc("$late/00001.jpg", [datetime]::UtcNow.AddMinutes(1))
    Assert-Rejected 'late' 'Khung không hợp lệ'
    $bad = New-Take 'failed'
    [IO.File]::WriteAllText("$bad/failure.txt", 'fail')
    Assert-Rejected 'failed' 'gặp lỗi'
    $silent = New-Take 'silent'
    [IO.File]::AppendAllText("$silent/player.log", 'Missing sound cue')
    Assert-Rejected 'silent' 'thiếu âm thanh'
    if ((Test-Path "$save/silent.zip") -or !(Test-Path "$silent/00000.jpg")) { throw 'Đã dọn nhầm bản thiếu âm' }
    if (!(Test-Path "$missing/00000.jpg") -or !(Test-Path "$late/00000.jpg") -or !(Test-Path "$bad/00000.jpg")) { throw 'Bản lỗi bị sửa' }
    'Đạt · chỉ sao, tên trùng, ghi bị ngắt và thử lại, duyệt thử, đọc lại ZIP, giữ nhật ký, thiếu khung, sửa muộn, bản lỗi'
} finally {
    if (([IO.Path]::GetDirectoryName($root) -ceq $temp) -and
        ((Resolve-Path -LiteralPath $root).ProviderPath -ceq $root) -and
        ([IO.Path]::GetFileName($root) -ceq $key) -and
        !(Get-Item -LiteralPath $root).LinkType -and
        !(Get-ChildItem -LiteralPath $root -Recurse -Force -Attributes ReparsePoint)) {
        Remove-Item -LiteralPath $root -Recurse -Force
    }
}
