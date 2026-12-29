#Requires -Version 5.1
[CmdletBinding()]
param([string] $Editor=$env:UNITY_EDITOR, [string] $Scratch)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '..\tools\unity.ps1')
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
if(!$Scratch){$Scratch=Join-Path $root 'arena/out/collection'}
$client=Join-Path $root 'unity/MemeDuel/Assets/Scripts/Client'
$files=@('AlbumRules','AlbumLedger','ThemeSets','Journal','CardWords','SummonNames','ChainShield')|ForEach-Object {Join-Path $client "$_.cs"}
$files+=Join-Path $PSScriptRoot 'CollectionTest.cs'
$files+=Join-Path $client 'Clans.cs'
$files+=@('SummonLook','LeapPath')|ForEach-Object {Join-Path $client "../Studio/$_.cs"}
$files+=Join-Path $PSScriptRoot 'LookTest.cs'
$lang=Join-Path $Scratch 'lang'
node (Join-Path $PSScriptRoot 'languages.mjs') --unity $lang | Out-Null
if($LASTEXITCODE){throw 'languages.mjs failed'}
Invoke-DuelTest $Editor $Scratch $files @($root,$lang)
