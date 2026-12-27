#Requires -Version 5.1
[CmdletBinding()]
param([string] $Editor=$env:UNITY_EDITOR, [string] $Scratch)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
if(!$Editor){$Editor='D:\Unity\6000.3.30f1\Editor\Unity.exe'}
$data=Join-Path (Split-Path -Parent $Editor) 'Data'
$dotnet=Join-Path $data 'NetCoreRuntime/dotnet.exe'
$compiler=Join-Path $data 'DotNetSdkRoslyn/csc.dll'
$shared=Join-Path $data 'NetCoreRuntime/shared/Microsoft.NETCore.App'
$runtime=Get-ChildItem -LiteralPath $shared -Directory | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if(!$Scratch){$Scratch=Join-Path $root 'arena/out/collection'}
$leaf=Join-Path ([IO.Path]::GetFullPath($Scratch)) ([Guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $leaf
$client=Join-Path $root 'unity/MemeDuel/Assets/Scripts/Client'
$files=@('AlbumRules','AlbumLedger','ThemeSets','Journal')|ForEach-Object {Join-Path $client "$_.cs"}
$files+=Join-Path $PSScriptRoot 'CollectionTest.cs'
$files+=Join-Path $client 'Clans.cs'
$files+=@('SummonLook','LeapPath')|ForEach-Object {Join-Path $client "../Studio/$_.cs"}
$files+=Join-Path $PSScriptRoot 'LookTest.cs'
$utf8=[Text.UTF8Encoding]::new($false)
$opts=@('-target:exe','-nologo','-nostdlib','-warnaserror',('-out:"'+$leaf+'/test.dll"'))
$opts+=@(Get-ChildItem -LiteralPath $runtime.FullName -File -Filter 'System.*.dll'|Where-Object {$_.Name -notmatch '\.Native\.'}|ForEach-Object {'-r:"'+$_.FullName+'"'})
$opts+=@($files|ForEach-Object {'"'+$_+'"'})
[IO.File]::WriteAllLines("$leaf/test.rsp",[string[]]$opts,$utf8)
$cfg=@{ runtimeOptions=@{framework=@{name='Microsoft.NETCore.App';version=$runtime.Name}}}
[IO.File]::WriteAllText("$leaf/test.runtimeconfig.json",($cfg|ConvertTo-Json -Depth 5),$utf8)
& $dotnet $compiler '-noconfig' "@$leaf/test.rsp" *> "$leaf/compile.log"
if($LASTEXITCODE){Get-Content "$leaf/compile.log" -Tail 12;throw "Compilation failed in $leaf"}
& $dotnet "$leaf/test.dll" $root $leaf *> "$leaf/check.log"
if($LASTEXITCODE){Get-Content "$leaf/check.log" -Tail 12;throw "Collection check failed in $leaf"}
Get-Content "$leaf/check.log" -Tail 1
