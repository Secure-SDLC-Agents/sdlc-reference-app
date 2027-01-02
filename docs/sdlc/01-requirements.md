# Requirements: sdlc-reference-app

A small tasks API. A person signs in with a username, a password and an authenticator app, and manages their own task list. No user can see the list of another person; only a maintainer can reach the database, under SEC-027. It is the pilot application of SDLC Agents, so it stays small but is built like a real service.

## Functional requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-001 | A person can register with a username and a password. A username has 3 to 30 characters: small letters, digits, hyphen and underscore | After registration and the setup in SEC-006, sign-in works; a username that is taken is refused with status 409, one with 2 or 31 characters or a capital letter with status 400 |
| FR-002 | A person can sign in and sign out | Sign-in returns a session token; after sign-out the same token gets status 401 |
| FR-003 | A signed-in person can create a task with a title and an optional due date. The due date is a calendar day without a time, and may be in the past | The next read of the list shows the task, and it is not done; 30 February is refused with status 400 |
| FR-004 | A signed-in person can list their tasks, all of them or only the open or the done ones | With 3 open and 2 done tasks, the three lists have 5, 3 and 2 entries; each answer has at most 50 tasks and says how to get the next ones; the newest task comes first, and reading all pages shows each task once |
| FR-005 | A signed-in person can change the title, the due date and the done mark of a task | The next read shows the new values, and fields that were not sent keep their value; an empty due date removes it |
| FR-006 | A signed-in person can delete a task | The next read of the task gets status 404 |
| FR-007 | A signed-in person can change their password | The old password no longer signs in, the new one does |
| FR-008 | A person who forgot the password can set a new one without help | The steps in SEC-009 end with a sign-in that uses the new password |
| FR-009 | A signed-in person can delete their account with all tasks | Sign-in fails at once, and after 10 minutes the database has no row of the person, also no counter and no network address |
| FR-010 | A signed-in person can read one of their tasks | The answer has the title, the due date and the done mark; an unknown task gets status 404 |

## Quality requirements

| ID | Quality | Requirement | Target | Measured by |
|---|---|---|---|---|
| NFR-001 | Performance efficiency | Reading a task list is fast, also when it is full | 95 % of requests below 200 ms at 20 requests per second, with 1,000 tasks per person | Load test before a release |
| NFR-002 | Reliability | Data survives the loss of the server | Restored within 4 hours, at most 24 hours of data lost | Restore test before the first release and every 3 months: a person signs in with their password and their authenticator app on the restored service |
| NFR-003 | Reliability | The service is reachable | 99 % of each month, without a second server | A check of `/health` every minute from outside; it answers with status 503 when the database cannot be reached |

## Security requirements

ASVS level: 2

A network address is one IPv4 address or one IPv6 /64 network. All /64 networks of one IPv6 /48 together have ten times the limits of one address. The address is taken from the connection that our own proxy saw, never from a header that the client sent.

| ID | Requirement | ASVS | Acceptance criteria |
|---|---|---|---|
| SEC-001 | Database queries take input only as parameters | V1.2.4 | A test sends SQL in each text field; it is stored as text and nothing else changes |
| SEC-002 | Each request body and each value in an address is checked on the server against a fixed structure: known fields, types and lengths, with a title of 1 to 200 characters; anything else is refused | V2.2.1, V2.2.2, V15.3.3 | Tests send a wrong type, an unknown field, an owner field, an unknown filter, and titles of 0 and 201 characters, and get status 400 |
| SEC-003 | Use is limited: 1,000 tasks per person, 100 requests per minute per person, 5 registrations per hour and 60 requests per minute without a session per network address, and bodies of at most 16 KB. One address, and one IPv6 /48, can register 20 accounts a day, and all addresses together 1,000. The password calculations that run at the same time are limited too, and further ones get status 503 | V2.3.2, V2.4.1 | Tests go one step over each limit and get status 409, 429, 429, 429 and 413, and status 429 for account 21 of one address and account 1,001 of all in a day, also after a restart, and for the eleventh /64 network of one /48 that uses its whole limit. During a flood of sign-ins from many addresses, people with a session still get the times of NFR-001 |
| SEC-004 | A password has 12 to 128 characters and is not on a list of common passwords; a change needs the current password | V6.2.1, V6.2.2, V6.2.3, V6.2.4, V6.2.9 | Tests cover 11, 12, 128 and 129 characters, a common password, and a change with a wrong current password |
| SEC-005 | Guessing a password is slowed, and an attack does not lock a person out at a known address. Each place that asks for a password counts, also inside a session. At most 5 failed attempts per minute for each pair of username and network address, and 100 per hour for each address over all usernames. After 50 failures in an hour for one username, addresses without an earlier sign-in of that person share one attempt every 10 seconds, and further ones are refused at once; a person at a new address may have to try again during an attack | V6.1.1, V6.3.1 | Tests get status 429 for the sixth attempt, for the 101st with changing usernames, and for two attempts at the same time from new addresses during an attack; a known address still signs in |
| SEC-024 | After the right password, wrong one-time codes are counted for the person over all addresses, also inside a session: at most 10 per hour and 20 per day, then no one-time code is accepted for a sign-in or inside a session until the time is over. A recovery code still works, because it cannot be guessed; wrong ones count for the network address. The person sees the number of wrong codes at the next sign-in | V6.1.1, V6.3.1 | Tests send the 11th wrong code in an hour and the 21st in a day from changing addresses, then a right one, and get no session; a recovery code then gives one |
| SEC-006 | Registration ends only when the person has set up an authenticator app and entered a correct code. Each secret is shown once. Who stops before the end continues with username and password, gets a new secret, and the earlier one is void. An unfinished registration is deleted after 24 hours | V6.3.3, V6.5.3 | Tests sign in before the setup, end it with a wrong code and with a code of the earlier secret, and each fails; 24 hours later the username is free |
| SEC-007 | Sign-in needs the password and a one-time code. A code is valid for its 30 seconds and works once | V6.3.3, V6.5.1, V6.5.5 | Tests use only the password, an old code and the same code twice, and get no session |
| SEC-008 | The setup shows 10 recovery codes once, each with at least 128 random bits. Each works once in place of a one-time code and is stored as a hash. New codes make all earlier ones void, and a new authenticator app always comes with new ones | V6.5.1, V6.5.2, V6.5.3 | Tests use a code twice, and an unused code after new ones were made, and get no session; the database holds no usable code |
| SEC-009 | A forgotten password is replaced with a one-time code of the app and a recovery code together. A lost app is replaced after a sign-in with the password and a recovery code. A person who lost more than that cannot get the account back. The reset checks the recovery code first. A wrong one counts only for the network address; a right one is used up after 5 wrong one-time codes. The limit of SEC-024 does not block a reset, so a thief of the password cannot prevent it | V6.3.4, V6.4.3, V6.4.4 | Tests try each step with one part missing and get no change, try a sixth one-time code with the same recovery code, and reset a password while the limit of SEC-024 is reached |
| SEC-010 | A new authenticator app, new recovery codes and the deletion of the account need the password and a second factor again. After a sign-in with a recovery code, the app can be replaced in that session for 10 minutes without a further code. The earlier app and its recovery codes stay valid until the new app has given a right code | V7.5.1 | Tests try each one with only a session and get status 403, and replace a lost app with one recovery code, but not after 11 minutes; a replacement that stops halfway leaves the earlier app and codes valid |
| SEC-011 | A session token has at least 128 random bits, is new at each sign-in and is stored as a hash. It ends after 30 minutes without use, after 12 hours, and at sign-out | V7.1.1, V7.2.3, V7.2.4, V7.3.1, V7.3.2, V7.4.1, V11.5.1 | Tests move the clock past both limits and get status 401; the database holds no usable token |
| SEC-012 | All sessions of a person end when the password or the authenticator app changes, or the account is deleted. A person can see their sessions, with start, last use and network address, and after entering the password again end one or all | V7.4.2, V7.4.3, V7.5.2 | Tests open two sessions, do each of these, and the ended tokens get status 401; the list shows only the sessions of the person |
| SEC-013 | A person reaches only their own tasks and account. The server takes the person from the session, never from the request. There is no administrator function in the API | V8.2.1, V8.2.2, V8.3.1 | Tests read, change and delete a task of another person and get status 404, and the task is unchanged |
| SEC-014 | Passwords are stored with a slow password hash and a salt of their own. The secrets of the authenticator apps are encrypted with a key that is not in the database | V11.4.2, V13.3.1 | A test reads the database: the hash names its method and its cost, both reach the current minimum of the OWASP Password Storage Cheat Sheet, and no secret is usable |
| SEC-015 | Traffic from outside uses TLS 1.2 or later with a public certificate; the connections from the proxy to the API and to the database are encrypted too | V12.1.1, V12.2.1, V12.2.2, V12.3.1, V12.3.3 | The release check tries older versions and plain HTTP and gets no data; the API and the database refuse a connection without TLS |
| SEC-016 | The API uses a database role of its own that cannot change the schema. Secrets come from a secrets store and are never in the repository, the image or a log. Each process gets only its own secrets, and no container has rights in the cloud account or a way to the internet; only the proxy reaches the certificate authority | V13.2.2, V13.3.1, V13.3.2 | A test with the role fails to create a table; tests inside the API and the backup job find no credential of the cloud, none of another process and no way to an outside address; the secret scan runs on every pull request |
| SEC-025 | The key for the secrets of the authenticator apps has a backup of its own, apart from the backups of the database. After a change of the key, the earlier one is kept until no dump needs it | V13.3.1, V13.3.2 | The restore test of NFR-002 uses it; the role that reads the database backups cannot read the key |
| SEC-026 | A restore brings no session and no deleted account back. Before the service opens again, all sessions end and the accounts that were deleted after the backup are deleted again. A password, an app or recovery codes that changed after the backup are the earlier ones again, for at most 24 hours of changes; the threat model rates this | V7.4.1, V7.4.2, V14.2.7 | The restore test deletes an account and signs out after the backup; on the restored service the sign-in and the old token fail |
| SEC-017 | Tokens, passwords and codes travel only in headers or bodies, never in an address | V14.2.1 | A test sends the token in the query string and gets status 400, like any unknown value in an address |
| SEC-018 | Backups are encrypted, private and deleted after 14 days. The server can add a backup but not change or delete one, and the maintainer is told when none succeeded for 13 hours, when a dump cannot be read back, and when it has less than half the size of the one before. Every week the newest dump is loaded at a place outside the server that has no other rights and is deleted afterwards. The key of the dumps can be deleted only after a waiting time of 30 days, which is reported. A restore reads a dump only on the new server, never on the computer of a maintainer. An account without a sign-in for 12 months is deleted | V14.2.4, V14.2.7 | The infrastructure check reads the backup settings and tries a deletion with the role of the server; tests skip a backup and add a damaged one, and get the message; a test moves the clock by 12 months and finds no row |
| SEC-019 | A published vulnerability in anything we run but did not write (packages, container images, the database, the operating system) is fixed within 7 days when critical, 30 days when high, and 90 days otherwise, counted from the day a fixed version exists | V15.1.1, V15.2.1 | The scan of packages on every pull request, and of packages and all images every week, and the list of missing updates of the server every day; the maintainer is told when something is older than its time |
| SEC-020 | Registrations, sign-ins, sign-outs, failures, changes and resets of the password, changes of a factor, refused access and deletions are logged with time, person, network address and result. Passwords, codes, tokens and task titles are never logged. A username that does not exist is logged only as unknown, because people type passwords into the wrong field | V16.2.1, V16.2.5, V16.3.1, V16.3.2 | Tests cause each event, find it in the log, and find none of the secret values |
| SEC-021 | Logs leave the server within 5 minutes and are kept in a separate place that the server can add to but not change. For 90 days nobody can delete one, also no maintainer. The maintainer is told when nothing arrives for 30 minutes, when more than 500 sign-ins fail in an hour, and at each access of a maintainer. The monitoring itself sends a message every day, so that its silence is noticed | V16.4.3 | The release check finds a new event there within 5 minutes, tries to delete it as a maintainer and fails; tests stop the log and cause 501 failed sign-ins, and get the messages |
| SEC-022 | Each answer with a body is JSON and says so with its character set, also an error that the proxy answers itself. An unexpected error gives a general message without internal details | V4.1.1, V16.5.1 | Tests check the header of every endpoint, and an error that is caused on purpose shows no query, path or stack trace |
| SEC-023 | Sign-in and the reset of a password do not show whether a username exists: same status, same text, and the same slow calculation for both. Registration does show it, because a username is unique; SEC-003 limits how often | none | Tests compare status and text, and count that the password calculation also runs for an unknown username |
| SEC-027 | Only the pipeline deploys, from a reviewed commit on `main` and with an identity that lives for minutes and can only start the one deployment command. Each deployment waits for the approval of a maintainer, is reported to them over a second way, and starts 30 minutes later, so that they can stop it. No access token can approve one. The source-code service, the cloud account and the domain are used only with a second factor that does not work at a false address, such as a passkey. The settings of the cloud account change only from a reviewed commit, by a maintainer. A maintainer reaches the server and the database only with a personal account and a second factor, and each access is logged | none | The release check reads the deployment role and the settings for the second factor, receives the report of its own deployment, finds no open port for remote access, and finds its own access in the log |
| SEC-028 | An outside image is used only by its digest. A package enters the build only from the lock file with its checksum, without running its install scripts, and when its version is at least 7 days old; a security fix may be younger. The job that installs and builds has no right to deploy | none | The pipeline check reads the settings; a test changes one checksum and the build fails |
| SEC-029 | Only the named certificate authority may issue a certificate for the domain, and the maintainer is told when the address or the certificate of the service changes without a plan | none | The release check reads the DNS entry for certificate authorities; a test changes the expected certificate and gets the message |

## ASVS chapters

| Chapter | Applies | Reason |
|---|---|---|
| V1 | yes | SQL, and JSON from outside |
| V2 | yes | Input from the internet |
| V3 | no | The API serves no web page, and the session token travels in a header, not in a cookie |
| V4 | yes | HTTP API |
| V5 | no | No file is uploaded, created or served |
| V6 | yes | Own accounts with a password and a second factor |
| V7 | yes | Sessions |
| V8 | yes | Each person reaches only their own tasks |
| V9 | no | The session token is random and has no content |
| V10 | no | No sign-in through another provider, and the app is not a provider |
| V11 | yes | Password hashes, encrypted secrets and random tokens |
| V12 | yes | Public address, and a connection to the database |
| V13 | yes | Database role and secrets |
| V14 | yes | Usernames, tasks and network addresses are personal data |
| V15 | yes | Third-party packages |
| V16 | yes | Runs as a service |
| V17 | no | No audio, video or peer connection |

## Data

| Data | Classification | Personal data | Retention |
|---|---|---|---|
| Username | internal | yes | Until the account is deleted, then 14 days in backups |
| Password hash, encrypted secret of the authenticator app, hashes of recovery codes | confidential | yes | Until the account is deleted, then 14 days in backups |
| Hashes of session tokens, with start, last use and network address | confidential | yes | Until the session ends, then at most 24 hours in the database and 14 days in backups |
| Tasks | confidential | yes | Until the task or the account is deleted, then 14 days in backups |
| Network addresses of earlier sign-ins, and counters of failed attempts with the username only as a keyed hash | internal | yes | 90 days for the addresses and 24 hours for the counters, at most until the account is deleted, then 14 days in backups |
| List of deleted accounts, only with their internal ids, kept apart from the database | internal | yes | 14 days |
| Access log of the proxy, without the query, and log of the maintainers' access | internal | yes | 90 days |
| Security log, with usernames and network addresses | internal | yes | 90 days |

## Out of scope

- A web page or a mobile app; only the API
- Email, and with it reminders and recovery by email
- Sharing a list, teams and administrators
- Files attached to a task

## Open questions

None.
