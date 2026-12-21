# TripPlanner – System Architecture

## 1. Purpose and scope

This document describes the architecture of the **whole TripPlanner system**, across all five assignments. The detailed design of the three main flows is in `docs/design-document.md`.

The three main flows are built **fully**, with tests, resilience and observability. The other flows are built as a **proof of concept (PoC)**: they work end to end, but with minimal screens, basic validation and no extra hardening.

| Flow | Level | Notes |
|---|---|---|
| Search a trip | Full | Parallel provider calls, cache, search index |
| Book a trip | Full | Saga with compensation, live step-by-step status |
| Cancel a trip | Full | Reverse-order cancellation, refund |
| Register and log in | PoC | Account creation, JWT login, roles USER and ADMIN |
| My trips and itinerary | PoC | List of the user's bookings and the itinerary of one booking |
| Admin bookings view | PoC | Read-only list of all bookings, filter by failed status |
| Provider offer management | PoC | Seed data only, no admin screen to edit offers |

## 2. System context

```mermaid
flowchart LR
    TRAV(["Traveller"])
    ADMIN(["Administrator"])
    TP["TripPlanner"]
    FP["Flight provider<br/>(stub)"]
    HP["Hotel provider<br/>(stub)"]
    CP["Car rental provider<br/>(stub)"]
    PAY["Payment gateway<br/>(simulated)"]

    TRAV -->|"search, book, cancel"| TP
    ADMIN -->|"check bookings"| TP
    TP --> FP
    TP --> HP
    TP --> CP
    TP --> PAY
```

The providers and the payment gateway are written by the team as stubs inside TripPlanner, but they are designed as if they were external systems: they can be slow, fail or time out.

## 3. Containers (full system)

```mermaid
flowchart TB
    FE["Frontend<br/>Vue 3"] --> GW["API Gateway<br/>NestJS"]
    GW --> AUTH["Auth Service"]
    GW --> TRIPS["Trips Service<br/>search, saga, read model"]

    TRIPS --> FLIGHTS["Flights Service"]
    TRIPS --> HOTELS["Hotels Service"]
    TRIPS --> CARS["Cars Service"]
    TRIPS --> PAYMENTS["Payments Service"]

    subgraph DATA["Data"]
        PG[("PostgreSQL<br/>6 databases")]
        VALKEY[("Valkey<br/>cache")]
        OS[("OpenSearch<br/>offer index")]
    end

    KAFKA[["Kafka<br/>commands and events"]]

    AUTH --- PG
    TRIPS --- PG
    FLIGHTS --- PG
    HOTELS --- PG
    CARS --- PG
    PAYMENTS --- PG
    TRIPS --- VALKEY
    TRIPS --- OS

    TRIPS -.-> KAFKA
    KAFKA -.-> FLIGHTS
    KAFKA -.-> HOTELS
    KAFKA -.-> CARS
    KAFKA -.-> PAYMENTS

    OTEL["OpenTelemetry Collector"] --> OBS["Prometheus, Loki, Tempo,<br/>Grafana"]
```

Solid arrow = synchronous REST · Dotted arrow = asynchronous message · Plain line = data store. Every service sends metrics, logs and traces to the OpenTelemetry Collector (lines left out for readability).

## 4. Services

| Service | Responsibility | Main API | Publishes | Consumes | Database |
|---|---|---|---|---|---|
| API Gateway | Entry point, routing, CORS, token check, rate limiting, live status (SSE) to the browser | `/api/*` | – | `booking.status` | – |
| Auth | Register, login, JWT, roles | `/auth/register`, `/auth/login` | – | – | `auth_db` |
| Trips | Search, combined offers, booking and cancellation saga, "my trips" read model | `/searches`, `/bookings`, `/bookings/{id}/cancel` | `booking.commands`, `booking.status` | `booking.replies`, `offers.events` | `trips_db` |
| Flights | Flight offers, reservations, cancellations | `/offers` | `booking.replies`, `offers.events` | `booking.commands` | `flights_db` |
| Hotels | Hotel offers, reservations, cancellations | `/offers` | `booking.replies`, `offers.events` | `booking.commands` | `hotels_db` |
| Cars | Car offers, reservations, cancellations | `/offers` | `booking.replies`, `offers.events` | `booking.commands` | `cars_db` |
| Payments | Charge, void, refund (simulated) | – | `booking.replies` | `booking.commands` | `payments_db` |

Rules for every service: own database (no shared tables), OpenAPI file, `/health` (liveness) and `/ready` (readiness), JSON logs with correlation and trace id, timeout on every outgoing call, configuration from environment variables.

## 5. Communication

**Synchronous (REST)**: the browser talks only to the gateway. Search calls the providers directly over REST in parallel, because the user is waiting for the answer.

**Asynchronous (Kafka, from Assignment 2)**: booking and cancellation run as messages, so a slow or restarted service does not lose a step.

| Topic | Key | Producer | Consumers | Content |
|---|---|---|---|---|
| `booking.commands` | bookingId | Trips | Flights, Hotels, Cars, Payments | Reserve, release, cancel, charge, refund |
| `booking.replies` | bookingId | Flights, Hotels, Cars, Payments | Trips | Step result: succeeded or failed |
| `booking.status` | bookingId | Trips | Gateway | Step and final status for the live screen |
| `offers.events` | offerId | Flights, Hotels, Cars | Trips (search indexer) | New or changed offers |

Keying by bookingId keeps all messages of one booking in order. Messages are small (IDs and status), to stay inside the Aiven free tier limit of about 250 KB/s.

## 6. Booking saga with messaging

```mermaid
sequenceDiagram
    participant T as Trips (orchestrator)
    participant K as Kafka
    participant F as Flights
    participant H as Hotels
    participant C as Cars
    participant P as Payments

    T->>T: Save booking + command in one transaction (outbox)
    T->>K: booking.commands: reserve flight
    K->>F: reserve flight
    F->>K: booking.replies: flight reserved
    K->>T: flight reserved
    T->>K: reserve hotel, then reserve car
    K->>H: reserve hotel
    K->>C: reserve car
    H->>K: hotel reserved
    C->>K: car reserved
    K->>T: hotel and car reserved
    T->>K: charge payment
    K->>P: charge
    alt Payment succeeds
        P->>K: charged
        K->>T: charged
        T->>K: booking.status: CONFIRMED
    else A step fails or times out
        P->>K: failed
        K->>T: failed
        T->>K: release car, hotel, flight (reverse order)
        T->>K: booking.status: FAILED
    end
```

## 7. Data consistency

Consistency per data item, the behaviour of every call on timeout, duplicate and partial failure, and the CAP choice of each store are in `docs/failure-analysis.md`.

In short: each service is strongly consistent inside its own database; a whole trip across services is eventually consistent through the saga; messages are delivered at least once, written through a transactional outbox and processed by idempotent consumers (inbox table), with retries, backoff and a dead letter topic.

## 8. Caching and search

- **Cache (Valkey):** provider search results per destination and dates, TTL of a few minutes with random jitter. When the cache is empty, only one request goes to the providers and the others wait for it (stampede protection). The hit ratio is reported.
- **Search (OpenSearch):** an index of offers across all providers, with an explicit mapping (destination as keyword, names as text), filters and facets (price range, provider, rating), `search_after` pagination, and reindexing through an alias with no downtime.

## 9. Security

- **Login:** the Auth service issues a signed JWT with the user's roles (USER, ADMIN). In Assignment 5 this can move to OpenID Connect (Keycloak locally); to be decided in an ADR.
- **Gateway:** checks the token's signature, issuer, audience and expiry on every protected route. Search is public; booking, cancelling and "my trips" need a login; the admin view needs the ADMIN role.
- **Services:** check that a user can only read or change their own bookings (object-level authorization). Service-to-service calls are authenticated.
- **Frontend:** login with the authorization code flow, tokens kept in memory (not in local storage), strict Content Security Policy.
- **Pipeline:** secret scanning, code scanning, image scanning; critical findings block the merge.

## 10. Deployment

```mermaid
flowchart LR
    DEV["Developer"] -->|"pull request"| GH["GitHub"]
    GH --> CI["GitHub Actions<br/>test, build, scan"]
    CI --> GHCR["GitHub Container<br/>Registry"]

    subgraph LOCAL["Local: dev and stage"]
        KIND["kind cluster<br/>(Compose in A1-A2)"]
        ARGO["Argo CD"]
    end
    CI -->|"update image tag"| CFG["Config repository"]
    CFG --> ARGO --> KIND
    GHCR --> KIND

    subgraph ONLINE["Online: production (free tiers)"]
        CF["Cloudflare Pages<br/>frontend"]
        RENDER["Render<br/>services"]
        AIVEN["Aiven<br/>PostgreSQL, Kafka,<br/>Valkey, OpenSearch"]
        GRAF["Grafana Cloud"]
    end
    CI -->|"merge to main"| CF
    CI -->|"merge to main"| RENDER
    RENDER --- AIVEN
    RENDER -.-> GRAF
```

- **Local** is the main environment: Docker Compose in Assignments 1–2, then a kind cluster managed by Argo CD from a configuration repository. Heavy tests, chaos and load tests run only here.
- **Online** proves the system runs outside a laptop. Free services sleep when idle, so there is a documented restart in under 15 minutes. Not all services have to be online at once.

## 11. Observability and resilience

- **Signals:** OpenTelemetry in every service: RED metrics per endpoint, JSON logs, traces across services and Kafka (trace id in message headers). Browser errors and timings are linked to the backend trace.
- **SLOs:** availability of the booking flow and 95th percentile latency of search, with error budgets and burn-rate alerts. Every alert has a runbook.
- **Resilience:** timeouts everywhere, retries with backoff only for safe calls, a circuit breaker per provider, a concurrency limit, rate limiting, and cached or partial results when a provider is down.
- **Chaos (local only):** a provider made slow or returning errors (Toxiproxy), a killed pod, Kafka stopped for two minutes.
- **Load test (local only):** 200 parallel trip bookings with k6, reporting throughput, p50/p95/p99 latency and errors.

## 12. Cancel a trip

```mermaid
sequenceDiagram
    actor U as Traveller
    participant FE as Frontend
    participant T as Trips
    participant C as Cars
    participant H as Hotels
    participant F as Flights
    participant P as Payments

    U->>FE: Cancel trip
    FE->>T: GET cancellation quote
    T-->>FE: Fees and refund amount
    U->>FE: Confirm
    FE->>T: POST /bookings/{id}/cancel
    T->>T: Check owner and CONFIRMED status
    T->>C: Cancel car
    T->>H: Cancel hotel
    T->>F: Cancel flight
    T->>P: Refund (paid minus fees)
    alt All succeed
        T-->>FE: CANCELLED, refund issued
    else A step keeps failing
        T-->>FE: PARTIALLY_COMPLETED, flagged for admin
    end
```

## 13. PoC flows

**Register and log in**

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant GW as API Gateway
    participant A as Auth

    U->>FE: Email and password
    FE->>GW: POST /auth/login
    GW->>A: Check credentials
    A-->>GW: JWT (roles)
    GW-->>FE: JWT
    FE->>FE: Keep token in memory
```

- **My trips and itinerary:** Trips returns the user's bookings from its read model; the itinerary shows flight, hotel and car with provider references.
- **Admin bookings view:** Trips returns all bookings to users with the ADMIN role, with a filter for failed or partially cancelled bookings. Read-only.

## 14. Roadmap

| Assignment | What is added to the architecture |
|---|---|
| A1 | 6 services + gateway, own databases, REST, Docker Compose, CI, first online deployment |
| A2 | Kafka saga with outbox and inbox, read model, Valkey cache, OpenSearch index |
| A3 | Kubernetes (kind), Helm, Argo CD, configuration repository, two environments |
| A4 | OpenTelemetry, dashboards, SLOs and alerts, resilience patterns, chaos experiments |
| A5 | OpenID Connect login, pipeline security gates, hardened cluster, load test, cost model |
