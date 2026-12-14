# Q2b - Shows the alert notifications Alertmanager delivered to the ops-team webhook receiver.
# Usage: .\Q2b-monitoring\show-notifications.ps1
$raw = (kubectl logs deploy/alert-webhook-receiver -n monitoring --tail=2000) -join "`n"
# the echo server prints one pretty-printed JSON object per request
$objects = [regex]::Matches($raw, '(?ms)^\{\s*$.*?^\}\s*$') | ForEach-Object { $_.Value | ConvertFrom-Json }
$objects | Where-Object { $_.path -eq '/alerts' } | ForEach-Object {
    $n = $_.body | ConvertFrom-Json
    foreach ($a in $n.alerts) {
        [PSCustomObject]@{
            Started   = ([datetime]$a.startsAt).ToLocalTime().ToString('HH:mm:ss')
            Status    = $a.status.ToUpper()
            Alert     = $a.labels.alertname
            Severity  = $a.labels.severity
            Pod       = $a.labels.pod
            Summary   = $a.annotations.summary
        }
    }
} | Format-Table -AutoSize | Out-String -Width 220
