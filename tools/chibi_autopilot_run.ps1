$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$repo = "C:\Users\H\.dsh\overload-v2-20261130"
$py = "C:\Users\H\AppData\Local\Programs\Python\Python311\python.exe"
$log = "C:\Users\H\.dsh\overload-autopilot\task.log"
Set-Location $repo
"===== $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') task start =====" | Out-File -Append -Encoding utf8 $log
& $py -X utf8 "$repo\tools\chibi_autopilot.py" --once 2>&1 | Out-File -Append -Encoding utf8 $log
"===== $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') task end rc=$LASTEXITCODE =====" | Out-File -Append -Encoding utf8 $log
