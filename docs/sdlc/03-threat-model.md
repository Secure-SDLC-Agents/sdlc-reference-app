# Threat model: sdlc-reference-app

Method: STRIDE for each component and data flow, and abuse cases for each endpoint. The owner rated each threat on 2027-01-02, by accepting the proposed severities.

- Design: `72a7addfc0fa`
- Open threats: 6

## Coverage

| Element | STRIDE |
|---|---|
| Person | S, R |
| Reverse proxy | S, T, R, I, D, E |
| API | S, T, R, I, D, E |
| Database | T, R, I, D |
| Backup job | S, T, R, I, D, E |
| Host | S, T, R, I, D, E |
| Schema change | S, T, R, I, D, E |
| Outside sources | S, R |
| Backup store | T, R, I, D |
| Deletion list | T, R, I, D |
| Key backup | T, R, I, D |
| Log service | T, R, I, D |
| Parameter store | T, R, I, D |
| Infrastructure state | T, R, I, D |
| Monitor | S, T, R, I, D, E |
| Image registry | T, R, I, D |
| Certificate authority | S, R |
| DNS | S, R |
| Restore check | S, T, R, I, D, E |
| Pipeline | S, T, R, I, D, E |
| Maintainer | S, R |
| DF-001 | S, T, I, D |
| DF-002 | S, T, I, D |
| DF-003 | S, T, I, D |
| DF-004 | S, T, I, D |
| DF-005 | T, I, D |
| DF-006 | T, I, D |
| DF-007 | S, T, I, D |
| DF-008 | S, T, I, D |
| DF-009 | S, T, I, D |
| DF-010 | S, T, I, D |
| DF-011 | T, I, D |
| DF-012 | T, I, D |
| DF-013 | T, I, D |
| DF-014 | S, T, I, D |
| DF-015 | S, T, I, D |
| DF-016 | S, T, I, D |
| DF-017 | S, T, I, D |
| DF-018 | S, T, I, D |
| DF-019 | S, T, I, D |
| DF-020 | S, T, I, D |
| DF-021 | S, T, I, D |
| DF-022 | S, T, I, D |
| DF-023 | S, T, I, D |
| DF-024 | S, T, I, D |
| DF-025 | S, T, I, D |
| DF-026 | T, I, D |
| DF-027 | S, T, I, D |
| DF-028 | T, I, D |
| DF-029 | S, T, I, D |
| DF-030 | S, T, I, D |
| DF-031 | T, I, D |
| DF-032 | T, I, D |
| DF-033 | T, I, D |
| DF-034 | S, T, I, D |
| DF-035 | T, I, D |
| DF-036 | T, I, D |
| DF-037 | S, T, I, D |
| DF-038 | S, T, I, D |
| DF-039 | S, T, I, D |

## Mitigated threats

| Threat | STRIDE | Element | Title | Severity | Mitigated by |
|---|---|---|---|---|---|
| ARCH-F-0ec1a345babd | I | Database | A copy of the database opens accounts | high | SEC-008, SEC-011, SEC-014, SEC-018 |
| ARCH-F-1012a11e5f12 | T | DF-005 | Input changes a database query | high | SEC-001, SEC-016 |
| ARCH-F-1e893bda9526 | D | Backup store | An attacker on the server destroys the backups | high | SEC-018 |
| ARCH-F-43ea28ad2caa | E | Host | A takeover of the server reaches every account | high | SEC-016, SEC-019, SEC-027 |
| ARCH-F-549dece23333 | T | API | Known weaknesses in packages, images or the system are used | high | SEC-019 |
| ARCH-F-5f48015f8112 | T | Pipeline | A malicious package runs in the build | high | SEC-028 |
| ARCH-F-64882f33a67a | I | DF-001 | Traffic is read on the way | high | SEC-015 |
| ARCH-F-9cd4692a515c | S | Maintainer | A stolen maintainer account opens the server | high | SEC-027 |
| ARCH-F-a081b4c13b5f | S | API | One-time codes are guessed or used twice | high | SEC-007, SEC-024 |
| ARCH-F-c6eccec82545 | E | Pipeline | A changed workflow or a stolen token deploys other code | high | SEC-027 |
| ARCH-F-d4ac02852f20 | S | DF-025 | A stolen source-code account releases other code | high | SEC-027 |
| ARCH-F-d90765b69af4 | S | DF-001 | Guessed or leaked passwords open accounts | high | SEC-005, SEC-007 |
| ARCH-F-f0d502bd8c22 | E | API | A person reaches the tasks of another person | high | SEC-013 |
| ARCH-F-01d5579bad7e | D | Monitor | The monitoring stops unnoticed | medium | SEC-021 |
| ARCH-F-03e79200fc41 | D | Key backup | A lost key closes every account | medium | SEC-025 |
| ARCH-F-09fa861e7ee2 | R | Deletion list | A restore brings deleted accounts and ended sessions back | medium | SEC-026 |
| ARCH-F-0a844618345a | D | Reverse proxy | Many requests exhaust the server | medium | NFR-001, SEC-003 |
| ARCH-F-0b1ae4d39984 | R | Log service | An attack is logged but nobody notices it | medium | SEC-021 |
| ARCH-F-118bbb732c90 | T | Log service | An attacker removes the traces | medium | SEC-021 |
| ARCH-F-123b3507e13f | S | DF-004 | A false network address gets around the limits | medium | SEC-003, SEC-005 |
| ARCH-F-137a5ae20da1 | E | DF-017 | The command service runs other commands | medium | SEC-027 |
| ARCH-F-1b174379cf5c | E | API | The cloud role of the server is used after a takeover of the API | medium | SEC-016 |
| ARCH-F-1c323ee78998 | R | Person | A person cannot see a foreign session | medium | SEC-012 |
| ARCH-F-366c827a85de | D | Backup job | Useless dumps replace the good ones unnoticed | medium | SEC-018 |
| ARCH-F-43ebea7a1a52 | I | Infrastructure state | The infrastructure state shows secrets | medium | SEC-016, SEC-027 |
| ARCH-F-589994b4300f | T | DF-001 | Extra fields change what a person may not change | medium | SEC-002 |
| ARCH-F-62b30eba988f | I | API | Errors and logs show secret values | medium | SEC-020, SEC-022 |
| ARCH-F-79678b007dca | R | Maintainer | A maintainer removes their own traces | medium | SEC-021 |
| ARCH-F-7cc317b1c05c | I | Restore check | The weekly copy of the data leaks | medium | SEC-018 |
| ARCH-F-82328e951729 | D | Database | Mass registration fills the disk | medium | SEC-003 |
| ARCH-F-83177ad0c4fa | I | DF-020 | A full dump stays on the computer of a maintainer | medium | SEC-018 |
| ARCH-F-90133e2a4b03 | R | API | An attack leaves no trace | medium | SEC-020 |
| ARCH-F-921b12973af2 | D | API | An attacker locks a person out | medium | SEC-005, SEC-009, SEC-024 |
| ARCH-F-9cf9161db8f9 | I | Parameter store | A secret reaches the repository or an image | medium | SEC-016 |
| ARCH-F-9f57cdf85f8a | D | Backup store | A lost key makes every dump unreadable | medium | SEC-018 |
| ARCH-F-b0f667a7a24f | D | DF-004 | One IPv6 customer uses many networks against the limits | medium | SEC-003 |
| ARCH-F-b4fa8569a3d9 | D | DF-009 | The security log stops unnoticed | medium | SEC-021 |
| ARCH-F-c4dcc74aa8ea | E | Restore check | A prepared dump runs code when it is loaded | medium | SEC-018 |
| ARCH-F-d7f4e166ab16 | E | DF-035 | The rights to change the schema are used by another process | medium | SEC-016 |
| ARCH-F-d9c29873840b | I | DF-012 | A container reads the secrets of another one | medium | SEC-016 |
| ARCH-F-fb65d883b1cd | S | DNS | Somebody else answers at the address of the service | medium | SEC-027, SEC-029 |
| ARCH-F-4862a59294e7 | I | API | Data leaves directly after a takeover of the API | low | SEC-016 |
| ARCH-F-56c8eaaefd1d | I | DF-001 | Tokens end up in addresses and access logs | low | SEC-017 |
| ARCH-F-9954fd11bfb9 | I | API | Sign-in answers show who has an account | low | SEC-023 |
| ARCH-F-d0e27934fc7b | S | Outside sources | A changed outside image is used | low | SEC-028 |
