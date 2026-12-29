# Passa o pacote pelo Windows App Certification Kit, que faz as mesmas verificações automáticas da loja.
param([string]$Pacote = 'saida/Lauda.msix')
$kit = 'C:\Program Files (x86)\Windows Kits\10\App Certification Kit\appcert.exe'; $rel = Join-Path $env:RUNNER_TEMP 'certificacao.xml'
& $kit reset | Out-Null
& $kit test -appxpackagepath (Resolve-Path $Pacote).Path -reportoutputpath $rel | Select-Object -Last 5
[xml]$x = Get-Content $rel -Encoding UTF8; $ruim = 0
foreach ($t in $x.SelectNodes('//TEST')) {
  $r = $t.RESULT.InnerText.Trim(); $opcional = $t.OPTIONAL -eq 'TRUE'
  if ($r -eq 'PASS') { "ok     $($t.NAME)"; continue }
  if (-not $opcional -and $r -eq 'FAIL') { $ruim++ }
  "$r  $($t.NAME)$(if ($opcional) { ' (opcional)' })"; $t.MESSAGES.MESSAGE | ForEach-Object { "         $($_.TEXT)" }
}
"resultado geral: $($x.REPORT.OVERALL_RESULT)"
exit $ruim
