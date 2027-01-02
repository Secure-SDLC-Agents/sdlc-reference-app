# 3. Own accounts with a password and an authenticator app

- Status: accepted
- Date: 2027-01-02

## Context

ASVS level 2 asks for a second factor (SEC-006, SEC-007). The owner decided that accounts have a username and no email address. The app is a pilot that should show how the agents check real security code.

## Options

- Own accounts with a password and a one-time code: no other company, no email. We write and test the sign-in ourselves, which is the riskiest code of the app. Somebody who tricks a person into typing a code at a false address can use it at once.
- Passkeys: cannot be used at a false address. They need a browser or a system client, and this app has only an API.
- A sign-in provider: little code of our own. It usually wants an email address, costs money above a limit, and sees who signs in.

## Decision

Own accounts with a password and a one-time code, because the app has no web page for passkeys, and a provider does not fit accounts without email.

## Consequences

- The sign-in needs the strongest tests and a review of its own before each release.
- The primitives come from Node.js or a maintained package. We write no cryptography.
- A person who loses two of the three (password, app, recovery codes) loses the account.
- When the app gets a web page, passkeys need a new record.
