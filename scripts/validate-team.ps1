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

if ($null -ne $team.templates) {
    foreach ($tplProp in $team.templates.PSObject.Properties) {
        $tplFull = Join-Path $Root $tplProp.Value
        if (-not (Test-Path -LiteralPath $tplFull)) {
            $errors.Add("templates.$($tplProp.Name) missing file: $($tplProp.Value)")
        }
    }
}

$requiredSections = @(
    '## Mission',
    '## Core Responsibilities',
    '## Working Method',
    '## Required Deliverable',
    '## Boundaries & Guardrails'
)

$seenIds = New-Object 'System.Collections.Generic.HashSet[string]'
$agentAllowed = @{}
foreach ($agent in $team.agents) {
    if (-not $seenIds.Add($agent.id)) {
        $errors.Add("Duplicate agent id: $($agent.id)")
    }

    $promptFull = Join-Path $Root $agent.promptFile
    if (-not (Test-Path -LiteralPath $promptFull)) {
        $errors.Add("[$($agent.id)] Missing prompt file: $($agent.promptFile)")
    } else {
        $promptText = Get-Content -LiteralPath $promptFull -Raw
        foreach ($section in $requiredSections) {
            if ($promptText -notmatch [regex]::Escape($section)) {
                $errors.Add("[$($agent.id)] Prompt missing required section '$section'")
            }
        }
        if ($promptText -match 'C:\\Users\\|/Users/') {
            $errors.Add("[$($agent.id)] Prompt contains hardcoded local user path")
        }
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
    $agentAllowed[$agent.id] = $allowedProps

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

    if ($null -ne $agent.fallbackTargets) {
        $fbIndex = 0
        foreach ($fb in $agent.fallbackTargets) {
            $fbIndex += 1
            if (-not ($team.providers.PSObject.Properties.Name -contains $fb.providerInstanceId)) {
                $errors.Add("[$($agent.id)] fallbackTargets[$fbIndex] unknown providerInstanceId: $($fb.providerInstanceId)")
            }
            if ([string]::IsNullOrWhiteSpace($fb.model)) {
                $errors.Add("[$($agent.id)] fallbackTargets[$fbIndex] missing model")
            }
            if ($null -eq $fb.options) {
                $errors.Add("[$($agent.id)] fallbackTargets[$fbIndex] missing options object")
            }
            if ($fb.providerInstanceId -eq $agent.target.providerInstanceId -and $fb.model -eq $agent.target.model) {
                $errors.Add("[$($agent.id)] fallbackTargets[$fbIndex] duplicates primary target $($fb.providerInstanceId)/$($fb.model)")
            }
        }
    }

    if ($null -eq $agent.autonomyLevel) {
        $errors.Add("[$($agent.id)] Missing autonomyLevel (expected integer 0..4)")
    } elseif ($agent.autonomyLevel -isnot [int] -and $agent.autonomyLevel -isnot [long]) {
        $errors.Add("[$($agent.id)] autonomyLevel must be an integer 0..4 (got $($agent.autonomyLevel))")
    } elseif ($agent.autonomyLevel -lt 0 -or $agent.autonomyLevel -gt 4) {
        $errors.Add("[$($agent.id)] autonomyLevel=$($agent.autonomyLevel) exceeds allowed cap (0..4; Level 5 unbounded autonomy is disallowed)")
    }
    if ([string]::IsNullOrWhiteSpace($agent.autonomyLabel)) {
        $errors.Add("[$($agent.id)] Missing autonomyLabel")
    }
    if ([string]::IsNullOrWhiteSpace($agent.cognitiveRole)) {
        $errors.Add("[$($agent.id)] Missing cognitiveRole")
    }
    if ($null -eq $agent.agiCapabilities -or @($agent.agiCapabilities).Count -eq 0) {
        $errors.Add("[$($agent.id)] Missing or empty agiCapabilities")
    }
}

$memoryDirRel = if ($team.paths.memoryDir) { $team.paths.memoryDir } else { 'memory' }
$memoryDirFull = Join-Path $Root $memoryDirRel
foreach ($memFile in @('README.md', 'episodic-log.md', 'procedural-lessons.md')) {
    $memFull = Join-Path $memoryDirFull $memFile
    if (-not (Test-Path -LiteralPath $memFull)) {
        $errors.Add("Missing required memory file: $memoryDirRel/$memFile")
    }
}

if ($null -eq $team.agiFramework) {
    $errors.Add("Missing top-level agiFramework object")
} else {
    if ($team.agiFramework.autonomyCeiling -gt 4) {
        $errors.Add("agiFramework.autonomyCeiling=$($team.agiFramework.autonomyCeiling) exceeds 4 (Level 5 disallowed)")
    }
    if ($team.agiFramework.researchBriefPath) {
        $briefFull = Join-Path $Root $team.agiFramework.researchBriefPath
        if (-not (Test-Path -LiteralPath $briefFull)) {
            $errors.Add("agiFramework.researchBriefPath missing file: $($team.agiFramework.researchBriefPath)")
        }
    }
    foreach ($src in @($team.agiFramework.researchSources)) {
        if ([string]::IsNullOrWhiteSpace($src.url) -or $src.url -notmatch '^https://') {
            $errors.Add("agiFramework.researchSources[$($src.id)] invalid or missing https URL")
        }
    }
}

if ($null -eq $team.ceoGate) {
    $errors.Add("Missing top-level ceoGate object")
} else {
    if ([string]::IsNullOrWhiteSpace($team.ceoGate.role)) {
        $errors.Add("ceoGate.role is missing or empty")
    }
    if ([string]::IsNullOrWhiteSpace($team.ceoGate.approvalTemplate)) {
        $errors.Add("ceoGate.approvalTemplate is missing or empty")
    } else {
        $ceoTplFull = Join-Path $Root $team.ceoGate.approvalTemplate
        if (-not (Test-Path -LiteralPath $ceoTplFull)) {
            $errors.Add("ceoGate.approvalTemplate missing file: $($team.ceoGate.approvalTemplate)")
        }
    }
    $decisions = @($team.ceoGate.decisions)
    foreach ($reqDec in @('pending', 'approved', 'changes-requested')) {
        if ($decisions -notcontains $reqDec) {
            $errors.Add("ceoGate.decisions missing required value: $reqDec")
        }
    }
}

if ($null -ne $team.reasoningProfiles) {
    foreach ($profProp in $team.reasoningProfiles.PSObject.Properties) {
        $profName = $profProp.Name
        $overrides = $profProp.Value.overrides
        if ($null -eq $overrides) {
            $errors.Add("[profile:$profName] Missing overrides object")
            continue
        }
        foreach ($ovProp in $overrides.PSObject.Properties) {
            $aid = $ovProp.Name
            if (-not $seenIds.Contains($aid)) {
                $errors.Add("[profile:$profName] References unknown agent id: $aid")
                continue
            }
            $allowedProps = $agentAllowed[$aid]
            foreach ($optProp in $ovProp.Value.PSObject.Properties) {
                if (-not $allowedProps.ContainsKey($optProp.Name)) {
                    $errors.Add("[profile:${profName}:$aid] Option '$($optProp.Name)' not in allowedOptions")
                    continue
                }
                if ($allowedProps[$optProp.Name] -notcontains $optProp.Value) {
                    $errors.Add("[profile:${profName}:$aid] Option '$($optProp.Name)=$($optProp.Value)' outside allowedOptions")
                }
            }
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

$seenPlaybooks = New-Object 'System.Collections.Generic.HashSet[string]'
foreach ($pb in $team.playbooks) {
    if (-not $seenPlaybooks.Add($pb.id)) {
        $errors.Add("Duplicate playbook id: $($pb.id)")
    }
    if ($pb.defaultProfile -and $team.reasoningProfiles) {
        if (-not ($team.reasoningProfiles.PSObject.Properties.Name -contains $pb.defaultProfile)) {
            $errors.Add("[playbook:$($pb.id)] Unknown defaultProfile: $($pb.defaultProfile)")
        }
    }
    if ($pb.recommendedTemplates -and $team.templates) {
        foreach ($tplKey in $pb.recommendedTemplates) {
            if (-not ($team.templates.PSObject.Properties.Name -contains $tplKey)) {
                $errors.Add("[playbook:$($pb.id)] Unknown recommendedTemplates key: $tplKey")
            }
        }
    }
    foreach ($stage in $pb.stages) {
        foreach ($agentId in $stage) {
            if (-not $seenIds.Contains($agentId)) {
                $errors.Add("[playbook:$($pb.id)] References unknown agent id: $agentId")
            }
        }
    }
}

$configFilesToScan = @($teamPath, (Join-Path $Root 'AGENTS.md'), (Join-Path $Root 'workflows.md'), (Join-Path $Root 'README.md'))
if ($null -ne $team.templates) {
    foreach ($tplProp in $team.templates.PSObject.Properties) {
        $configFilesToScan += (Join-Path $Root $tplProp.Value)
    }
}
foreach ($memFile in @('README.md', 'episodic-log.md', 'procedural-lessons.md')) {
    $configFilesToScan += (Join-Path $memoryDirFull $memFile)
}
if ($team.agiFramework -and $team.agiFramework.researchBriefPath) {
    $configFilesToScan += (Join-Path $Root $team.agiFramework.researchBriefPath)
}
foreach ($scanFile in $configFilesToScan) {
    if (Test-Path -LiteralPath $scanFile) {
        $txt = Get-Content -LiteralPath $scanFile -Raw
        if ($txt -match '[A-Za-z]:\\Users\\(?!\.\.\.)[A-Za-z0-9._-]+|/Users/(?!\.\.\.)[A-Za-z0-9._-]+') {
            $errors.Add("Hardcoded personal path detected in $scanFile")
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

$tplCount = if ($null -ne $team.templates) { @($team.templates.PSObject.Properties).Count } else { 0 }
$profCount = if ($null -ne $team.reasoningProfiles) { @($team.reasoningProfiles.PSObject.Properties).Count } else { 0 }
Write-Host "Team validation PASSED (schema v$($team.schemaVersion)): $($team.agents.Count) agents, $($team.playbooks.Count) playbooks, $tplCount templates, $profCount reasoning profiles valid." -ForegroundColor Green
$team.agents | ForEach-Object {
    $opts = ($_.target.options.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join ', '
    if (-not $opts) { $opts = 'none' }
    Write-Host ("  - {0,-21} {1,-12} {2} ({3})" -f $_.id, $_.target.providerInstanceId, $_.target.model, $opts)
}
