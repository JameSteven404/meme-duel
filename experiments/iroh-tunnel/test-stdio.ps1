#Requires -Version 5.1
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Exe)
# Internet required. Use a clean test VM. This never prints a ticket or a port.
$ErrorActionPreference = 'Stop'
$program = (Resolve-Path -LiteralPath $Exe).Path
$workers = [System.Collections.Generic.List[System.Diagnostics.Process]]::new()
function Start-DuelTunnel([string]$Request) {
    $child = [System.Diagnostics.Process]::new()
    $child.StartInfo.FileName = $program
    $child.StartInfo.Arguments = '--stdio'
    $child.StartInfo.UseShellExecute = $false
    $child.StartInfo.CreateNoWindow = $true
    $child.StartInfo.RedirectStandardInput = $true
    $child.StartInfo.RedirectStandardOutput = $true
    $child.StartInfo.RedirectStandardError = $true
    if (!$child.Start()) { throw 'Adapter could not start' }
    $workers.Add($child)
    $line = [System.Text.Encoding]::ASCII.GetBytes($Request + [char]10)
    $child.StandardInput.BaseStream.Write($line, 0, $line.Length)
    $child.StandardInput.BaseStream.Flush()
    $read = $child.StandardOutput.ReadLineAsync()
    if (!$read.Wait(25000)) { throw 'Timeout waiting for ready' }
    if ($null -eq $read.Result) {
        if ($child.WaitForExit(2000)) {
            throw ('No response, process exit ' + $child.ExitCode + ', stderr bytes ' + $child.StandardError.ReadToEnd().Length)
        }
        throw 'Child stdout closed without a response'
    }
    return $read.Result
}
function Test-DuelPipe([int]$Port,[int]$Sequence) {
    $client = [System.Net.Sockets.TcpClient]::new()
    $peer = $null
    try {
        $accept = $room.AcceptTcpClientAsync()
        $client.Connect([System.Net.IPAddress]::Loopback, $Port)
        $client.ReceiveTimeout = 5000
        $client.GetStream().WriteByte($Sequence)
        if (!$accept.Wait(7000)) { throw 'Local room did not get a stream' }
        $peer = $accept.Result
        $peer.ReceiveTimeout = 5000
        if ($peer.GetStream().ReadByte() -ne $Sequence) { throw 'Invalid guest payload' }
        $peer.GetStream().WriteByte($Sequence + 1)
        if ($client.GetStream().ReadByte() -ne ($Sequence + 1)) { throw 'Invalid host payload' }
    } finally {
        if ($peer) { $peer.Dispose() }
        $client.Dispose()
    }
}

$room = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
try {
    $room.Start()
    $invalid = Start-DuelTunnel 'host 0'
    if ($invalid -cne 'error') {
        throw ('Invalid command, expected error response. Output items ' + @($invalid).Count + ', length ' + ([string]$invalid).Length)
    }
    if (!$workers[0].WaitForExit(3000) -or $workers[0].ExitCode -eq 0) { throw 'Invalid input must exit with error' }
    Write-Output 'PASS invalid command'
    $reply = Start-DuelTunnel ('host ' + $room.LocalEndpoint.Port)
    if ($reply -cnotmatch '^ready ([a-f0-9]{128})$') { throw 'Host startup failed' }
    $ticket = $Matches[1]
    Write-Output 'PASS host'
    $reply = Start-DuelTunnel ('join ' + $ticket)
    if ($reply -cnotmatch '^ready ([1-9][0-9]{0,4})$') { throw 'Join startup failed' }
    $port = [int]$Matches[1]
    Test-DuelPipe $port 1
    Test-DuelPipe $port 3
    Write-Output 'PASS join + two bidirectional streams'
    for ($i = $workers.Count - 1; $i -ge 1; $i--) {
        $workers[$i].StandardInput.Close()
        if (!$workers[$i].WaitForExit(4000) -or $workers[$i].ExitCode -ne 0) { throw 'Adapter failed to exit cleanly on EOF' }
    }
    foreach ($worker in $workers) {
        if ($worker.StandardOutput.ReadToEnd() -or $worker.StandardError.ReadToEnd()) { throw 'Unexpected output' }
    }
    Write-Output 'PASS EOF + output discipline'
} finally {
    $room.Stop()
    foreach ($worker in $workers) {
        if (!$worker.HasExited) { $worker.Kill() }
        $worker.Dispose()
    }
}
