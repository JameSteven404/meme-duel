#requires -Version 5.1
# One completed recording at a time. Only the numbered JPGs can be removed,
# after the archive has been closed, reopened and checked entry by entry.
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_-]{1,60}$')][string] $Label,
    [Parameter(Mandatory)][string] $Destination,
    [switch] $RemoveFrames
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$sha = [Security.Cryptography.SHA256]::Create()
$blocked = [IO.FileAttributes]::ReparsePoint -bor [IO.FileAttributes]::Offline
function Assert-LocalPath([string] $Path) {
    if ($Path -notmatch '^([A-Za-z]:)?[\\/]' -or [IO.Path]::GetFullPath($Path) -cne $Path) {
        throw "Đường dẫn không rõ ràng $Path"
    }
    for ($p = $Path; $p; $p = [IO.Path]::GetDirectoryName($p)) {
        if ([IO.File]::GetAttributes($p) -band $blocked) { throw "Bỏ qua đường dẫn liên kết $p" }
    }
}
function Assert-Idle([string] $Folder) {
    # Windows PowerShell 5.1 has no $IsWindows.
    if ($IsWindows -eq $false) { return }
    $owner = Get-CimInstance Win32_Process | Where-Object {
        $_.ProcessId -ne $PID -and $_.CommandLine -and
        $_.CommandLine.Replace('/', '\').IndexOf($Folder, [StringComparison]::OrdinalIgnoreCase) -ge 0
    }
    if ($owner) { throw "Đang dùng $Folder" }
}
function Assert-Unchanged([IO.FileInfo] $File) {
    $now = [IO.FileInfo]::new($File.FullName)
    if (!$now.Exists -or $now.Attributes -band $blocked -or $now.Length -ne $File.Length -or
        $now.LastWriteTimeUtc -ne $File.LastWriteTimeUtc -or $now.CreationTimeUtc -ne $File.CreationTimeUtc) {
        throw "Tệp đã thay đổi $($File.FullName)"
    }
}
$qa = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../arena/out/qa'))
$source = [IO.Path]::GetFullPath((Join-Path $qa $Label))
if ([IO.Path]::GetDirectoryName($source) -cne $qa) { throw 'Sai phạm vi QA' }
Assert-LocalPath $source
$dest = (Get-Item -LiteralPath $Destination -Force).FullName -replace '(?<=[^:\\/])[\\/]$'
Assert-LocalPath $dest
if (![IO.Directory]::Exists($dest) -or $dest.Equals($qa, [StringComparison]::OrdinalIgnoreCase) -or
    $dest.StartsWith($qa + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Chọn thư mục lưu có sẵn bên ngoài vùng QA'
}
$target = Join-Path $dest ($Label + '.zip')
if (Test-Path -LiteralPath $target) { throw "Trùng tên $target" }
if (Test-Path -LiteralPath (Join-Path $source 'failure.txt')) { throw 'Bản quay gặp lỗi' }
$files = @{}
foreach ($file in [IO.DirectoryInfo]::new($source).EnumerateFiles()) {
    if ($file.Attributes -band $blocked -or $files.ContainsKey($file.Name)) { throw "Tệp bất thường $file" }
    $files[$file.Name] = $file
}
foreach ($name in 'done.txt', 'chapters.tsv', 'audio.wav') {
    if (!$files.ContainsKey($name) -or !$files[$name].Length) { throw "Thiếu $name" }
}
if ($files.ContainsKey('player.log') -and (Select-String -LiteralPath $files['player.log'].FullName -SimpleMatch 'Missing sound ' -Quiet)) {
    throw 'Bản quay thiếu âm thanh'
}
$done = $files['done.txt']
if ([IO.File]::ReadAllText($done.FullName).Trim() -cnotmatch '^PASS movie ([1-9]\d{0,4})$') {
    throw 'Chưa quay xong'
}
$count = [int]$Matches[1]
if (@($files.Keys | Where-Object { $_ -match '^\d+\.jpg$' }).Count -ne $count) { throw 'Sai số khung' }
$frames = for ($i = 0; $i -lt $count; $i++) {
    $key = '{0:D5}.jpg' -f $i
    $file = $files[$key]
    if (!$file -or $file.Name -cne $key -or !$file.Length -or $file.LastWriteTimeUtc -gt $done.LastWriteTimeUtc) {
        throw "Khung không hợp lệ $key"
    }
    $file
}
$entries = @($frames) + @($done, $files['chapters.tsv'], $files['audio.wav'])
if ($files.ContainsKey('chapters-original.tsv')) { $entries += $files['chapters-original.tsv'] }
$bytes = ($frames | Measure-Object Length -Sum).Sum
$action = "Lưu $count khung vào $target"
if ($RemoveFrames) { $action += ' rồi dọn JPG đã xác minh' }
if (!$PSCmdlet.ShouldProcess($source, $action)) { return }
Assert-Idle $source
$hashes = @{}
# A power cut cannot leave an unfinished archive under the final name.
# Keep the staging file in the same folder for a no-overwrite rename.
$partial = Join-Path $dest ('.' + $Label + '-' + [Guid]::NewGuid().ToString('N') + '.partial')
if ([IO.Path]::GetDirectoryName($partial) -cne $dest -or [IO.Path]::GetDirectoryName($target) -cne $dest) {
    throw 'Sai thư mục lưu'
}
$written = $false
$output = [IO.File]::Open($partial, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
try {
    $zip = [IO.Compression.ZipArchive]::new($output, [IO.Compression.ZipArchiveMode]::Create, $true)
    try {
        foreach ($file in $entries) {
            Assert-Unchanged $file
            $data = [IO.File]::ReadAllBytes($file.FullName)
            $hashes[$file.Name] = [BitConverter]::ToString($sha.ComputeHash($data))
            $entry = $zip.CreateEntry($file.Name, [IO.Compression.CompressionLevel]::NoCompression)
            $entry.LastWriteTime = $file.LastWriteTimeUtc
            $stream = $entry.Open()
            try { $stream.Write($data, 0, $data.Length) } finally { $stream.Dispose() }
        }
    } finally { $zip.Dispose() }
    $output.Flush($true)
    $written = $true
} finally {
    $output.Dispose()
    if (!$written -and [IO.File]::Exists($partial)) {
        Assert-LocalPath $partial
        Remove-Item -LiteralPath $partial -ErrorAction Stop
    }
}
Assert-LocalPath $partial
[IO.File]::Move($partial, $target)
Assert-LocalPath $target
$backup = Get-Item -LiteralPath $target
$zip = [IO.Compression.ZipFile]::OpenRead($target)
try {
    if ($zip.Entries.Count -ne $entries.Count) { throw 'Số tệp trong ZIP không khớp' }
    foreach ($file in $entries) {
        $entry = $zip.GetEntry($file.Name)
        if (!$entry -or $entry.Length -ne $file.Length) { throw "Sai kích thước $file" }
        $stream = $entry.Open()
        try { $hash = [BitConverter]::ToString($sha.ComputeHash($stream)) }
        finally { $stream.Dispose() }
        if ($hash -cne $hashes[$file.Name]) { throw "Sai nội dung $file" }
    }
    if ($RemoveFrames) {
        Assert-Idle $source
        Assert-LocalPath $source
        Assert-LocalPath $target
        Assert-Unchanged $backup
        foreach ($file in $entries) { Assert-Unchanged $file }
        foreach ($file in $frames) {
            if ($file.DirectoryName -cne $source -or $file.Name -cnotmatch '^\d{5}\.jpg$') { throw 'Sai đường dẫn khung' }
            Assert-Unchanged $file
            Remove-Item -LiteralPath $file.FullName -ErrorAction Stop
        }
    }
} finally { $zip.Dispose() }
[pscustomobject]@{
    Archive = $target
    Verified = $entries.Count
    Frames = $count
    RemovedBytes = if ($RemoveFrames) { $bytes } else { 0 }
}
