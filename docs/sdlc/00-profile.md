# App profile: sdlc-reference-app

<!-- Written by /sdlc:init from .sdlc/profile.yaml. Keep it in step with the profile. -->

Pilot application of SDLC Agents, built with the agents as they become ready.

| Field | Value |
|---|---|
| Type | api |
| Repository | public, default branch `main` |
| Stack | TypeScript (npm); databases postgresql |
| Hosting | AWS, Docker Compose on EC2, Terraform; environments prod |
| Exposure | internet |
| Data | confidential; personal data yes; payments no; health no |
| AI | no LLM |
| Compliance | none |
| Assurance level | **standard**: internet-exposed and handles personal data |

## Controls this profile switches on

| Control | Title | Phase | Scope |
|---|---|---|---|
| CORE-001 | App profile exists, validates against the schema and is approved by the owner | inception | in-scope |
| CORE-002 | Every completed phase has a gate report and a recorded human approval | inception | in-scope |
| CORE-003 | Default branch protected: changes only through pull requests, required checks, no force push or deletion | inception | in-scope |
| CORE-004 | Security policy with a private vulnerability reporting channel | inception | in-scope |
| CORE-005 | Every accepted risk has an owner, an approver, compensating controls and an expiry within 90 days; none is expired | implementation | in-scope |
| CORE-006 | AI agent guardrails active: dangerous-command and secret hooks enabled, secret files denied in project settings | inception | in-scope |
| APPSEC-020 | No secrets in source code, history, images or CI logs | implementation | upcoming |
| APPSEC-030 | Static analysis on every pull request with no open critical or high result | implementation | upcoming |
| APPSEC-040 | Dependencies scanned on every pull request and kept up to date automatically | implementation | upcoming |
| TEST-001 | Lint, type check and unit tests run and pass on every pull request | implementation | upcoming |
| CICD-001 | Workflows hardened: actions pinned to commit SHAs, least-privilege token permissions, no unsafe triggers, workflows linted | build | upcoming |

## Approval

The owner approves this profile at the inception gate (CORE-001). `.sdlc/state.yaml` records the approval.
