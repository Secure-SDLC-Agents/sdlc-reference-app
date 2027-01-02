# 1. Run the API and the database on one server

- Status: proposed
- Date: 2027-01-02

## Context

The app needs 99 % of each month (NFR-003), a restore within 4 hours with at most 24 hours of data lost (NFR-002), and 20 requests per second (NFR-001). It is a pilot with few people, and its cost matters.

## Options

- One server with containers for proxy, API and database: the cheapest and the simplest to understand. We do backups, updates and the restore ourselves, and every update of the server is a short outage.
- One server and a managed database: backups to any minute and updates by the provider, for a second running cost that can be higher than the server itself.
- Containers without a server, a load balancer and a managed database: survives the loss of a machine, for several times the cost.

## Decision

One server with containers, because it meets each target. 99 % allows about 7 hours of outage in a month, and a dump every 6 hours meets the limit of 24 hours even when up to two in a row fail.

## Consequences

- The restore must be tried before the first release and every 3 months. An untested dump does not count.
- What an attacker on the server must not reach is outside it: dumps, deletion list, logs, and the second copy of the key.
- A stricter target, such as 99.9 % or one hour of lost data, needs the second option and a new record.
