[CmdletBinding()]
param(
    [string]$Root,
    [string]$Playbook,
    [string]$Slug,
    [string]$Objective = 'Describe the exact outcome needed for this run.',
    [ValidateSet('fast', 'balanced', 'deep')]
    [string]$Profile,
    [string]$OutDir,
    [switch]$List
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

if ($List -or [string]::IsNullOrWhiteSpace($Playbook)) {
    Write-Host "Available playbooks (schema v$($team.schemaVersion), $($team.playbooks.Count) total):" -ForegroundColor Cyan
    foreach ($pb in $team.playbooks) {
        $stageDesc = ($pb.stages | ForEach-Object { '[' + ($_ -join ' + ') + ']' }) -join ' -> '
        $cat = if ($pb.category) { $pb.category } else { 'General' }
        $defProf = if ($pb.defaultProfile) { $pb.defaultProfile } else { 'deep' }
        Write-Host ("  - {0,-26} {1} [{2} | profile: {3}]" -f $pb.id, $pb.name, $cat, $defProf)
        Write-Host ("    Stages: {0}" -f $stageDesc)
    }
    if (-not $List -and [string]::IsNullOrWhiteSpace($Playbook)) {
        Write-Host "`nUsage: .\scripts\new-run.ps1 -Playbook <id> -Slug <short-slug> [-Objective `"<goal>`"] [-Profile fast|balanced|deep]" -ForegroundColor Yellow
    }
    exit 0
}

$selected = $team.playbooks | Where-Object { $_.id -eq $Playbook } | Select-Object -First 1
if (-not $selected) {
    $ids = ($team.playbooks | ForEach-Object { $_.id }) -join ', '
    throw "Unknown playbook '$Playbook'. Valid IDs: $ids"
}

if ([string]::IsNullOrWhiteSpace($Profile)) {
    $Profile = if ($selected.defaultProfile) { $selected.defaultProfile } else { 'deep' }
}

if ([string]::IsNullOrWhiteSpace($Slug)) {
    throw 'Missing required -Slug parameter (lowercase letters, digits, hyphens).'
}

$cleanSlug = ($Slug.ToLowerInvariant() -replace '[^a-z0-9-]+', '-').Trim('-')
if ([string]::IsNullOrWhiteSpace($cleanSlug)) {
    throw "Slug '$Slug' produced an empty folder name after sanitization."
}

$dateStr = Get-Date -Format 'yyyy-MM-dd'
$runId = "$dateStr-$cleanSlug"
$runsBase = if ([string]::IsNullOrWhiteSpace($OutDir)) { Join-Path $Root $team.paths.runsDir } else { $OutDir }
$runDir = Join-Path $runsBase $runId

if (Test-Path -LiteralPath $runDir) {
    throw "Run folder already exists: $runDir"
}

$null = New-Item -ItemType Directory -Path $runDir -Force

$agentMap = @{}
foreach ($a in $team.agents) {
    $agentMap[$a.id] = $a
}

$profileOverrides = $null
if ($team.reasoningProfiles -and ($team.reasoningProfiles.PSObject.Properties.Name -contains $Profile)) {
    $profileOverrides = $team.reasoningProfiles.$Profile.overrides
}

$templateHint = @{
    'full-stack-developer' = @('templates/engineering-spec.md', 'templates/pr-checklist.md', 'templates/handoff.md')
    'personal-agent'       = @('templates/handoff.md')
    'analyst'              = @('templates/qa-review.md', 'templates/handoff.md')
    'report-writer'        = @('templates/handoff.md')
    'marketing-agent'      = @('templates/campaign-brief.md', 'templates/handoff.md')
    'researcher'           = @('templates/research-brief.md', 'templates/qa-review.md', 'templates/handoff.md')
    'qa-reviewer'          = @('templates/qa-review.md', 'templates/pr-checklist.md', 'templates/handoff.md')
    'security-engineer'    = @('templates/qa-review.md', 'templates/pr-checklist.md', 'templates/handoff.md')
    'devops-engineer'      = @('templates/engineering-spec.md', 'templates/pr-checklist.md', 'templates/incident-postmortem.md', 'templates/handoff.md')
    'ui-ux-designer'       = @('templates/engineering-spec.md', 'templates/qa-review.md', 'templates/handoff.md')
}

$manifestStages = New-Object System.Collections.Generic.List[object]
$mdLines = New-Object System.Collections.Generic.List[string]
$mdLines.Add("# Run Brief: $runId")
$mdLines.Add('')
$mdLines.Add("- **Playbook:** ``$($selected.id)`` ($($selected.name))")
if ($selected.category) {
    $mdLines.Add("- **Category:** $($selected.category)")
}
$mdLines.Add("- **Reasoning Profile:** ``$Profile``")
$mdLines.Add("- **Objective:** $Objective")
$mdLines.Add("- **Created:** $dateStr")
$playbookTplPaths = New-Object System.Collections.Generic.List[string]
if ($selected.recommendedTemplates -and $team.templates) {
    foreach ($tplKey in $selected.recommendedTemplates) {
        if ($team.templates.PSObject.Properties.Name -contains $tplKey) {
            $playbookTplPaths.Add([string]$team.templates.$tplKey)
        }
    }
}
if ($playbookTplPaths.Count -gt 0) {
    $recMd = ($playbookTplPaths | ForEach-Object { '`' + $_ + '`' }) -join ', '
    $mdLines.Add("- **Recommended Templates:** $recMd")
}
$mdLines.Add('')
$mdLines.Add('## Stage Plan')
$mdLines.Add('')
$mdLines.Add('| Stage | Agent | Provider / Model | Options | Expected Output | Prompt & Templates |')
$mdLines.Add('|---:|---|---|---|---|---|')

$stageNum = 0
foreach ($stage in $selected.stages) {
    $stageNum += 1
    $stagePrefix = '{0:D2}' -f $stageNum
    $stageItems = New-Object System.Collections.Generic.List[object]

    foreach ($agentId in $stage) {
        $agent = $agentMap[$agentId]
        $opts = if ($profileOverrides -and ($profileOverrides.PSObject.Properties.Name -contains $agentId)) {
            $profileOverrides.$agentId
        } else {
            $agent.target.options
        }
        $optText = ($opts.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join ', '
        if (-not $optText) { $optText = 'none' }

        $outFile = "$stagePrefix-$agentId.md"
        $tplList = [string[]]$(if ($templateHint.ContainsKey($agentId)) { $templateHint[$agentId] } else { @('templates/handoff.md') })
        $tplMd = ($tplList | ForEach-Object { '`' + $_ + '`' }) -join ', '
        $mdLines.Add("| $stageNum | ``$agentId`` | ``$($agent.target.providerInstanceId)/$($agent.target.model)`` | ``$optText`` | ``$outFile`` | ``$($agent.promptFile)``, $tplMd |")

        $stageItems.Add([ordered]@{
            agentId        = $agentId
            provider       = $agent.target.providerInstanceId
            model          = $agent.target.model
            options        = $opts
            delegateRole   = $agent.delegateRole
            isolation      = $agent.defaultIsolation
            promptFile     = $agent.promptFile
            templates      = @($tplList)
            expectedOutput = $outFile
        })
    }

    $manifestStages.Add([ordered]@{
        stage    = $stageNum
        parallel = ($stage.Count -gt 1)
        tasks    = $stageItems
    })
}

$mdLines.Add('')
$mdLines.Add('## QA Gate Checklist')
$mdLines.Add('- [ ] Every stage output includes `templates/handoff.md` section 2.')
$mdLines.Add('- [ ] All claims/numbers trace to cited sources or real command outputs.')
$mdLines.Add('- [ ] Any `[VERIFY]` flags, caveats, or `P0`/`P1` defects resolved before finalizing.')
$mdLines.Add('- [ ] No external side effects executed without explicit user approval.')

$briefPath = Join-Path $runDir '00-brief.md'
$manifestPath = Join-Path $runDir 'run.json'

Set-Content -LiteralPath $briefPath -Value ($mdLines -join "`n") -Encoding UTF8

$manifest = [ordered]@{
    runId            = $runId
    playbook         = $selected.id
    playbookName     = $selected.name
    reasoningProfile = $Profile
    objective        = $Objective
    createdAt        = $dateStr
    schemaVersion    = $team.schemaVersion
    stages           = $manifestStages
}
$manifest | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $manifestPath -Encoding UTF8

Write-Host "Scaffolded run folder: $runDir" -ForegroundColor Green
Write-Host "  - Brief:    $briefPath"
Write-Host "  - Manifest: $manifestPath"
