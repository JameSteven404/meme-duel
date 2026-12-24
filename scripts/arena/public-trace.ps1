# Each seat of a room only hears what changed for it, so the two lists differ in length. A line is a public
# fingerprint and whether that seat was asked there with nothing halfway, or the round ended there by itself. Every such position of one player
# must appear in the other's list, in the same order. check_peer.py applies the same rule.
function Compare-DuelTrace([string[]]$Asked,[string[]]$Seen) {
    $at=0;$count=0
    foreach ($row in $Asked) {
        if ($row -cnotmatch '^[0-9A-F]{64} [01]$') {throw 'Invalid public trace.'}
        if ($row[65] -ne '1') {continue}
        while ($at -lt $Seen.Count -and $Seen[$at].Substring(0,64) -cne $row.Substring(0,64)) {$at++}
        if ($at -ge $Seen.Count) {throw "Public round histories diverged after $count shared positions."}
        $count++
    }
    return $count
}
