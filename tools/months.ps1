# Months are signed so that a leap month can be selected explicitly.
$calendar=[Globalization.ChineseLunisolarCalendar]::new()
$epoch=[datetime]'1970-01-01'
$rows=[Collections.Generic.List[object]]::new()
$rows.Add(@(-25212,1900,11))
$rows.Add(@(-25183,1900,12))
foreach($year in 1901..2100){
    $leap=$calendar.GetLeapMonth($year)
    foreach($index in 1..($calendar.GetMonthsInYear($year))){
        $first=$calendar.ToDateTime($year,$index,1,0,0,0,0)
        $month=if($index -eq $leap){1-$index}elseif($leap -and $index -gt $leap){$index-1}else{$index}
        $rows.Add(@(($first-$epoch).Days,$year,$month))
    }
}
$rows.Add(@(47875,2101,1))
$path=Join-Path $PSScriptRoot '../app/src/main/assets/months.js'
[IO.File]::WriteAllText($path,'const months='+(ConvertTo-Json -InputObject $rows -Depth 3 -Compress))
