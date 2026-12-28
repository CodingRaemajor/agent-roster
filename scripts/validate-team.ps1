[CmdletBinding()]
param(
    [string]$Root
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($Root)) {
    $scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
    $Root = Split-Path -Parent $scriptDir
}

$teamPath = Join-Path $Root 'team.json'
if (-not (Test-Path -LiteralPath $teamPath)) {
    throw "Missing team.json at $teamPath"
}

$team = Get-Content -LiteralPath $teamPath -Raw | ConvertFrom-Json
$errors = New-Object System.Collections.Generic.List[string]

foreach ($requiredPathKey in @('coordinatorInstructions', 'handoffTemplate', 'workflowsGuide')) {
    $rel = $team.paths.$requiredPathKey
    if ([string]::IsNullOrWhiteSpace($rel)) {
        $errors.Add("paths.$requiredPathKey is missing or empty")
        continue
    }
    $full = Join-Path $Root $rel
    if (-not (Test-Path -LiteralPath $full)) {
        $errors.Add("Missing file for paths.$requiredPathKey -> $rel")
    }
}

$seenIds = New-Object 'System.Collections.Generic.HashSet[string]'
foreach ($agent in $team.agents) {
    if (-not $seenIds.Add($agent.id)) {
        $errors.Add("Duplicate agent id: $($agent.id)")
    }

    $promptFull = Join-Path $Root $agent.promptFile
    if (-not (Test-Path -LiteralPath $promptFull)) {
        $errors.Add("[$($agent.id)] Missing prompt file: $($agent.promptFile)")
    }

    if ($agent.target.providerInstanceId -ne $agent.modelSelection.instanceId) {
        $errors.Add("[$($agent.id)] target.providerInstanceId does not match modelSelection.instanceId")
    }
    if ($agent.target.model -ne $agent.modelSelection.model) {
        $errors.Add("[$($agent.id)] target.model does not match modelSelection.model")
    }

    $providerKey = $agent.target.providerInstanceId
    if (-not ($team.providers.PSObject.Properties.Name -contains $providerKey)) {
        $errors.Add("[$($agent.id)] Unknown provider key: $providerKey")
    }

    $allowedProps = @{}
    if ($null -ne $agent.allowedOptions) {
        foreach ($prop in $agent.allowedOptions.PSObject.Properties) {
            $allowedProps[$prop.Name] = @($prop.Value)
        }
    }

    foreach ($optProp in $agent.target.options.PSObject.Properties) {
        if (-not $allowedProps.ContainsKey($optProp.Name)) {
            $errors.Add("[$($agent.id)] Option '$($optProp.Name)' is not declared in allowedOptions")
            continue
        }
        if ($allowedProps[$optProp.Name] -notcontains $optProp.Value) {
            $errors.Add("[$($agent.id)] Option '$($optProp.Name)=$($optProp.Value)' is outside allowedOptions: $($allowedProps[$optProp.Name] -join ', ')")
        }
        $selVal = $agent.modelSelection.options.($optProp.Name)
        if ($selVal -ne $optProp.Value) {
            $errors.Add("[$($agent.id)] modelSelection.options.$($optProp.Name) ($selVal) != target.options.$($optProp.Name) ($($optProp.Value))")
        }
    }

    foreach ($selProp in $agent.modelSelection.options.PSObject.Properties) {
        if (-not ($agent.target.options.PSObject.Properties.Name -contains $selProp.Name)) {
            $errors.Add("[$($agent.id)] Extra option '$($selProp.Name)' in modelSelection.options not in target.options")
        }
    }
}

foreach ($agent in $team.agents) {
    foreach ($nextId in $agent.handoffsTo) {
        if (-not $seenIds.Contains($nextId)) {
            $errors.Add("[$($agent.id)] handoffsTo references unknown agent id: $nextId")
        }
    }
}

foreach ($pb in $team.playbooks) {
    foreach ($stage in $pb.stages) {
        foreach ($agentId in $stage) {
            if (-not $seenIds.Contains($agentId)) {
                $errors.Add("[playbook:$($pb.id)] References unknown agent id: $agentId")
            }
        }
    }
}

if ($errors.Count -gt 0) {
    Write-Host "Team validation FAILED ($($errors.Count) issue(s)):" -ForegroundColor Red
    foreach ($err in $errors) {
        Write-Host "  - $err" -ForegroundColor Red
    }
    exit 1
}

Write-Host "Team validation PASSED: $($team.agents.Count) agents, $($team.playbooks.Count) playbooks, all files and option values valid." -ForegroundColor Green
$team.agents | ForEach-Object {
    $opts = ($_.target.options.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join ', '
    if (-not $opts) { $opts = 'none' }
    Write-Host ("  - {0,-21} {1,-12} {2} ({3})" -f $_.id, $_.target.providerInstanceId, $_.target.model, $opts)
}
