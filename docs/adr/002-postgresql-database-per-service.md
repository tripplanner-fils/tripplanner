# ADR 002 – PostgreSQL with one database per service

- **Status:** Accepted
- **Date:** December 2026
- **Owners:** Tudor Florina-Iuliana (PM), Caraiman Ana (Backend), Nastase Maria-Magdalena and Iavorschi Tiberiu (DevOps)
- **Issues:** #10, #12

## Context

Bookings, reservations, payments and refunds must never be lost, duplicated or half saved. Each microservice must own its data: the instructor checks that no service reads another service's database. The online environment must run on a free tier with no credit card.

## Options

1. **PostgreSQL, one database per service, one PostgreSQL server**: relational, full transactions, free on Aiven and Neon.
2. **One shared PostgreSQL database for all services**: simpler at the start, but services would read each other's tables (a distributed monolith).
3. **MongoDB per service**: flexible documents, but weaker support for the multi-row transactions the saga and the outbox need.

## Decision

We use **PostgreSQL 17**, with **one database per service** (`auth_db`, `trips_db`, `flights_db`, `hotels_db`, `cars_db`, `payments_db`) and **one database user per service** that can only access its own database. Locally, all databases run in one PostgreSQL container; online, they run on the Aiven or Neon free tier.

## Consequences

- Each service is strongly consistent inside its own database; data across services becomes consistent through the saga (eventual consistency).
- The transactional outbox works: a service saves its data and its outgoing event in one transaction.
- Services cannot join tables across databases; they ask other services through APIs or events.
- Schema changes go through migrations, never through `synchronize`.
- One PostgreSQL server is a single point of failure locally and online (free tier, single node); during a network partition PostgreSQL refuses writes rather than guessing (CP).
