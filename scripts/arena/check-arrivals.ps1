#Requires -Version 5.1
[CmdletBinding()]
param([string] $AudioRoot, [string] $Editor=$env:UNITY_EDITOR)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '..\tools\unity.ps1')
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$src=Join-Path $root 'unity/MemeDuel/Assets/Scripts'
$files=@(
    (Join-Path $src 'Studio/SummonTiming.cs')
    (Join-Path $src 'Studio/StrikeTiming.cs')
    (Join-Path $src 'Sound/LandingSound.cs')
    (Join-Path $src 'Sound/StrikeSound.cs')
    (Join-Path $PSScriptRoot 'ArrivalTest.cs')
)
$sounds=@(if($AudioRoot){(Resolve-Path -LiteralPath $AudioRoot).ProviderPath})
Invoke-DuelTest $Editor (Join-Path $root 'arena/out/arrivals') $files $sounds
