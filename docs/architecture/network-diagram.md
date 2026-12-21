# TripPlanner – Network Diagram (DevOps)

Local environment: all containers run in one Docker network. Each microservice owns its own database (no shared tables).

**Legend**

| Line | Meaning |
|---|---|
| `──▶` solid arrow | Synchronous call (REST) |
| `┄┄▶` dotted arrow | Asynchronous message / event |
| `───` line without arrow | Database connection |
| Dashed box | Planned for Assignment 2 (not built yet) |

```mermaid
flowchart TB
    subgraph Docker["Docker Network – TripPlanner"]
        direction TB

        FE["Frontend<br/>Vue 3"]
        GW["API Gateway<br/>NestJS"]

        AUTH["Auth Service<br/>Login / Register / JWT"]
        TRIPS["Trips Service<br/>Search + Saga Orchestrator"]

        FLIGHTS["Flights Service<br/>(provider stub)"]
        HOTELS["Hotels Service<br/>(provider stub)"]
        CARS["Cars Service<br/>(provider stub)"]
        PAYMENTS["Payments Service"]

        subgraph PG["PostgreSQL Container"]
            direction LR
            AUTH_DB[("auth_db")]
            TRIPS_DB[("trips_db")]
            FLIGHTS_DB[("flights_db")]
            HOTELS_DB[("hotels_db")]
            CARS_DB[("cars_db")]
            PAYMENTS_DB[("payments_db")]
        end

        subgraph A2["Planned – Assignment 2"]
            direction LR
            KAFKA[["Kafka<br/>booking events"]]
            VALKEY[("Valkey<br/>offer cache")]
            OS[("OpenSearch<br/>offer search")]
        end

        %% Synchronous calls (REST)
        FE --> GW
        GW --> AUTH
        GW --> TRIPS
        TRIPS --> FLIGHTS
        TRIPS --> HOTELS
        TRIPS --> CARS
        TRIPS --> PAYMENTS

        %% Database connections (each service owns its database)
        AUTH --- AUTH_DB
        TRIPS --- TRIPS_DB
        FLIGHTS --- FLIGHTS_DB
        HOTELS --- HOTELS_DB
        CARS --- CARS_DB
        PAYMENTS --- PAYMENTS_DB

        %% Asynchronous messaging (Assignment 2)
        TRIPS -.->|"booking step events"| KAFKA
        PAYMENTS -.->|"payment events"| KAFKA
        KAFKA -.->|"status updates"| TRIPS

        %% Cache and search (Assignment 2)
        TRIPS --- VALKEY
        TRIPS --- OS
    end

    classDef frontend fill:#E3EBFA,stroke:#3B82F6,color:#111827,stroke-width:2px
    classDef gateway fill:#E5E7EB,stroke:#64748B,color:#111827,stroke-width:2px
    classDef auth fill:#F7EBDD,stroke:#D97706,color:#111827,stroke-width:2px
    classDef service fill:#EDE9F8,stroke:#8B5CF6,color:#111827,stroke-width:2px
    classDef database fill:#C7E5E1,stroke:#0D9488,color:#111827
    classDef planned fill:#FFFFFF,stroke:#94A3B8,color:#475569,stroke-dasharray:5 5

    class FE frontend
    class GW gateway
    class AUTH auth
    class TRIPS,FLIGHTS,HOTELS,CARS,PAYMENTS service
    class AUTH_DB,TRIPS_DB,FLIGHTS_DB,HOTELS_DB,CARS_DB,PAYMENTS_DB database
    class KAFKA,VALKEY,OS planned

    style Docker fill:#FAFAFA,stroke:#94A3B8,stroke-width:2px,stroke-dasharray:8 5,color:#111827
    style PG fill:#E7F3F1,stroke:#0D9488,stroke-width:2px,color:#111827
    style A2 fill:#F8FAFC,stroke:#94A3B8,stroke-width:2px,stroke-dasharray:5 5,color:#475569
```

## Services

| Service | Responsibility | Database |
|---|---|---|
| API Gateway | Single entry point for the frontend, routing, CORS | – |
| Auth Service | Login, register, JWT tokens | auth_db |
| Trips Service | Trip search, combined offers, booking and cancellation saga | trips_db |
| Flights Service | Flight provider stub | flights_db |
| Hotels Service | Hotel provider stub | hotels_db |
| Cars Service | Car rental provider stub | cars_db |
| Payments Service | Payments and refunds | payments_db |

Online (production), the frontend is hosted on Cloudflare Pages, the services on Render, and the databases on Aiven PostgreSQL.
