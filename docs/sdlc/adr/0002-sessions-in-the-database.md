# 2. Keep sessions in the database, with random tokens

- Status: proposed
- Date: 2027-01-02

## Context

A session must end at once at sign-out, after a change of the password or the app, and when the account is deleted (SEC-011, SEC-012). A person must see their sessions and end each one.

## Options

- Random token, hash in the database: each request reads one more row; ending a session is a delete.
- Signed token (JWT): no read for each request, but ending one early needs a list of ended tokens, which brings the read back, and a signing key to protect.
- Random token in a separate store such as Redis: fast, but one more component to run, secure and restore.

## Decision

Random token with its hash in the database, because every rule about sessions is then one query, and 20 requests per second do not need more.

## Consequences

- When the database is down nobody is signed in. Without it the API has nothing to show anyway.
- The last use is written at most once a minute, so that not every read becomes a write. A session can therefore end up to one minute early.
- After a restore all sessions are deleted (SEC-026).
