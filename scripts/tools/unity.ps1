# Điều khoản Unity chỉ cho agent dùng Editor qua Unity CLI, nên mọi script đi qua hàm này.
# CLI tự thêm -batchmode, -quit và -projectPath. Đặt UNITY_CLI nếu CLI nằm chỗ khác.
function Invoke-DuelUnity([string]$Editor, [string]$Project, [string]$Log, [string[]]$Flags) {
    $cli = if ($env:UNITY_CLI) { $env:UNITY_CLI } else { Join-Path $env:LOCALAPPDATA 'Unity\bin\unity.exe' }
    if (!(Test-Path -LiteralPath $cli)) { throw "Unity CLI not found at $cli. See docs\rust\CONG-CU.md" }
    # Editor chép cả dòng lệnh, gồm mã đăng nhập mà CLI đưa cho nó, vào nhật ký. Nên nó ghi vào tệp .raw,
    # còn $Log chỉ nhận bản đã che khi chạy xong. Lượt bị giết để lại tệp .raw, lượt sau dọn.
    $raw = "$Log.raw"
    [void][IO.Directory]::CreateDirectory((Split-Path -Parent $Log))
    Remove-Item -LiteralPath $Log -Force -ErrorAction SilentlyContinue
    Get-ChildItem -LiteralPath (Split-Path -Parent $Log) -File -Filter '*.raw' | Remove-Item -Force -ErrorAction SilentlyContinue
    $line = @('run', "`"$Project`"", '--editor-path', "`"$Editor`"", '--log-file', "`"$raw`"", '--no-tail', '--non-interactive', '--') + $Flags
    $run = Start-Process -FilePath $cli -ArgumentList $line -PassThru -WindowStyle Hidden
    $null = $run.Handle # giữ handle để PowerShell 5.1 đọc được ExitCode
    try { $run.WaitForExit() }
    finally {
        $text = if (Test-Path -LiteralPath $raw) { [IO.File]::ReadAllText($raw) } else { '' }
        [IO.File]::WriteAllText($raw, ($text -replace '(-(?:accessToken|hubSessionId)\s+)\S+', '$1***'))
        Move-Item -LiteralPath $raw -Destination $Log -Force
    }
    $run.ExitCode
}

# Biên dịch và chạy một phép thử C# thuần bằng .NET đi kèm Unity, không mở Editor.
# Thư mục nháp của lượt chạy là tham số cuối của phép thử. In dòng cuối nó viết.
function Invoke-DuelTest([string]$Editor, [string]$Scratch, [string[]]$Files, [string[]]$Arguments) {
    $ErrorActionPreference = 'Continue' # Với Stop, PowerShell 5.1 dừng ở dòng stderr đầu tiên và giấu lỗi thật.
    if (!$Editor) { $Editor = 'D:\Unity\6000.3.30f1\Editor\Unity.exe' }
    $data = Join-Path (Split-Path -Parent $Editor) 'Data'
    $dotnet = Join-Path $data 'NetCoreRuntime/dotnet.exe'
    $shared = Join-Path $data 'NetCoreRuntime/shared/Microsoft.NETCore.App'
    if (!(Test-Path -LiteralPath $dotnet)) { throw "Unity's .NET not found at $dotnet. Set UNITY_EDITOR." }
    $runtime = Get-ChildItem -LiteralPath $shared -Directory | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
    $leaf = Join-Path ([IO.Path]::GetFullPath($Scratch)) ([Guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($leaf)
    $utf8 = [Text.UTF8Encoding]::new($false)
    $opts = @('-target:exe', '-nologo', '-nostdlib', '-warnaserror', ('-out:"' + $leaf + '/test.dll"'))
    $opts += @(Get-ChildItem -LiteralPath $runtime.FullName -File -Filter 'System.*.dll' | Where-Object { $_.Name -notmatch '\.Native\.' } | ForEach-Object { '-r:"' + $_.FullName + '"' })
    $opts += @($Files | ForEach-Object { '"' + $_ + '"' })
    [IO.File]::WriteAllLines("$leaf/test.rsp", [string[]]$opts, $utf8)
    $cfg = @{ runtimeOptions = @{ framework = @{ name = 'Microsoft.NETCore.App'; version = $runtime.Name } } }
    [IO.File]::WriteAllText("$leaf/test.runtimeconfig.json", ($cfg | ConvertTo-Json -Depth 5), $utf8)
    & $dotnet (Join-Path $data 'DotNetSdkRoslyn/csc.dll') '-noconfig' "@$leaf/test.rsp" *> "$leaf/compile.log"
    if ($LASTEXITCODE) { Get-Content "$leaf/compile.log" -Tail 12; throw "Compilation failed in $leaf" }
    & $dotnet "$leaf/test.dll" @Arguments $leaf *> "$leaf/check.log"
    if ($LASTEXITCODE) { Get-Content "$leaf/check.log" -Tail 12; throw "Test failed in $leaf" }
    Get-Content "$leaf/check.log" -Tail 1
}
