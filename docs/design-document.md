# TripPlanner – Design Document

## 1. Overview

TripPlanner lets a traveller book **a flight, a hotel and a rental car** from three independent providers in one transaction, with one payment. The system is built as **6 microservices behind an API Gateway**, with a Vue frontend. Each service owns its own PostgreSQL database.

**Stack:** NestJS + TypeScript, Vue 3 + TypeScript, PostgreSQL 17, Docker Compose, GitHub Actions. Kafka, Valkey and OpenSearch are added in Assignment 2. The full-system view is in `docs/system-architecture.md`.

## 2. Business capabilities

| Capability | What the business needs |
|---|---|
| Identity | Know who the traveller is and what they may do |
| Trip search | Find combined flight + hotel + car offers for a destination and dates |
| Trip booking | Reserve all three and take one payment, or nothing at all |
| Trip cancellation | Cancel a confirmed trip and refund the amount minus fees |
| Flight supply | Offer, reserve and cancel flights |
| Hotel supply | Offer, reserve and cancel hotel rooms |
| Car supply | Offer, reserve and cancel rental cars |
| Payments | Charge, void and refund money |

## 3. Service boundaries

Each service is one **bounded context**: it owns one capability and the data for it. No service reads another service's database; they talk only through APIs (and events from Assignment 2).

| Service | Capability | Owns (data) | Database |
|---|---|---|---|
| API Gateway | Entry point (no business logic) | – | – |
| Auth | Identity | Users, credentials, roles | `auth_db` |
| Trips | Search, booking, cancellation | Searches, combined offers, bookings, booking steps, cancellations | `trips_db` |
| Flights | Flight supply | Flight offers, flight reservations | `flights_db` |
| Hotels | Hotel supply | Hotel offers, hotel reservations | `hotels_db` |
| Cars | Car supply | Car offers, car reservations | `cars_db` |
| Payments | Payments | Payments, refunds | `payments_db` |

**Reasoning**
- **Flights, hotels and cars are separate** because in the business they are separate providers, each with its own data, rules and failures. One being slow must not stop the others.
- **Trips is the only service that knows a whole trip**, so it owns the booking and coordinates the steps (saga orchestrator). The providers know only their own reservation.
- **Payments is separate** so that money is handled in one place with its own idempotency and audit trail.
- **Auth is separate** so every service trusts the same token without sharing a user table.
- Boundaries follow **business capabilities, not technical layers**: there is no shared "database service" or "validation service".

## 4. Context diagram

```mermaid
flowchart LR
    TRAV(["Traveller"]) -->|"search, book, cancel"| TP["TripPlanner"]
    ADMIN(["Administrator"]) -->|"check bookings"| TP
    TP --> FP["Flight provider (stub)"]
    TP --> HP["Hotel provider (stub)"]
    TP --> CP["Car rental provider (stub)"]
    TP --> PAY["Payment gateway (simulated)"]
```

## 5. Container diagram

```mermaid
flowchart TB
    FE["Frontend<br/>Vue 3"] --> GW["API Gateway"]
    GW --> AUTH["Auth"]
    GW --> TRIPS["Trips<br/>saga orchestrator"]
    TRIPS --> FLIGHTS["Flights"]
    TRIPS --> HOTELS["Hotels"]
    TRIPS --> CARS["Cars"]
    TRIPS --> PAYMENTS["Payments"]
    AUTH --- D1[("auth_db")]
    TRIPS --- D2[("trips_db")]
    FLIGHTS --- D3[("flights_db")]
    HOTELS --- D4[("hotels_db")]
    CARS --- D5[("cars_db")]
    PAYMENTS --- D6[("payments_db")]
    TRIPS -.->|"booking events (A2)"| K[["Kafka"]]
```

Solid arrow = synchronous REST · Dotted arrow = asynchronous message · Plain line = database connection.

## 6. Main flow – search and book a trip

Search calls the three providers **in parallel** with a timeout each. Booking is a **saga**: Trips reserves flight, hotel and car, then charges the payment; if a step fails, the steps already done are undone in reverse order. The frontend follows each step live.

```mermaid
sequenceDiagram
    actor U as Traveller
    participant FE as Frontend
    participant GW as Gateway
    participant T as Trips
    participant F as Flights
    participant H as Hotels
    participant C as Cars
    participant P as Payments

    U->>FE: Search destination and dates
    FE->>GW: POST /searches
    GW->>T: POST /searches
    par Providers in parallel (timeout each)
        T->>F: GET /offers
    and
        T->>H: GET /offers
    and
        T->>C: GET /offers
    end
    T-->>FE: Combined offers (partial if a provider failed)

    U->>FE: Book an offer
    FE->>GW: POST /bookings (token, idempotency key)
    GW->>T: POST /bookings
    T-->>FE: 202 bookingId, follow live status
    T->>F: Reserve flight
    T->>H: Reserve hotel
    T->>C: Reserve car
    T->>P: Charge payment
    alt All steps succeed
        T-->>FE: CONFIRMED + itinerary
    else A step fails
        T->>C: Release car
        T->>H: Release hotel
        T->>F: Release flight
        T-->>FE: FAILED, steps undone
    end
```

The cancellation flow and the full-system diagrams are in `docs/system-architecture.md`. Failure handling for every call is in `docs/failure-analysis.md`.
