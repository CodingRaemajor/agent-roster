# PR & Release Readiness Checklist

Complete before handing off code changes from `full-stack-developer`.

## Scope & Hygiene
- [ ] Diff contains only changes needed for the stated goal (no unrelated refactors or stray debug files).
- [ ] Existing repo conventions, naming, and error-handling patterns matched.
- [ ] Zero hardcoded secrets, API keys, tokens, or personal local paths (`C:\Users\...`, `/Users/...`).
- [ ] `.gitignore` covers generated temp/secret/build artifacts appropriately.

## Security & Reliability
- [ ] External inputs validated at system boundaries.
- [ ] Dynamic HTML/SQL/shell output escaped or parameterized.
- [ ] Failure states return clear errors instead of silent drops.
- [ ] No orphan background processes or temporary test servers left running.

## Verification Evidence
- [ ] Syntax / lint / typecheck command run — exact exit code recorded.
- [ ] Targeted unit/integration/runtime tests run — exact pass/fail count recorded.
- [ ] Production build tested (if applicable).
- [ ] Untested surfaces (e.g., Firefox/Safari, live external APIs) named explicitly.

## Docs & Rollback
- [ ] README / env var placeholders / migration notes updated if behavior changed.
- [ ] Rollback path documented clearly.
