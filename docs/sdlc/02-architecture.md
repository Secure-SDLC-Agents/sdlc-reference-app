# Architecture: sdlc-reference-app

One API process and one PostgreSQL database in containers on one server, behind a reverse proxy. That is enough for the targets: 20 requests per second, 99 % of each month reachable, and restored within 4 hours. What must survive the loss of the server is kept outside it.

Status: a proposal. The owner has not accepted it yet.

```mermaid
flowchart LR
  person([Person]) -->|DF-001| proxy
  monitor[Monitor] -->|DF-002| proxy
  subgraph server[Server]
    proxy[Reverse proxy] -->|DF-004| api[API]
    api -->|DF-005| db[(Database)]
    backup[Backup job] -->|DF-006| db
  end
  proxy -->|DF-003| ca([Certificate authority])
  backup -->|DF-007| dumps[(Backup store)]
  monitor -->|DF-008| dumps
  api -->|DF-009| deleted[(Deletion list)]
  api -->|DF-010| logs[(Log service)]
  params[(Parameter store)] -->|DF-011| api
  pipeline[Pipeline] -->|DF-012| registry[(Image registry)]
  registry -->|DF-013| api
  registry -->|DF-022| proxy
  pipeline -->|DF-014| api
  maintainer([Maintainer]) -->|DF-015| server
  maintainer -->|DF-016| keys[(Key backup)]
  monitor -->|DF-017| maintainer
  maintainer -->|DF-018| dumps
  maintainer -->|DF-019| deleted
  maintainer -->|DF-020| state[(Infrastructure state)]
  params -->|DF-021| backup
  proxy -->|DF-023| logs
  maintainer -->|DF-024| logs
  monitor -->|DF-025| api
  monitor -->|DF-026| logs
```

## Components

| Component | Kind | Responsibility | Trust zone |
|---|---|---|---|
| Person | external | Uses the API with a client of their choice | internet |
| Reverse proxy | process | Ends TLS, limits connections and the size of requests, and sets the network address of the client itself | edge |
| API | process | Business rules, accounts, sessions, access checks, limits, security events, and a daily job that deletes what has reached its retention time | server |
| Database | store | Accounts, sessions, tasks, counters of failed attempts | server |
| Backup job | process | One encrypted dump every 6 hours, so that failed dumps are known and repaired before the limit of 24 hours; it reads each dump back before the upload | server |
| Backup store | store | Keeps each dump for 14 days; nobody can change or delete one earlier | cloud account |
| Deletion list | store | Internal ids of deleted accounts for 14 days | cloud account |
| Key backup | store | A second copy of the key for the authenticator secrets, in another region | cloud account |
| Log service | store | Security events, the access log and the log of maintainer access, locked for 90 days | cloud account |
| Parameter store | store | One database credential each for the API, the Backup job and schema changes, the key for the authenticator secrets, the key for the hashes of usernames in counters | cloud account |
| Infrastructure state | store | The state of Terraform, which can hold secrets; encrypted, private, with earlier versions | cloud account |
| Monitor | process | Asks `/health` every minute from outside; looks at the age and size of dumps, the disk, missing updates of the server and new log events | cloud account |
| Image registry | store | Images of reviewed commits for the API, and checked copies of the images of the proxy, the database and the Backup job, addressed by digest | cloud account |
| Certificate authority | external | Issues the public certificate | third party |
| Pipeline | process | Tests, scans, builds and deploys a reviewed commit; scans all images and packages every week and proposes newer ones | build service |
| Maintainer | external | Repairs the server, restores a backup, creates the keys, and applies Terraform from a reviewed commit | maintainers |

## Data flows

| ID | From | To | Data | Protection |
|---|---|---|---|---|
| DF-001 | Person | Reverse proxy | Username, password, codes, session token in a header, tasks | TLS 1.2 or later; plain HTTP is refused; connection and size limits |
| DF-002 | Monitor | Reverse proxy | `GET /health`, without personal data | TLS 1.2 or later |
| DF-003 | Reverse proxy | Certificate authority | Host name and public key | TLS; the proof of the name runs over TLS too, so no plain HTTP is needed; the private key stays on the server |
| DF-004 | Reverse proxy | API | The requests of DF-001 and DF-002, and the network address that the proxy saw | TLS with a check of the certificate; a private container network that only these two share; the API port is not published; the proxy replaces any address that the client sent |
| DF-005 | API | Database | Accounts, sessions, tasks, counters | TLS with a check of the certificate; a role that reads and writes rows but cannot change the schema; values only as parameters |
| DF-006 | Backup job | Database | Full dump | TLS with a check of the certificate; a role that only reads |
| DF-007 | Backup job | Backup store | Encrypted dump | TLS; the server may add a dump, but not read, replace or delete one |
| DF-008 | Monitor | Backup store | Time and size of the dumps | TLS; a role that lists dumps but cannot read one |
| DF-009 | API | Deletion list | Internal id of an account that is marked for deletion, before its rows are deleted | TLS; the server may add entries, but not read, replace or delete one |
| DF-010 | API | Log service | Security events without passwords, codes, tokens and task titles | TLS; the server may only add events |
| DF-011 | Parameter store | API | Credentials and keys, at the start | TLS; the role of the server reads only the parameters of this app; kept in memory only |
| DF-012 | Pipeline | Image registry | New image | TLS; an identity that lives for minutes and that only the `main` branch gets; a digest cannot be replaced |
| DF-013 | Image registry | API | The image of the release | TLS; the server may only read, and takes the digest that the pipeline names |
| DF-014 | Pipeline | API | Command to start one digest; a schema change runs first, as a step of its own with its own database role | The cloud's command service with the identity of DF-012, limited to one document on this server |
| DF-015 | Maintainer | API | Commands on the server, also for the database and a restore | The cloud's session service with a personal account and a second factor; each session is logged in the Log service; no port for remote access is open |
| DF-016 | Maintainer | Key backup | The key for the authenticator secrets: written when it is created or changed, read for a restore | TLS; a role of its own that cannot read the Backup store |
| DF-017 | Monitor | Maintainer | "Not reachable", "no good dump", "disk nearly full", "update too old" or "no log events", without personal data | The cloud's message service |
| DF-018 | Maintainer | Backup store | A dump, for a restore | TLS; personal account and second factor; a role only for restores that cannot read the Key backup; logged |
| DF-019 | Maintainer | Deletion list | The ids, for a restore | The same as DF-018 |
| DF-020 | Maintainer | Infrastructure state | State and settings of the cloud account | TLS; personal account and second factor; only from a reviewed commit |
| DF-021 | Parameter store | Backup job | Its database credential | TLS; kept in memory only |
| DF-022 | Image registry | Reverse proxy | Images of the proxy, and in the same way of the Database and the Backup job | TLS; the server may only read, by digest |
| DF-023 | Reverse proxy | Log service | Access log without the query | TLS; the server may only add events |
| DF-024 | Maintainer | Log service | Record of each session and of each change of the cloud account, written by the cloud itself | Cannot be switched off without a change that is itself recorded |
| DF-025 | Monitor | API | Free disk space and missing updates of the server | The cloud's management service; a role that only reads |
| DF-026 | Monitor | Log service | Time of the newest event | TLS; a role that cannot read events |

## Requirement coverage

| Requirement | Met by |
|---|---|
| NFR-001 | Database: an index on owner, creation time and id, so a page never reads the whole list. API: at most 50 tasks for each answer |
| NFR-002 | Maintainer: DF-016, DF-018 and DF-019. Backup job, Backup store, Deletion list and Key backup; the restore runbook names the order of the steps ([ADR 0001](adr/0001-one-server-with-the-database-on-it.md)) |
| NFR-003 | Monitor; containers that start again by themselves; `/health` asks the Database |
| SEC-001 | API: one data layer, the only code that talks to the Database, with parameters in every query |
| SEC-002 | API: each route names its structure, and a request without one is refused before the business rules |
| SEC-003 | API: counters for each person and each address in memory, a count of tasks in the same transaction as the insert, and a fixed number of password calculations at the same time. Reverse proxy: size of the body. Monitor: a message when the disk is 80 % full |
| SEC-004 | API: length, the current password, and a list of common passwords that is part of the image |
| SEC-005 | API: counters in the Database, which survive a restart, with the username as a keyed hash |
| SEC-006 | API: an account has the state "unfinished" until a right code arrives; the daily job deletes unfinished ones after 24 hours |
| SEC-007 | API: checks the code against the time of the server and stores the last time step that was used ([ADR 0003](adr/0003-own-accounts-with-password-and-authenticator-app.md)) |
| SEC-008 | API: creates the codes with the random generator of the system and stores only hashes |
| SEC-009 | API: one function for each of the two ways back into an account; the recovery code is checked first |
| SEC-010 | API: a check of password and second factor that these three routes call themselves; the session row says until when a sign-in with a recovery code allows a new app |
| SEC-011 | API and Database: random tokens stored as hashes, with start and last use ([ADR 0002](adr/0002-sessions-in-the-database.md)) |
| SEC-012 | API: deletes the session rows in the same transaction as the change |
| SEC-013 | API: the data layer takes the id of the person from the session as a required argument; no route for administrators exists |
| SEC-014 | API: slow password hash with its own salt and its cost in the hash; authenticator secrets encrypted with the key from the Parameter store |
| SEC-015 | Reverse proxy: TLS 1.2 and later and the certificate of the Certificate authority. API and Database: accept only TLS, with certificates of an authority that exists only on this server |
| SEC-016 | Database: three roles, for the API, the Backup job and schema changes. Parameter store: the secrets. Infrastructure state: encrypted and private |
| SEC-017 | API: reads the token only from the header; unknown query fields are refused. Reverse proxy: its access log leaves out the query |
| SEC-018 | Backup store: encryption, no public access, a lock and an expiry of 14 days. Backup job: reads each dump back. Monitor: the messages about age and size. API: the daily job for unused accounts |
| SEC-019 | Pipeline: scans on each pull request and every week, and updates by pull request. The server installs security updates of its operating system every night, and the Monitor reports missing ones |
| SEC-020 | API: one logger that takes only named fields |
| SEC-021 | Log service: the role of the server can add events only, and a lock of 90 days holds for everybody. API: a sign of life every 5 minutes. Monitor: the message after 30 minutes |
| SEC-022 | API: one function writes every answer, and one handler turns an unexpected error into a general message. Reverse proxy: its own errors use fixed JSON texts |
| SEC-023 | API: runs the password calculation against a fixed hash when the username does not exist, and answers with the same text |
| SEC-024 | API: counters for each person in the Database; recovery codes do not count there |
| SEC-025 | Key backup, in another region and with a role of its own |
| SEC-026 | The restore runbook: load the dump, empty the sessions, delete the accounts of the Deletion list, and only then open the proxy |
| SEC-027 | Pipeline and Maintainer: DF-012, DF-014, DF-015 and DF-020; the settings of the cloud account |
| SEC-028 | Pipeline: installs from the lock file without install scripts; the update tool waits 7 days; building and deploying are separate jobs, and only the second gets the identity of DF-014 |

## Notes for the implementation

- Only the API and the Backup job can reach the cloud role of the server. A rule on the server blocks the others.
- The API and the Database run as users without rights on the server, with a read-only file system except for the data of the Database.
- When the Log service cannot be reached, the server keeps events for a limited time and the API goes on.
- The deletion of an account first marks it and ends its sessions, so nobody can use it. Then the API adds the id to the Deletion list and deletes the rows. When a step fails, the daily job goes on from there. So the list never names an account that stays.
- The disk of the server is encrypted.
- "Reviewed" means a pull request with green checks and a fresh review. There is one maintainer, so no second person approves it.
