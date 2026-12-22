' Hidden PowerShell runner for OverloadChibiAutopilot (pure ASCII, no BOM).
Dim sh, rc
Set sh = CreateObject("WScript.Shell")
rc = sh.Run("powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File ""C:\Users\H\.dsh\overload-v2-20261130\tools\chibi_autopilot_run.ps1""", 0, True)
WScript.Quit rc
