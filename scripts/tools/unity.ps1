# Điều khoản Unity chỉ cho agent dùng Editor qua Unity CLI, nên mọi script đi qua hàm này.
# CLI tự thêm -batchmode, -quit và -projectPath. Đặt UNITY_CLI nếu CLI nằm chỗ khác.
function Invoke-DuelUnity([string]$Editor, [string]$Project, [string]$Log, [string[]]$Flags) {
    $cli = if ($env:UNITY_CLI) { $env:UNITY_CLI } else { Join-Path $env:LOCALAPPDATA 'Unity\bin\unity.exe' }
    if (!(Test-Path -LiteralPath $cli)) { throw "Unity CLI not found at $cli. See docs\rust\CONG-CU.md" }
    $line = @('run', "`"$Project`"", '--editor-path', "`"$Editor`"", '--log-file', "`"$Log`"", '--no-tail', '--non-interactive', '--') + $Flags
    $run = Start-Process -FilePath $cli -ArgumentList $line -PassThru -WindowStyle Hidden
    $null = $run.Handle # giữ handle để PowerShell 5.1 đọc được ExitCode
    $run.WaitForExit()
    # Editor chép cả dòng lệnh, gồm mã đăng nhập mà CLI đưa cho nó, vào nhật ký.
    if (Test-Path -LiteralPath $Log) {
        $text = [IO.File]::ReadAllText($Log)
        [IO.File]::WriteAllText($Log, ($text -replace '(-accessToken\s+)\S+', '$1***'))
    }
    $run.ExitCode
}
