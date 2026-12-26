#Requires -Version 7.2
[CmdletBinding()]
param([string] $AudioRoot)
$ErrorActionPreference='Stop'
$src=Join-Path $PSScriptRoot '../../unity/MemeDuel/Assets/Scripts'
# A loaded test assembly cannot be unloaded. Recheck in a clean child on
# repeat invocations from a single interactive shell.
if('ArrivalTest' -as [type]){
    & (Join-Path $PSHOME 'pwsh.exe') -NoProfile -NonInteractive -File $PSCommandPath -AudioRoot "$AudioRoot"
    if($LASTEXITCODE){throw 'Arrival test failed'}
    return
}
$files=@(
    (Join-Path $src 'Studio/SummonTiming.cs')
    (Join-Path $src 'Studio/StrikeTiming.cs')
    (Join-Path $src 'Sound/LandingSound.cs')
    (Join-Path $src 'Sound/StrikeSound.cs')
    (Join-Path $PSScriptRoot 'ArrivalTest.cs')
)
Add-Type -Path $files
$count=[ArrivalTest]::Check('')
if($AudioRoot){
    if([ArrivalTest]::Check($AudioRoot) -ne $count){throw 'Wrong voice count'}
}
"PASS arrivals · $count gestures · phase, strikes and quiet verdict · 6 frame rates · 4 playback speeds · 9 battle voices · audio onsets and peaks"
