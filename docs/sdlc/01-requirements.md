# Requirements: sdlc-reference-app

A small tasks API. A person signs in with a username, a password and an authenticator app, and manages their own task list. Nobody can see the list of another person. It is the pilot application of SDLC Agents, so it stays small but is built like a real service.

## Functional requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-001 | A person can register with a username and a password | After registration and the setup in SEC-006, sign-in works; a username that is taken is refused with status 409 |
| FR-002 | A person can sign in and sign out | Sign-in returns a session token; after sign-out the same token gets status 401 |
| FR-003 | A signed-in person can create a task with a title and an optional due date | The next read of the list shows the task, and it is not done |
| FR-004 | A signed-in person can list their tasks, all of them or only the open or the done ones | With 3 open and 2 done tasks, the three lists have 5, 3 and 2 entries; each answer has at most 50 tasks and says how to get the next ones |
| FR-005 | A signed-in person can change the title, the due date and the done mark of a task | The next read shows the new values, and fields that were not sent keep their value |
| FR-006 | A signed-in person can delete a task | The next read of the task gets status 404 |
| FR-007 | A signed-in person can change their password | The old password no longer signs in, the new one does |
| FR-008 | A person who forgot the password can set a new one without help | The steps in SEC-009 end with a sign-in that uses the new password |
| FR-009 | A signed-in person can delete their account with all tasks | Afterwards sign-in fails, and the database has no row of the person |

## Quality requirements

| ID | Quality | Requirement | Target | Measured by |
|---|---|---|---|---|
| NFR-001 | Performance efficiency | Reading a task list is fast, also when it is full | 95 % of requests below 200 ms at 20 requests per second, with 1,000 tasks per person | Load test before a release |
| NFR-002 | Reliability | Data survives the loss of the server | Restored within 4 hours, at most 24 hours of data lost | Restore test before the first release and every 3 months |
| NFR-003 | Reliability | The service is reachable | 99 % of each month, without a second server | A check of `/health` every minute from outside |

## Security requirements

ASVS level: 2

| ID | Requirement | ASVS | Acceptance criteria |
|---|---|---|---|
| SEC-001 | Database queries take input only as parameters | V1.2.4 | A test sends SQL in each text field; it is stored as text and nothing else changes |
| SEC-002 | Each request body is checked on the server against a fixed structure: known fields, types and lengths, with a title of 1 to 200 characters; anything else is refused | V2.2.1, V2.2.2, V15.3.3 | Tests send a wrong type, an unknown field, an owner field, and titles of 0 and 201 characters, and get status 400 |
| SEC-003 | Use is limited: 1,000 tasks per person, 100 requests per minute per person, 5 registrations per hour per network address, and bodies of at most 16 KB | V2.3.2, V2.4.1 | Tests go one step over each limit and get status 409, 429, 429 and 413 |
| SEC-004 | A password has 12 to 128 characters and is not on a list of common passwords; a change needs the current password | V6.2.1, V6.2.2, V6.2.3, V6.2.4, V6.2.9 | Tests cover 11, 12, 128 and 129 characters, a common password, and a change with a wrong current password |
| SEC-005 | Guessing is slowed without locking a person out: 5 failed attempts per minute for each pair of username and network address; after 50 failures in an hour for one username from all addresses, each further attempt waits 10 seconds. Wrong passwords, one-time codes and recovery codes all count | V6.1.1, V6.3.1 | Tests cover the sixth attempt, the wait, and a right sign-in from another address during an attack |
| SEC-006 | Registration ends only when the person has set up an authenticator app and entered a correct code. The secret of the app is shown once. An unfinished registration is deleted after 24 hours | V6.3.3, V6.5.3 | Tests sign in before the setup, end it with a wrong code and ask for the secret again, and each fails; 24 hours later the username is free |
| SEC-007 | Sign-in needs the password and a one-time code. A code is valid for its 30 seconds and works once | V6.3.3, V6.5.1, V6.5.5 | Tests use only the password, an old code and the same code twice, and get no session |
| SEC-008 | The setup shows 10 recovery codes once, each with at least 128 random bits. Each works once in place of a one-time code and is stored as a hash | V6.5.1, V6.5.2, V6.5.3 | A test uses a code twice and gets a session only the first time; the database holds no usable code |
| SEC-009 | A forgotten password is replaced with a one-time code of the app and a recovery code together. A lost app is replaced after a sign-in with the password and a recovery code. A person who lost more than that cannot get the account back | V6.3.4, V6.4.3, V6.4.4 | Tests try each step with one part missing and get no change |
| SEC-010 | A new authenticator app, new recovery codes and the deletion of the account need the password and a second factor again | V7.5.1 | Tests try each one with only a session and get status 403 |
| SEC-011 | A session token has at least 128 random bits, is new at each sign-in and is stored as a hash. It ends after 30 minutes without use, after 12 hours, and at sign-out | V7.1.1, V7.2.3, V7.2.4, V7.3.1, V7.3.2, V7.4.1, V11.5.1 | Tests move the clock past both limits and get status 401; the database holds no usable token |
| SEC-012 | All sessions of a person end when the password or the authenticator app changes, or the account is deleted. A person can also end all sessions themselves | V7.4.2, V7.4.3 | Tests open two sessions, do each of these, and both tokens get status 401 |
| SEC-013 | A person reaches only their own tasks and account. The server takes the person from the session, never from the request. There is no administrator function in the API | V8.2.1, V8.2.2, V8.3.1 | Tests read, change and delete a task of another person and get status 404, and the task is unchanged |
| SEC-014 | Passwords are stored with a slow password hash and a salt of their own. The secrets of the authenticator apps are encrypted with a key that is not in the database | V11.4.2, V13.3.1 | A test reads the database and finds no password and no usable secret |
| SEC-015 | Traffic from outside uses TLS 1.2 or later with a public certificate; the connection to the database is encrypted too | V12.1.1, V12.2.1, V12.2.2, V12.3.1 | The release check tries older versions and plain HTTP and gets no data; the database refuses a connection without TLS |
| SEC-016 | The API uses a database role of its own that cannot change the schema. Secrets come from a secrets store and are never in the repository, the image or a log | V13.2.2, V13.3.1, V13.3.2 | A test with the role fails to create a table; the secret scan runs on every pull request |
| SEC-017 | Tokens, passwords and codes travel only in headers or bodies, never in an address | V14.2.1 | A test sends the token in the query string and gets status 401 |
| SEC-018 | Backups are encrypted, private and deleted after 14 days. An account without a sign-in for 12 months is deleted | V14.2.4, V14.2.7 | The infrastructure check reads the backup settings; a test moves the clock by 12 months and finds no row |
| SEC-019 | A published vulnerability in a dependency is fixed within 7 days when critical, 30 days when high, and 90 days otherwise | V15.1.1, V15.2.1 | The scan on every pull request and every week |
| SEC-020 | Sign-ins, failures, changes of a factor, refused access and deletions are logged with time, person, network address and result. Passwords, codes, tokens and task titles are never logged | V16.2.1, V16.2.5, V16.3.1, V16.3.2 | Tests cause each event, find it in the log, and find none of the secret values |
| SEC-021 | Logs leave the server at once and are kept in a separate place | V16.4.3 | The release check finds a new event there within 5 minutes |
| SEC-022 | Each answer with a body is JSON and says so with its character set. An unexpected error gives a general message without internal details | V4.1.1, V16.5.1 | Tests check the header of every endpoint, and an error that is caused on purpose shows no query, path or stack trace |
| SEC-023 | Sign-in and the reset of a password answer the same whether the username exists or not | none | Tests compare status, text and, within 50 ms on average, the time of the answers |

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
| Hashes of session tokens | confidential | yes | Until the session ends, then at most 24 hours in the database and 14 days in backups |
| Tasks | confidential | yes | Until the task or the account is deleted, then 14 days in backups |
| Security log, with usernames and network addresses | internal | yes | 90 days |

## Out of scope

- A web page or a mobile app; only the API
- Email, and with it reminders and recovery by email
- Sharing a list, teams and administrators
- Files attached to a task

## Open questions

The owner decided that the app is a tasks API with sign-in where each person sees only their own list. The rest of this document is a proposal until the owner accepts it. Above all:

1. Accounts use a username and no email address. That saves a mail service and a piece of personal data, but a person who loses two of the three (password, app, recovery codes) loses the account. Is that acceptable?
2. Are the targets right: 200 ms, 4 hours to restore, at most 24 hours of data lost, and 99 % reachable?
3. Are the retention times right: 14 days for backups, 90 days for logs, and 12 months for an unused account?
4. Are the limits right: 1,000 tasks per person, and sessions of 30 minutes without use and 12 hours in total?
