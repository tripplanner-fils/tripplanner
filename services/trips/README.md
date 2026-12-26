# Trips Service

NestJS service that owns trip search, offers, bookings and the booking saga.
It uses its own PostgreSQL database, `trips_db`.

## Run locally

1. Start Postgres from the repo root:
   `docker compose --env-file .env.example up -d postgres`
2. In this folder, copy the settings: `Copy-Item .env.example .env`
3. Install and start:
   `npm install`
   `npm run start:dev`
4. Check: http://localhost:3002/health returns `{"status":"ok","db":"up"}`

## Settings (.env)

| Name | Example | Meaning |
|---|---|---|
| `PORT` | `3002` | Port the API listens on |
| `DATABASE_URL` | `postgres://postgres:local_dev_password@localhost:5432/trips_db` | Connection to `trips_db` |

## Tests

- `npm test`: unit tests, no database needed
- `npm run test:e2e`: starts the app against the real database (Postgres must be running)
