$ErrorActionPreference = 'SilentlyContinue'
Set-Location 'C:\Users\HP\Documents\stellarbest'
if (Test-Path '_vercel_test') { cmd /c rmdir /s /q _vercel_test }
Remove-Item -Force -ErrorAction SilentlyContinue vtest.log, _vtest.ps1, push.out, push.err
Write-Output 'CLEANED' | Out-File -Append 'cleanup.log'
