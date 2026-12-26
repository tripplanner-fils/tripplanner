## Docker Local Development Environment

TripPlanner uses Docker Compose to provide a reproducible
local development environment.

### Prerequisites

- Git
- Docker Desktop
- Docker Compose
- GNU Make
- WSL 2 (recommended for Windows users)

### Getting Started

1. Clone the repository.
2. Start Docker Desktop.
3. Open a terminal in the project root.
4. Run `make up`.

For Windows users using Ubuntu through WSL:

`wsl -d Ubuntu -- make up`

### Docker Containers

| Container | Technology | Port |
|---|---|---|
| Frontend | Node.js 24 / Vue | 5173 |
| API Gateway | Node.js 24 / NestJS | 3000 |
| Auth Service | Node.js 24 / NestJS | 3001 |
| Trips Service | Node.js 24 / NestJS | 3002 |
| Flights Service | Node.js 24 / NestJS | 3003 |
| Hotels Service | Node.js 24 / NestJS | 3004 |
| Cars Service | Node.js 24 / NestJS | 3005 |
| Payments Service | Node.js 24 / NestJS | 3006 |
| PostgreSQL | PostgreSQL 17 | 5432 |

Only the frontend, API Gateway and PostgreSQL (5432, local machine only)
ports are exposed to the host machine. PostgreSQL is exposed so services
can be run with `npm run start:dev` during development.

### Available Commands

| Command | Description |
|---|---|
| `make up` | Build and start all containers |
| `make down` | Stop and remove containers |
| `make build` | Build Docker images |
| `make restart` | Restart containers |
| `make logs` | Display container logs |
| `make ps` | Display container status |
| `make config` | Validate Docker Compose configuration |

### Environment Variables

The Makefile uses `.env` when available.
Otherwise, it uses `.env.example`.

The example credentials are intended for local
development only.

### Networking and Persistence

- All containers use the same Docker bridge network.
- PostgreSQL uses a persistent Docker volume.
- Application source directories are mounted into containers.
- Node.js dependencies use separate Docker volumes.
- Services communicate using Docker service names.

### Current Implementation Scope

The infrastructure contains nine independent containers.

Application containers are currently development environments.
The NestJS and Vue applications will be implemented by the
respective development teams.

Application databases, database schemas and HTTP connectivity
will be configured and validated during application development.

## Continuous Integration (CI)

TripPlanner uses GitHub Actions for automated code validation.

The CI pipeline runs on every pull request and on pushes to
the main branch.

### Backend Requirements

Each NestJS service must provide:

- package.json
- package-lock.json
- npm run lint
- npm test
- npm run build
- GET /health endpoint

### Frontend Requirements

The Vue application must provide:

- package.json
- package-lock.json
- npm run lint
- npm run build

### Docker Integration

- Each application must run inside its dedicated container.
- Applications must respect the ports defined in docker-compose.yml.
- Services must communicate using Docker service names.
- Each microservice must access only its own application database.
- Credentials and local .env files must not be committed.

### CI Quality Gate

The pipeline includes:

- Backend linting, unit testing and build.
- Frontend linting and build.
- Docker Compose startup validation.
- PostgreSQL connectivity verification.
- API health checks.

All mandatory CI checks must pass before merging into main.

Application-level checks will be progressively enabled
as the backend and frontend implementations become available.