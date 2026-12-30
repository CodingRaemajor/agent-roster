# Executive CEO Final Approval Template

Save completed sign-offs at `runs/<yyyy-mm-dd>-<slug>/99-ceo-approval.md`. Under `schema v1.6`, all team playbooks route completed deliverables to the logged-in human **CEO** for final approval before any external side effects (push, deploy, publish, outbound email, spend, or DNS/secret changes).

```yaml
run_id: YYYY-MM-DD-short-slug
playbook: product-launch # playbook id or ad-hoc
submitted_at: YYYY-MM-DDTHH:MM:SSZ
submitted_by: team # final stage agent id(s)
ceo_name: <CEO Full Name>
ceo_title: Founder & CEO
ceo_email: <ceo@example.com>
decision: pending # pending | approved | changes-requested
decided_at: null # ISO timestamp when decided
qa_security_gate: pass # pass | pass-with-notes | fail | n-a
```

## 1. Deliverable Summary
- **Outcome:** One-to-three crisp sentences summarizing what the team completed.
- **Artifacts Reviewed:**
  - `runs/YYYY-MM-DD-short-slug/...`

## 2. Executive Decision & Release Gate
- [ ] **Approved** — Cleared for next step / explicitly authorized side effects.
- [ ] **Changes Requested** — Return to team with feedback below (record failures/revisions using `templates/reflexion-log.md`).

## 3. CEO Feedback / Conditions
- Write clear approval conditions, revision requests, or follow-up priorities here.

## 4. Audit Note
- If recorded inside the static **AgentRoster** web app, approvals are stored locally in browser `localStorage` (Web Crypto PBKDF2-hashed account). Copy this filled Markdown into the run folder to persist decisions in git history.
