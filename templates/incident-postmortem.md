# Blameless Incident Postmortem Template

Use for `incident-response` runs. Focus on systems, detection, and durable prevention—never blame individuals.

```yaml
run_id: YYYY-MM-DD-short-slug
incident_id: INC-YYYY-MM-DD-01
severity: SEV1 # SEV1 | SEV2 | SEV3
status: resolved # active | mitigated | resolved
commander: coordinator
```

## 1. Executive Summary
- **Impact Window (UTC):** `YYYY-MM-DD HH:MM` – `HH:MM` (Duration: `X` min)
- **User / Customer Blast Radius:** Affected features, geographies, requests, or error rate
- **Detection Source:** Alert / customer report / synthetic check (Time to Detect: `X` min)
- **Mitigation & Resolution:** What stopped the bleeding (MTTR: `X` min)

## 2. Chronological Timeline (UTC)
| Time (UTC) | Event / Observation | Source / Evidence |
|---|---|---|
| HH:MM | ... | ... |

## 3. Root Cause & Contributing Factors
- **Primary Trigger:** Exact code, config, dependency, or vendor change
- **Why It Reached Production:** Missing gate, test, alert, or rollout guard
- **Amplifying Factors:** Retries, missing timeouts, cache behavior, or runbook gaps
- **What Went Well:** Effective alerts, fast rollback, clear comms

## 4. Action Items (Hotfix vs Durable Prevention)
| ID | Type | Action | Owner / Agent | Priority | Target Date | Verification |
|---|---|---|---|---|---|---|
| A1 | Immediate / Hotfix | ... | `full-stack-developer` | P0 | ... | ... |
| A2 | Prevention / Monitoring | ... | ... | P1 | ... | ... |

## 5. Stakeholder Communication Drafts
- Label every external/internal update **Draft — review before sending**.
