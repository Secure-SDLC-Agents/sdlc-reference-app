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
    host[Host] -->|DF-011| api
    host -->|DF-012| backup
    backup -->|DF-033| host
    host -->|DF-035| schema[Schema change]
    schema -->|DF-036| db
    api -->|DF-013| host
    proxy -->|DF-014| host
  end
  proxy -->|DF-003| ca([Certificate authority])
  host -->|DF-007| dumps[(Backup store)]
  host -->|DF-008| deleted[(Deletion list)]
  host -->|DF-009| logs[(Log service)]
  params[(Parameter store)] -->|DF-010| host
  pipeline[Pipeline] -->|DF-015| registry[(Image registry)]
  registry -->|DF-016| host
  pipeline -->|DF-017| host
  maintainer([Maintainer]) -->|DF-018| host
  maintainer -->|DF-019| keys[(Key backup)]
  maintainer -->|DF-020| dumps
  maintainer -->|DF-021| deleted
  maintainer -->|DF-022| state[(Infrastructure state)]
  maintainer -->|DF-023| logs
  maintainer -->|DF-024| dns([DNS])
  maintainer -->|DF-025| pipeline
  monitor -->|DF-026| dumps
  monitor -->|DF-027| host
  monitor -->|DF-028| logs
  monitor -->|DF-029| dns
  monitor -->|DF-030| maintainer
  check[Restore check] -->|DF-031| dumps
  check -->|DF-032| monitor
  maintainer -->|DF-034| params
  outside([Outside sources]) -->|DF-037| pipeline
  outside -->|DF-038| host
  pipeline -->|DF-039| maintainer
```

## Components

| Component | Kind | Responsibility | Trust zone |
|---|---|---|---|
| Person | external | Uses the API with a client of their choice | internet |
| Reverse proxy | process | Ends TLS, limits connections and the size of requests, and sets the network address of the client itself | edge |
| API | process | Business rules, accounts, sessions, access checks, limits, security events, and a daily job that deletes what has reached its retention time | server |
| Database | store | Accounts, sessions, tasks, counters of failed attempts | server |
| Backup job | process | One encrypted dump every 6 hours, so that failed dumps are known and repaired before the limit of 24 hours; it reads each dump back before the upload. Gives dumps and the ids of accounts to delete to the Host | server |
| Host | process | The operating system and container service of the server: starts the containers, gives each one only its own secrets, pulls images, sends logs, dumps and ids, installs updates. It alone has the cloud role of the server | server |
| Schema change | process | Changes the tables before a release and ends | server |
| Outside sources | external | Registries of packages and images, and the updates of the operating system | third party |
| Backup store | store | Keeps each dump for 14 days; nobody can change or delete one earlier. The key belongs to the cloud's key service, not to the server; the server can encrypt with it but not decrypt | cloud account |
| Deletion list | store | Internal ids of deleted accounts for 14 days | cloud account |
| Key backup | store | A second copy of the key for the authenticator secrets, in another region | cloud account |
| Log service | store | Security events, the access log and the log of maintainer access, locked for 90 days | cloud account |
| Parameter store | store | One database credential each for the API, the Backup job and schema changes, the key for the authenticator secrets, the key for the hashes of usernames in counters | cloud account |
| Infrastructure state | store | The state of Terraform, which can hold secrets; encrypted, private, with earlier versions | cloud account |
| Monitor | process | Asks `/health` every minute from outside; looks at dumps, disk, updates, log events, releases, DNS and the certificate | cloud account |
| Image registry | store | Images of reviewed commits for the API, and checked copies of the images of the proxy, the database and the Backup job, addressed by digest | cloud account |
| Certificate authority | external | Issues the public certificate | third party |
| DNS | external | Gives the address of the service, and names the only certificate authority that may issue for it | third party |
| Restore check | process | Loads the newest dump every week outside the server, counts the rows, and is deleted again | cloud account |
| Pipeline | process | Tests, scans, builds and deploys a reviewed commit; scans all images and packages every week and proposes newer ones | build service |
| Maintainer | external | Repairs the server, restores a backup, creates the keys, and applies Terraform from a reviewed commit | maintainers |

## Data flows

| ID | From | To | Data | Protection |
|---|---|---|---|---|
| DF-001 | Person | Reverse proxy | Username, password, codes, session token in a header, tasks | TLS 1.2 or later; plain HTTP is refused; connection and size limits |
| DF-002 | Monitor | Reverse proxy | `GET /health`, without personal data | TLS 1.2 or later; compares the certificate with the expected one |
| DF-003 | Reverse proxy | Certificate authority | Host name and public key | TLS; the proof of the name runs over TLS too, so no plain HTTP is needed; the private key stays on the server |
| DF-004 | Reverse proxy | API | The requests of DF-001 and DF-002, and the network address that the proxy saw | TLS with a check of the certificate; a private container network that only these two share; the API port is not published; the proxy replaces any address that the client sent |
| DF-005 | API | Database | Accounts, sessions, tasks, counters, ids to delete | TLS with a check of the certificate; a role that reads and writes rows but cannot change the schema; values only as parameters |
| DF-006 | Backup job | Database | Full dump; ids to delete and the mark that they are copied | TLS with a check of the certificate; a role that only reads, and writes only this mark |
| DF-007 | Host | Backup store | Encrypted dump | TLS; the server may add a dump, but not read, replace or delete one |
| DF-008 | Host | Deletion list | Internal ids of accounts that are marked for deletion, every minute | TLS; the server may add entries, but not read, replace or delete one |
| DF-009 | Host | Log service | Security events, sign of life and access log | TLS; the server may only add events |
| DF-010 | Parameter store | Host | Credentials and keys, at the start | TLS; the role of the server reads only the parameters of this app |
| DF-011 | Host | API | The credential and the two keys of the API | Files in memory that only the API can read |
| DF-012 | Host | Backup job | Its database credential | Files in memory that only this process can read |
| DF-013 | API | Host | Security events without passwords, codes, tokens and task titles; sign of life | Standard output of the container |
| DF-014 | Reverse proxy | Host | Access log without the query | Standard output of the container |
| DF-015 | Pipeline | Image registry | New image | TLS; an identity only for this, which lives for minutes and which only the build on `main` gets; a digest cannot be replaced |
| DF-016 | Image registry | Host | Images of API, proxy, Database and Backup job | TLS; the server may only read, and takes the digests that the release names |
| DF-017 | Pipeline | Host | Command to start one release; a schema change runs first, in a container of its own with its own database role | The cloud's command service; a second identity that only the approved deployment job gets 30 minutes after the report, and that can start only this command |
| DF-018 | Maintainer | Host | Commands on the server, also for the Database and a restore | The cloud's session service with a personal account and a passkey; each session is logged in the Log service; no port for remote access is open |
| DF-019 | Maintainer | Key backup | The key for the authenticator secrets: written when it is created or changed, read for a restore | TLS; personal account with a passkey; logged; a role of its own that cannot read the Backup store |
| DF-020 | Maintainer | Backup store | Command that loads a dump on the new server | TLS; personal account with a passkey; logged; a role only for restores that cannot read the Key backup; the dump is never on the computer of the maintainer |
| DF-021 | Maintainer | Deletion list | The ids, for a restore | The same as DF-020 |
| DF-022 | Maintainer | Infrastructure state | State and settings of the cloud account | TLS; personal account with a passkey; logged; only from a reviewed commit |
| DF-023 | Maintainer | Log service | Record of each session and of each change of the cloud account, written by the cloud itself | Cannot be switched off without a change that is itself recorded |
| DF-024 | Maintainer | DNS | Address of the service and the entry for certificate authorities | TLS; personal account with a passkey; logged |
| DF-025 | Maintainer | Pipeline | Reviewed commits and the approval of a deployment | TLS; personal account with a passkey; logged by the source-code service |
| DF-026 | Monitor | Backup store | Time and size of the dumps | TLS; a role that lists dumps but cannot read one |
| DF-027 | Monitor | Host | Free disk space, missing updates and started releases | The cloud's management service; a role that only reads |
| DF-028 | Monitor | Log service | Time of the newest event, and the number of events of each kind | TLS; a role that cannot read events |
| DF-029 | Monitor | DNS | The public entries | Public data; compared with the expected values |
| DF-030 | Monitor | Maintainer | "Not reachable", "no good dump", "disk nearly full", "update too old", "no log events", "release waits", "many failed sign-ins", "maintainer access", "key will be deleted" or "address or certificate changed", and a sign of life every day, without personal data | The cloud's message service |
| DF-031 | Restore check | Backup store | The newest dump, once a week | TLS; a role that only reads dumps; the place has no way to the internet and is deleted after the check |
| DF-032 | Restore check | Monitor | Result and number of rows | The cloud's own metrics |
| DF-033 | Backup job | Host | Dump, and ids of accounts to delete | A folder that only these two can read; the dump is encrypted before it leaves the server |
| DF-034 | Maintainer | Parameter store | New credentials and keys, created by a tool and never part of Terraform | TLS; personal account with a passkey; logged |
| DF-035 | Host | Schema change | Its database credential | Files in memory that only this process can read |
| DF-036 | Schema change | Database | Changes of the tables | TLS with a check of the certificate; a role that only this process gets |
| DF-037 | Outside sources | Pipeline | Packages and images | TLS; checksum or digest from the repository |
| DF-038 | Outside sources | Host | Updates of the operating system | Signature of the publisher |
| DF-039 | Pipeline | Maintainer | "A fix is older than its time", without details | The message service of the source-code service |

## Requirement coverage

| Requirement | Met by |
|---|---|
| NFR-001 | Database: an index on owner, creation time and id, so a page never reads the whole list. API: at most 50 tasks for each answer |
| NFR-002 | Maintainer: DF-019, DF-020 and DF-021. Backup job, Backup store, Deletion list and Key backup; the Restore check; the restore runbook names the order of the steps ([ADR 0001](adr/0001-one-server-with-the-database-on-it.md)) |
| NFR-003 | Monitor; containers that start again by themselves; `/health` asks the Database |
| SEC-001 | API: one data layer, the only code that talks to the Database, with parameters in every query |
| SEC-002 | API: each route names its structure, and a request without one is refused before the business rules |
| SEC-003 | API: counters for requests in memory; counters for registrations in the Database, which survive a restart; a count of tasks in the same transaction as the insert; a fixed number of password calculations at the same time. Reverse proxy: size of the body. Monitor: a message when the disk is 80 % full |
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
| SEC-016 | Database: three roles, for the API, the Backup job and schema changes. Parameter store: the secrets. Host: gives each container only its own, and blocks the cloud role and outside addresses for all of them. Infrastructure state: encrypted and private |
| SEC-017 | API: reads the token only from the header; unknown query fields are refused. Reverse proxy: its access log leaves out the query |
| SEC-018 | Backup store: encryption, no public access, a lock and an expiry of 14 days. Backup job: reads each dump back. Restore check: loads one every week, so that damage on the server is found. Monitor: the messages. API: the daily job for unused accounts |
| SEC-019 | Pipeline: scans on each pull request and every week, updates by pull request, and a message for a late fix. The Host installs security updates of its operating system every night, and the Monitor reports missing ones |
| SEC-020 | API: one logger that takes only named fields |
| SEC-021 | Log service: the role of the server can add events only, and a lock of 90 days holds for everybody. API: a sign of life every 5 minutes. Monitor: the messages, and its own sign of life every day |
| SEC-022 | API: one function writes every answer, and one handler turns an unexpected error into a general message. Reverse proxy: its own errors use fixed JSON texts |
| SEC-023 | API: runs the password calculation against a fixed hash when the username does not exist, and answers with the same text |
| SEC-024 | API: counters for each person in the Database; recovery codes do not count there |
| SEC-025 | Key backup, in another region and with a role of its own. API: each encrypted secret names its key, and the Key backup keeps an earlier key for 14 days after its last use |
| SEC-026 | The restore runbook: load the dump, empty the sessions, delete the accounts of the Deletion list, and only then open the proxy |
| SEC-027 | Pipeline, Maintainer and Monitor: DF-017, DF-018, DF-022, DF-025 and DF-030; the settings of the cloud account and of the source-code service |
| SEC-028 | Pipeline: installs from the lock file without install scripts; the update tool waits 7 days; building and deploying are separate jobs with separate identities |
| SEC-029 | DNS: the entry for certificate authorities. Monitor: DF-002 and DF-029 |

## Notes for the implementation

- The API and the Database run as users without rights on the server, with a read-only file system except for the data of the Database.
- When the Log service cannot be reached, the server keeps events for a limited time and the API goes on.
- The deletion of an account first marks it and ends its sessions, so nobody can use it. The Backup job and the Host copy the id to the Deletion list within a minute, and only then the API deletes the rows. When a step fails, it is tried again. So the list never names an account that stays.
- The disk of the server is encrypted.
- "Reviewed" means a pull request with green checks and a fresh review. There is one maintainer, so no second person approves it.
