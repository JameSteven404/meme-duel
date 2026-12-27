# Đưa bộ công cụ ở ổ E vào phiên PowerShell này rồi kiểm từng món:
#   . .\scripts\tools\env.ps1
# Không đổi PATH của máy. Đặt MEME_TOOLS nếu bộ công cụ nằm chỗ khác.
$tools = if ($env:MEME_TOOLS) { $env:MEME_TOOLS } else { 'E:\MemeDuel\tools' }
$unity = if ($env:UNITY_EDITOR) { $env:UNITY_EDITOR } else { 'D:\Unity\6000.3.30f1\Editor\Unity.exe' }
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
foreach ($dir in "$tools\bin", "$tools\winlibs\mingw64\bin", "$tools\renderdoc\RenderDoc_1.47_64") {
    if (($env:PATH -split ';') -notcontains $dir) { $env:PATH = "$dir;$env:PATH" }
}
$env:UNITY_EDITOR = $unity
$env:MUSIC_SKILL_CONFIG = "$tools\music-config.json".Replace('\', '/')
$env:ACEMUSIC_RUNTIME_DIR = "$tools\ace\runtime"
$env:XDG_DATA_HOME = "$tools\ace\data"
$env:HF_HOME = "$tools\ace\hf"
$env:UV_CACHE_DIR = "$tools\uv-cache"

# Agent đọc kết quả qua ống lệnh, nơi PowerShell 5.1 mặc định làm hỏng dấu tiếng Việt.
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$want = @(
    @('Rust', 'rustc', '--version', '1.100.1'),
    @('Trình biên dịch C (WinLibs)', "$tools\winlibs\mingw64\bin\gcc.exe", '--version', '16.2.0'),
    @('cargo-nextest', 'cargo-nextest', '--version', '0.9.154'),
    @('cargo-deny', 'cargo-deny', '--version', '0.22.3'),
    @('Node.js', 'node', '--version', 'v26.'),
    @('Git LFS', 'git-lfs', '--version', '3.8.'),
    @('FFmpeg', 'ffmpeg', '-version', '9.1'),
    @('Blender', $blender, '--version', '5.3.1'),
    @('Unity CLI', "$env:LOCALAPPDATA\Unity\bin\unity.exe", '--version', '1.'),
    @('RenderDoc', 'renderdoccmd', 'version', 'v1.47'),
    @('yt-dlp', 'yt-dlp', '--version', '2026.12.12'),
    @('gallery-dl', 'gallery-dl', '--version', '1.32.23'),
    @('Tách nền (rembg)', "$tools\venv-cutout\Scripts\python.exe", '-c "import importlib.metadata as m; print(m.version(''rembg''))"', '2.0.97'),
    @('Python cho âm thanh', "$tools\venv-audio\Scripts\python.exe", '--version', '3.14.'),
    @('ACE Music', "$tools\ace\acemusic.exe", '--version', '0.4.0')
)
$missing = 0
foreach ($row in $want) {
    $exe = (Get-Command $row[1] -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
    $got = ''
    if ($exe) {
        $info = New-Object Diagnostics.ProcessStartInfo $exe, $row[2]
        $info.UseShellExecute = $false; $info.RedirectStandardOutput = $true; $info.RedirectStandardError = $true; $info.CreateNoWindow = $true
        $run = [Diagnostics.Process]::Start($info)
        $err = $run.StandardError.ReadToEndAsync()
        $got = $run.StandardOutput.ReadToEnd() + $err.Result
    }
    if ($got.Contains($row[3])) { $state = 'đúng' } elseif ($exe) { $state = 'KHÁC BẢN'; $missing++ } else { $state = 'THIẾU'; $missing++ }
    '{0,-10} {1} (cần {2})' -f $state, $row[0], $row[3]
}
foreach ($file in $unity, $env:MUSIC_SKILL_CONFIG, "$tools\plugins\sfx-skill\skills\sound-effects\SKILL.md", "$tools\plugins\music-skill\skills\music-production\SKILL.md") {
    if (Test-Path -LiteralPath $file) { "{0,-10} {1}" -f 'có', $file } else { "{0,-10} {1}" -f 'THIẾU', $file; $missing++ }
}
if ($missing) { "Còn $missing món cần xem lại. Cách cài: docs\rust\CONG-CU.md" } else { 'Đủ công cụ.' }
