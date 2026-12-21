# TripPlanner – Risk List

Reviewed at every sprint planning by the PM with the role owners. Last review: 21 December 2026.

**Scale:** Likelihood and Impact are Low / Medium / High. **Status:** Open, Watching, Closed.

| ID | Risk | Likelihood | Impact | Owner | Mitigation | Status |
|---|---|---|---|---|---|---|
| R1 | Setup took 2 sprints, so less time is left for the Assignment 1 features | High | High | Tudor Florina-Iuliana (PM) | Sprint 3 holds only what the A1 acceptance checks need; PoC flows wait until the main flow works | Open |
| R2 | Render free tier gives 750 instance hours a month, not enough for 7 services awake all month; services sleep after 15 idle minutes | High | Medium | Nastase Maria-Magdalena, Iavorschi Tiberiu (DevOps) | Only the gateway and 2 services online in A1; documented warm-up and restart in under 15 minutes; usage table checked weekly | Open |
| R3 | A free platform asks for a card or changes its limits | Medium | High | Nastase Maria-Magdalena, Iavorschi Tiberiu (DevOps) | Follow the fallback ladder in the course pack (Cloudflare Tunnel from a laptop); never add a card; document what was tried | Watching |
| R4 | Services use different tools (Vitest or Jest, oxlint or ESLint), so tests and CI differ per service | Medium | Medium | Gheorghe Vlad Gabriel (Tech Lead) | Decide once, update #13 and #14, write an ADR, and use the trips service as the template for the other services | Open |
| R5 | Services connect as the Postgres admin user, so the "no service reads another's database" check fails | High | High | Caraiman Ana (Backend) | One database user per service, with access only to its own database | Open |
| R6 | The service containers still run a placeholder, so `make up` does not run the real apps | High | High | Nastase Maria-Magdalena, Iavorschi Tiberiu (DevOps) | Ticket to build and start each NestJS service in Docker, with `DATABASE_URL` pointing to the `postgres` host | Open |
| R7 | CI does not run on pull requests yet, so broken code can be merged | Medium | High | Nastase Maria-Magdalena, Iavorschi Tiberiu (DevOps) | Run the pipeline on every pull request and make it a required check on `main` | Open |
| R8 | Pull requests wait for review, since the Tech Lead approves all developer pull requests | Medium | Medium | Tudor Florina-Iuliana (PM) | Review within 24 hours; the backend and frontend developers approve junior pull requests; keep pull requests small | Watching |
| R9 | The 6 services are connected late, and problems appear only at the end | Medium | High | Gheorghe Vlad Gabriel (Tech Lead) | Build the search flow end to end first (gateway, trips and the providers); contract tests from OpenAPI files | Open |
| R10 | Juniors are new to NestJS and Vue and need more time | Medium | Medium | Caraiman Ana (Backend), Cretu Vlad (Frontend) | Pair programming on the first tickets; small, well-described tickets | Watching |
| R11 | Aiven free Kafka allows about 250 KB/s and 3 days of retention (Assignment 2) | Medium | Medium | Caraiman Ana (Backend) | Small messages (IDs and status), low message rate, compaction where it fits | Watching |
| R12 | The online demo fails because services are asleep or a free service is down | Medium | High | Nastase Maria-Magdalena, Iavorschi Tiberiu (DevOps) | Wake the services before the demo; show the local environment as a backup; keep a recorded run | Watching |
| R13 | The PoC flows (login, my trips, admin view) take time away from the 3 main flows | Medium | Medium | Tudor Florina-Iuliana (PM) | PoC flows get minimal screens and basic validation only, and are planned after the main flows work | Watching |

## How the list is used

- New risks are added by anyone in the team; the PM sets the owner with the team.
- Each review updates the status and adds new risks; a risk is closed only when its mitigation is done and checked.
- High likelihood and high impact risks (R1, R5, R6) are discussed first at every planning.
