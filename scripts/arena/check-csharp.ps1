#Requires -Version 5.1
# Dịch toàn bộ mã C# của game bằng trình dịch của Unity, không mở Unity. Chỉ bắt lỗi dịch.
[CmdletBinding()]
param([string] $Editor=$env:UNITY_EDITOR)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
if(!$Editor){$Editor='D:\Unity\6000.3.30f1\Editor\Unity.exe'}
$data=Join-Path (Split-Path -Parent $Editor) 'Data'
$out=Join-Path $root 'arena/out/csharp'
$null=New-Item -ItemType Directory -Force -Path $out
$folders='NetStandard/ref/2.1.0','NetStandard/compat/2.1.0/shims/netstandard','NetStandard/compat/2.1.0/shims/netfx',
    'NetStandard/Extensions/2.0.0','PlaybackEngines/WindowsStandaloneSupport/Variations/mono/Managed'
$refs=@($folders|ForEach-Object {Get-ChildItem -LiteralPath (Join-Path $data $_) -File -Filter '*.dll'})
$code=@(Get-ChildItem -LiteralPath (Join-Path $root 'unity/MemeDuel/Assets/Scripts') -Recurse -File -Filter '*.cs')
if($code.Count -lt 100){throw "Chỉ thấy $($code.Count) tệp C#."}
$opts=@('-target:library','-nologo','-nostdlib','-langversion:9.0','-utf8output','-nowarn:0169,0649,0282,1701,1702',
    '-define:UNITY_6000_3_OR_NEWER;UNITY_STANDALONE;UNITY_STANDALONE_WIN;NET_STANDARD_2_1;ENABLE_MONO',('-out:"'+$out+'/MemeDuel.dll"'))
$opts+=@($refs|ForEach-Object {'-r:"'+$_.FullName+'"'})
$opts+=@($code|ForEach-Object {'"'+$_.FullName+'"'})
[IO.File]::WriteAllLines("$out/game.rsp",[string[]]$opts,[Text.UTF8Encoding]::new($false))
$log=@(& (Join-Path $data 'NetCoreRuntime/dotnet.exe') (Join-Path $data 'DotNetSdkRoslyn/csc.dll') '-noconfig' "@$out/game.rsp")
if($LASTEXITCODE){
    $log|Where-Object {$_ -match 'error CS'}|Select-Object -First 12
    throw 'Mã C# không dịch được.'
}
"PASS C#: $($code.Count) tệp dịch được"
