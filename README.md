# TripPlanner

TripPlanner is a travel booking proof of concept built as a master's team project (Project 6). One booking buys a flight, a hotel and a car from three independent providers. The booking runs as a saga, with compensation when a step fails.

## Stack

- Backend: NestJS (TypeScript), PostgreSQL
- Frontend: Vue
- Infrastructure: Docker, GitHub Actions

## Repository structure

- `services/`: backend services, one folder per service
- `frontend/`: web application
- `infra/`: infrastructure files
- `docs/`: documentation and ADRs

## How we work

- No direct pushes to `main`
- One branch per task (`feature/`, `fix/`, `chore/`, `docs/`), then a pull request with one approval
