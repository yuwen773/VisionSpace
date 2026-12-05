# One discovery list for the existing browser / collaboration command entries.
[CmdletBinding()]
param([switch]$SkipInstall)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$repo = Split-Path $PSScriptRoot -Parent
$run = Join-Path $repo ('.srf-runs/browser/' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $run | Out-Null
$results = [ordered]@{}
$pwsh = (Get-Process -Id $PID).Path
$savedRunId = $env:VS_SRF_RUN_ID
$runId = if ($savedRunId) { $savedRunId } else { [Guid]::NewGuid().ToString('N') }
$env:VS_SRF_RUN_ID = $runId
$entries = [ordered]@{
    'https-browser' = @('scripts/browser-acceptance.ps1', 'browser-acceptance')
    'collab-protocol' = @('scripts/collab-verification/collab-dual-instance.ps1', 'collab-protocol')
    'collab-browser' = @('scripts/collab-verification/collab-browser.ps1', 'collab-browser')
}
Push-Location $repo
try {
    if (-not $SkipInstall) {
        npm ci --prefix frontend --no-audit --no-fund *> (Join-Path $run 'npm-ci.log')
        if ($LASTEXITCODE -ne 0) {
            $results['frontend-install'] = 'FAIL'
            exit 1
        }
    }

    Write-Host 'Building the shared browser candidate'
    $backendJar = Join-Path $repo 'target/vision-space-0.0.1-SNAPSHOT.jar'
    $packageLog = Join-Path $run 'mvn-package.log'
    mvn -B --no-transfer-progress -DskipTests clean package *> $packageLog
    $backendReady = $LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $backendJar -PathType Leaf) -and
        (Select-String -LiteralPath $packageLog -SimpleMatch 'BUILD SUCCESS' -Quiet)
    $results['backend-build'] = if ($backendReady) { 'PASS' } else { 'FAIL' }

    npm run build-only --prefix frontend *> (Join-Path $run 'frontend-build.log')
    $frontendReady = $LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath (Join-Path $repo 'frontend/dist/index.html') -PathType Leaf)
    $results['frontend-build'] = if ($frontendReady) { 'PASS' } else { 'FAIL' }

    foreach ($name in $entries.Keys) {
        $entry = $entries[$name]
        $usesFrontend = $name -ne 'collab-protocol'
        if (-not $backendReady -or ($usesFrontend -and -not $frontendReady)) {
            $results[$name] = 'BLOCKED_ENV'
            continue
        }
        Write-Host "Running $name"
        $summaryPath = Join-Path $repo "target/$($entry[1])/summary.json"
        if (Test-Path -LiteralPath $summaryPath) { Remove-Item -LiteralPath $summaryPath }
        $arguments = @('-BackendJar', $backendJar)
        if ($usesFrontend) { $arguments += @('-SkipInstall', '-SkipFrontendBuild') }
        & $pwsh -NoLogo -NoProfile -File (Join-Path $repo $entry[0]) @arguments *> (Join-Path $run "$name.log")
        $results[$name] = if ($LASTEXITCODE -eq 0) { 'PASS' } elseif ($LASTEXITCODE -eq 2) { 'BLOCKED_ENV' } else { 'FAIL' }
        python -I scripts/publish-evidence.py (Join-Path $repo "target/$($entry[1])") (Join-Path $run $name)
        if ($LASTEXITCODE -ne 0) { $results[$name] = 'BLOCKED_ENV' }
    }
    Write-Host 'Running diagram-browser'
    node frontend/harness/run-ci.mjs *> (Join-Path $run 'diagram-browser.log')
    $results['diagram-browser'] = if ($LASTEXITCODE -eq 0) { 'PASS' } else { 'FAIL' }
    python -I scripts/publish-evidence.py target/diagram-browser (Join-Path $run 'diagram-browser')
    if ($LASTEXITCODE -ne 0) { $results['diagram-browser'] = 'BLOCKED_ENV' }
} finally {
    $reportDir = Join-Path $repo 'target/srf-browser'
    New-Item -ItemType Directory -Force $reportDir | Out-Null
    foreach ($name in $results.Keys) {
        if (Test-Path (Join-Path $run $name)) { Copy-Item (Join-Path $run $name) $reportDir -Recurse -Force }
    }
    @{ head = (git rev-parse HEAD); runId = $runId; results = $results; productionAcceptance = 'NOT_RUN' } |
        ConvertTo-Json | Set-Content (Join-Path $reportDir 'summary.json')
    $results | ConvertTo-Json | Write-Host
    $env:VS_SRF_RUN_ID = $savedRunId
    Pop-Location
}
if ($results.Values -contains 'FAIL') { exit 1 }
if ($results.Values -contains 'BLOCKED_ENV' -or $results.Count -ne $entries.Count + 3) { exit 2 }
exit 0
