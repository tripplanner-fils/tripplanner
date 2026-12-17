# TripPlanner – Design Document

## 1. Overview

TripPlanner books a flight, a hotel and a rental car from three independent providers in one transaction. It is built as **6 microservices behind an API Gateway**, with a Vue frontend. Each service owns its own PostgreSQL database.

**Stack:** NestJS + TypeScript (backend), Vue 3 + TypeScript (frontend), PostgreSQL 17, Docker Compose locally, GitHub Actions for CI. Kafka, Valkey and OpenSearch are added in Assignment 2.

## 2. Services and data ownership

Services are split by **business capability**: each one owns one part of the business and the data for it. No service reads another service's database; they talk only through APIs (and events from Assignment 2).

| Service | Owns (business) | Owns (data) – database |
|---|---|---|
| **API Gateway** | Single entry point for the frontend, routing, CORS, token check | – |
| **Auth** | Users, login, register, JWT tokens, roles (USER, ADMIN) | users – `auth_db` |
| **Trips** | Trip search, combined offers, bookings, the booking and cancellation saga | searches, packages, bookings, booking steps, cancellations – `trips_db` |
| **Flights** | Flight provider stub: flight offers and reservations | flight offers, flight reservations – `flights_db` |
| **Hotels** | Hotel provider stub: hotel offers and reservations | hotel offers, hotel reservations – `hotels_db` |
| **Cars** | Car rental provider stub: car offers and reservations | car offers, car reservations – `cars_db` |
| **Payments** | Charging and refunding money (simulated) | payments, refunds – `payments_db` |

**Why these boundaries**
- Flights, hotels and cars are **separate providers** in the business, so each is a separate service that can be slow or fail on its own.
- **Trips** is the only service that knows about a whole trip, so it coordinates the saga (orchestration).
- **Payments** is separate so money logic is isolated and easy to audit.
- **Auth** is separate so every service trusts the same token without sharing a user table.

## 3. Architecture diagram

Solid arrow = synchronous REST call · Dotted arrow = asynchronous event · Plain line = database connection · Dashed box = planned for Assignment 2

```mermaid
flowchart TB
    FE["Frontend<br/>Vue 3"] --> GW["API Gateway"]
    GW --> AUTH["Auth Service"]
    GW --> TRIPS["Trips Service<br/>Search + Saga Orchestrator"]
    TRIPS --> FLIGHTS["Flights Service"]
    TRIPS --> HOTELS["Hotels Service"]
    TRIPS --> CARS["Cars Service"]
    TRIPS --> PAYMENTS["Payments Service"]

    AUTH --- AUTH_DB[("auth_db")]
    TRIPS --- TRIPS_DB[("trips_db")]
    FLIGHTS --- FLIGHTS_DB[("flights_db")]
    HOTELS --- HOTELS_DB[("hotels_db")]
    CARS --- CARS_DB[("cars_db")]
    PAYMENTS --- PAYMENTS_DB[("payments_db")]

    subgraph A2["Planned – Assignment 2"]
        KAFKA[["Kafka"]]
        VALKEY[("Valkey cache")]
        OS[("OpenSearch")]
    end
    TRIPS -.->|"booking events"| KAFKA
    TRIPS --- VALKEY
    TRIPS --- OS
    style A2 stroke-dasharray:5 5
```

The detailed network diagram is in `docs/architecture/network-diagram.md`.

## 4. Sequence diagram – Search a trip

Trips asks the three providers **in parallel**, each with a timeout. If one provider fails or is too slow, the search still returns the offers from the others and is marked as partial.

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant GW as API Gateway
    participant T as Trips
    participant F as Flights
    participant H as Hotels
    participant C as Cars

    U->>FE: Enter destination, dates, travellers
    FE->>GW: POST /searches
    GW->>T: POST /searches
    T->>T: Validate and save search
    par Ask providers in parallel (timeout each)
        T->>F: GET /offers
        F-->>T: Flight offers
    and
        T->>H: GET /offers
        H-->>T: Hotel offers
    and
        T->>C: GET /offers
        C-->>T: Car offers
    end
    T->>T: Combine into packages, save, set expiry
    alt All providers answered
        T-->>GW: 200 packages (status COMPLETED)
    else A provider failed or timed out
        T-->>GW: 200 packages found (status PARTIAL)
    end
    GW-->>FE: Packages
    FE-->>U: Combined offers sorted by price
```

## 5. Sequence diagram – Book a trip (draft)

Trips runs the booking as a **saga**: each step is saved, the frontend follows the steps live, and if a step fails, the steps already done are undone in reverse order.

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant GW as API Gateway
    participant T as Trips
    participant F as Flights
    participant H as Hotels
    participant C as Cars
    participant P as Payments

    U->>FE: Click "Book"
    FE->>GW: POST /bookings (token, idempotency key)
    GW->>GW: Check token
    GW->>T: POST /bookings
    T->>T: Create booking PENDING
    T-->>FE: 202 bookingId
    FE->>GW: Open live status (SSE)

    T->>F: Reserve flight
    F-->>T: Reserved
    T->>H: Reserve hotel
    H-->>T: Reserved
    T->>C: Reserve car
    C-->>T: Reserved
    T->>P: Charge payment
    alt Payment succeeds
        P-->>T: Charged
        T->>T: Booking CONFIRMED
        T-->>FE: Status: confirmed + itinerary
    else Any step fails
        P-->>T: Failed
        T->>C: Release car
        T->>H: Release hotel
        T->>F: Release flight
        T->>T: Booking FAILED
        T-->>FE: Status: failed, steps undone
    end
    Note over T,FE: Each step result is pushed to the frontend as it happens
```

## 6. Sequence diagram – Cancel a trip (draft)

Cancellation runs in **reverse order** (car, hotel, flight), then the refund is issued for the amount paid minus the cancellation fees.

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant GW as API Gateway
    participant T as Trips
    participant F as Flights
    participant H as Hotels
    participant C as Cars
    participant P as Payments

    U->>FE: Click "Cancel trip"
    FE->>GW: GET /bookings/{id}/cancellation-quote
    GW->>T: Get quote
    T-->>FE: Fees and refund amount
    U->>FE: Confirm cancellation
    FE->>GW: POST /bookings/{id}/cancel (token)
    GW->>T: Cancel booking
    T->>T: Check owner and status CONFIRMED, set CANCELLING
    T-->>FE: 202 accepted, follow live status

    T->>C: Cancel car
    C-->>T: Cancelled (fee)
    T->>H: Cancel hotel
    H-->>T: Cancelled (fee)
    T->>F: Cancel flight
    F-->>T: Cancelled (fee)
    T->>P: Refund (paid minus fees)
    alt Refund succeeds
        P-->>T: Refunded
        T->>T: Booking CANCELLED
        T-->>FE: Status: cancelled, refund issued
    else A provider or the refund fails
        T->>T: Retry, then mark PARTIALLY_COMPLETED for manual check
        T-->>FE: Status: cancellation needs attention
    end
```

## 7. Key decisions

| Decision | Choice | Issue |
|---|---|---|
| Backend framework | NestJS + TypeScript | #10 |
| Database | PostgreSQL 17, one database per service | #10 |
| Frontend framework | Vue 3 + TypeScript | #11 |
| DevOps stack and hosting | Docker Compose, GitHub Actions, Render, Aiven, Cloudflare Pages | #12 |
| QA strategy | Jest, Supertest, Vitest, Playwright; scope grows per assignment | #13 |
| Saga style | Orchestration by the Trips service (to be written as an ADR in Assignment 2) | – |
