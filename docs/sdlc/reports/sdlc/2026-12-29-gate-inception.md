# Gate report: inception

<!-- Written by /sdlc:gate. Evidence: do not edit. -->

| Item | Value |
|---|---|
| App | `sdlc-reference-app` |
| Phase | `inception` (status before this gate: `in-progress`) |
| Date | 2026-12-29 |
| Assurance level | `standard`; blocking: critical, high |
| Helper verdict | `incomplete` |
| Gate verdict | **pass** |
| Report detail | `counts-only` |
| Catalog | APPSEC 0.1.0, CICD 0.1.0, CORE 0.1.0, TEST 0.1.0 |

The helper verdict was `incomplete` because three controls needed evidence it cannot collect. The online checks and the coverage auditor settled all three.

## Controls

| Control | Title | Status | Settled by | Reason |
|---|---|---|---|---|
| CORE-001 | App profile exists, validates against the schema and is approved by the owner | pass | sdlc-gate | The profile is valid; the owner approves it with this gate |
| CORE-002 | Every completed phase has a gate report and a recorded human approval | pass | sdlc-gate | No earlier phase |
| CORE-003 | Default branch protected: changes only through pull requests, required checks, no force push or deletion | pass | gh check | All four required rule types are active on the default branch |
| CORE-004 | Security policy with a private vulnerability reporting channel | pass | gh check, coverage-auditor | The policy names a private channel, and private vulnerability reporting is on |
| CORE-005 | Every accepted risk has an owner, an approver, compensating controls and an expiry within 90 days; none is expired | pass | sdlc-gate | No risk exceptions |
| CORE-006 | AI agent guardrails active: dangerous-command and secret hooks enabled, secret files denied in project settings | pass | coverage-auditor | Project settings enable the `sdlc` plugin and deny reads of secret files |
| APPSEC-020 | No secrets in source code, history, images or CI logs | pending | sdlc-gate | Applies from the implementation phase |
| APPSEC-030 | Static analysis on every pull request with no open critical or high result | pending | sdlc-gate | Applies from the implementation phase |
| APPSEC-040 | Dependencies scanned on every pull request and kept up to date automatically | pending | sdlc-gate | Applies from the implementation phase |
| CICD-001 | Workflows hardened: actions pinned to commit SHAs, least-privilege token permissions, no unsafe triggers, workflows linted | pending | sdlc-gate | Applies from the build phase |
| TEST-001 | Lint, type check and unit tests run and pass on every pull request | pending | sdlc-gate | Applies from the implementation phase |

6 pass, 0 fail, 0 accepted, 0 unverified, 5 pending, 0 not applicable.

## Findings

| Severity | Open | Blocking | Accepted |
|---|---|---|---|
| critical | 0 | 0 | 0 |
| high | 0 | 0 | 0 |
| medium | 0 | 0 | 0 |
| low | 0 | | |
| info | 0 | | |

## Risk exceptions

0 valid, 0 expiring within 14 days, 0 invalid or expired.

## Core findings

`sdlc-findings` accepted the results of this gate and had nothing to record: 0 added, 0 reopened, 0 updated, 0 unchanged, 0 fixed. Open core findings: 0 at every severity. The coverage auditor scanned 5 files and reported 0 instructions planted for AI agents.

## Online checks

| Check | Result |
|---|---|
| GitHub CLI available and authenticated | yes |
| Repository visibility matches the profile | yes (public) |
| CORE-003 rules on the default branch | pull request, required status checks, no force push and no deletion are all present |
| CORE-004 private vulnerability reporting | enabled |

## Decision

The owner's decision is recorded in `.sdlc/state.yaml`.
