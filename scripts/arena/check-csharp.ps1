#Requires -Version 5.1
# Dịch mã C# bằng trình dịch của Unity, không mở Unity: mã của game như trong bản dựng, rồi mã đó trong Editor
# (phần UNITY_EDITOR) và Assets/Editor, nơi có lệnh dựng game. Chỉ bắt lỗi dịch.
[CmdletBinding()]
param([string] $Editor=$env:UNITY_EDITOR)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
if(!$Editor){$Editor='D:\Unity\6000.3.30f1\Editor\Unity.exe'}
$data=Join-Path (Split-Path -Parent $Editor) 'Data'
$assets=Join-Path $root 'unity/MemeDuel/Assets'
$net='NetStandard/ref/2.1.0','NetStandard/compat/2.1.0/shims/netstandard','NetStandard/compat/2.1.0/shims/netfx','NetStandard/Extensions/2.0.0'
$code=@(Get-ChildItem -LiteralPath (Join-Path $assets 'Scripts') -Recurse -File -Filter '*.cs')
$tools=@(Get-ChildItem -LiteralPath (Join-Path $assets 'Editor') -Recurse -File -Filter '*.cs')
if($code.Count -lt 100 -or !$tools){throw "Chỉ thấy $($code.Count) tệp C# của game, $($tools.Count) tệp của Editor."}
function Invoke-Compiler([string]$Name,[string]$Folder,[string]$Unity,[string]$Define,[IO.FileInfo[]]$Files,[string]$Uses) {
    $out=Join-Path $root "arena/out/csharp/$Folder"
    $null=New-Item -ItemType Directory -Force -Path $out
    $refs=@($net+$Unity|ForEach-Object {Get-ChildItem -LiteralPath (Join-Path $data $_) -File -Filter '*.dll'}|ForEach-Object {$_.FullName})
    if($Uses){$refs+=Join-Path $out $Uses}
    $opts=@('-target:library','-nologo','-nostdlib','-langversion:9.0','-utf8output','-nowarn:0169,0649,0282,1701,1702',
        "-define:UNITY_6000_3_OR_NEWER;UNITY_STANDALONE;UNITY_STANDALONE_WIN;NET_STANDARD_2_1;ENABLE_MONO$Define",('-out:"'+$out+"/$Name.dll"+'"'))
    $opts+=@($refs|ForEach-Object {'-r:"'+$_+'"'})
    $opts+=@($Files|ForEach-Object {'"'+$_.FullName+'"'})
    [IO.File]::WriteAllLines("$out/$Name.rsp",[string[]]$opts,[Text.UTF8Encoding]::new($false))
    $log=@(& (Join-Path $data 'NetCoreRuntime/dotnet.exe') (Join-Path $data 'DotNetSdkRoslyn/csc.dll') '-noconfig' "@$out/$Name.rsp")
    if($LASTEXITCODE){
        $log|Where-Object {$_ -match 'error CS'}|Select-Object -First 12
        throw "Mã C# không dịch được ($Folder)."
    }
}
$inside=';UNITY_EDITOR;UNITY_EDITOR_WIN'
Invoke-Compiler 'Assembly-CSharp' 'game' 'PlaybackEngines/WindowsStandaloneSupport/Variations/mono/Managed' '' $code
Invoke-Compiler 'Assembly-CSharp' 'editor' 'Managed/UnityEngine' $inside $code
Invoke-Compiler 'Assembly-CSharp-Editor' 'editor' 'Managed/UnityEngine' $inside $tools 'Assembly-CSharp.dll'
"PASS C#: $($code.Count) tệp của game và $($tools.Count) tệp của Editor dịch được"
