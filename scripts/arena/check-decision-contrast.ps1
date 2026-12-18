#Requires -Version 5.1
# Sample the actual Windows player, including IMGUI's text color conversion.
# Regions contain text on a flat fill, excluding outlines, icons and art. This
# catches regressions in key labels, not every pixel or accessibility criterion.
[CmdletBinding()]
param([Parameter(Mandatory)][string]$Folder)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing

# The Vietnamese tactics scenario uses a 1600 x 900 logical canvas.
$regions=@(
    @('tribute-ready','Count',1190,77,1401,126),
    @('tribute-ready','Monster name',824,505,1135,553),
    @('tribute-ready','Slot',862,554,1094,580),
    @('tribute-ready','Selected',845,622,1008,653),
    @('tribute-ready','Read',1050,622,1126,653),
    @('tribute-ready','Commit',1145,758,1401,804),
    @('tribute-ready','Cancel',121,761,267,801),
    @('tribute-partial','Next step',473,751,1030,810),
    @('tribute-partial','Partial count',1184,77,1403,126),
    @('ritual-source','Spell count',959,77,1403,126),
    @('ritual-source','Select spell',473,751,1020,810),
    @('reply-price','Response window',628,85,972,117),
    @('reply-price','Active player',1308,344,1539,369),
    @('reply-price','Activate',1329,477,1548,513),
    @('reply-price','LP cost',1330,514,1550,540),
    @('reply-price','Resolution order',1305,654,1487,692),
    @('reply-price','Pass',1308,709,1545,733),
    @('reply-price','Pass consequence',1308,734,1544,757),
    @('reply-price','Opponent nameplate',1320,30,1390,58),
    @('reply-price','Chain counter',313,79,472,97),
    @('reply-price','Read all',62,445,250,477),
    @('chain9','First link owner',282,217,438,243),
    @('chain9','First link number',161,249,205,275),
    @('chain9','First to resolve',632,226,789,259),
    @('chain9','Responds to',632,262,789,294),
    @('chain9','Second link owner',278,328,470,350),
    @('chain9','Return',1161,774,1430,814),
    @('chain-hover','First link owner on hover',282,217,438,243),
    @('quiet','Motion control',760,380,966,430),
    @('quiet','Motion state',983,390,1031,414)
)

$linear=foreach($i in 0..255){
    $v=$i/255.0
    if($v -le 0.04045){$v/12.92}else{[Math]::Pow(($v+0.055)/1.055,2.4)}
}
function Get-DuelLuminance([int]$Argb){
    $color=[Drawing.Color]::FromArgb($Argb)
    0.2126*$linear[$color.R]+0.7152*$linear[$color.G]+0.0722*$linear[$color.B]
}

$image=$null
$last=''
$failed=@()
try {
    foreach($row in $regions) {
        $name,$label,$x1,$y1,$x2,$y2=$row
        if ($last -ne $name){
            if($image){$image.Dispose()}
            $file=Get-Item -LiteralPath (Join-Path $Folder "$name.png")
            $image=[Drawing.Bitmap]::new($file.FullName)
            $last=$name
            $w=$image.Width
            $h=$image.Height
            if($w -lt 1280 -or [Math]::Abs($w-$h*16/9) -gt 1){throw "Expected 16:9 tactics images at 1280 x 720 or above, got $w x $h"}
        }
        $left=[int]($x1*$w/1600)
        $right=[int]($x2*$w/1600)
        $top=[int]($y1*$h/900)
        $bottom=[int]($y2*$h/900)
        $colors=@{}
        for($y=$top;$y -lt $bottom;$y++){
            for($x=$left;$x -lt $right;$x++){
                $colors[$image.GetPixel($x,$y).ToArgb()]++
            }
        }
        # The modal color is the background. Use the 99th percentile of pixel
        # contrast so a single bright pixel cannot stand in for a readable stroke.
        $base=($colors.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 1).Key
        $bg=(Get-DuelLuminance $base)+0.05
        $ratios=foreach($c in $colors.Keys){
            $fg=(Get-DuelLuminance $c)+0.05
            [pscustomobject]@{Color=$c; Count=$colors[$c]; Ratio=[Math]::Max($bg/$fg,$fg/$bg)}
        }
        $remaining=[Math]::Ceiling(($right-$left)*($bottom-$top)*0.01)
        foreach($sample in ($ratios | Sort-Object Ratio -Descending)){
            $remaining-=$sample.Count
            if($remaining -le 0){break}
        }
        if($sample.Ratio -lt 4.5){$failed+="$name / $label"}
        [pscustomobject]@{
            Screen="$w x $h"; Image=$name; Label=$label
            Background=('#{0:x6}' -f ($base -band 0xffffff))
            Stroke=('#{0:x6}' -f ($sample.Color -band 0xffffff))
            Ratio=[Math]::Round($sample.Ratio,2)
        }
    }
} finally {if($image){$image.Dispose()}}
if($failed.Count){throw "Sampled contrast below 4.5 in $($failed -join ', ')"}
