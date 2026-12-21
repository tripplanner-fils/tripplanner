# TripPlanner – Free-Tier Usage

The online (production) environment runs only on free tiers, with no credit card. This table compares what we use with each limit, so we see a problem before a platform stops a service.

**Owners:** Nastase Maria-Magdalena, Iavorschi Tiberiu (DevOps) update the usage. Tudor Florina-Iuliana (PM) reviews it at every sprint planning, together with `docs/risks.md`.

**Last checked:** 21 December 2026 · **Limits as of:** 8 December 2026 (course pack). Free tiers change often: check each limit on the platform's own page when you update the table.

**Status:** OK (under 70% of the limit) · Watch (70–90%) · Over (above 90%, act now) · Not used yet

## 1. Usage against limits

| Part | Platform | Free limit | Our usage | Status | Needed from | Risk |
|---|---|---|---|---|---|---|
| Frontend | Cloudflare Pages | Free static hosting, preview builds, HTTPS | Not deployed yet | Not used yet | A1 | – |
| Backend services | Render free web services | 750 instance hours a month, 512 MB RAM per instance, sleeps after 15 idle minutes | Not deployed yet | Not used yet | A1 (gateway + 2 services) | R2 |
| PostgreSQL | Aiven free PostgreSQL | 1 GB storage, 1 GB RAM, single node | Not created yet | Not used yet | A1 | R5 |
| Messaging | Aiven free Apache Kafka | About 250 KB/s in and out, retention up to 3 days | Not created yet | Not used yet | A2 | R11 |
| Cache | Aiven free Valkey | 1 GB RAM | Not created yet | Not used yet | A2 | – |
| Search | Aiven free OpenSearch | Single node, up to 4 GB RAM and 20 GB storage | Not created yet | Not used yet | A2 | – |
| Observability | Grafana Cloud free | Metrics, logs and traces with usage limits, 14 day retention | Not created yet | Not used yet | A4 | – |
| Registry and CI | GitHub Container Registry, GitHub Actions | Free for public repositories | Repository is public; no workflow yet | Not used yet | A1 | – |

## 2. Render hours budget

750 hours a month are shared by all our Render services. A month has up to 744 hours, so only **one** service can stay awake all month. Services sleep after 15 idle minutes and use no hours while asleep.

| Plan | Services online | Hours if always awake | Fits in 750? |
|---|---|---|---|
| A1 | Gateway + 2 services | 3 × 744 = 2,232 | Only if they sleep about two thirds of the time |
| Full system | Gateway + 6 services | 7 × 744 = 5,208 | No: keep most services asleep, wake them before demos |

Do not keep services awake with a scheduled ping: it uses the hours we need for demos.

## 3. Do not use

| Platform | Why |
|---|---|
| Render free PostgreSQL | It expires after 30 days |
| Any plan that asks for a card | Course rule: no card. Use the fallback ladder in the course pack and record it in `docs/risks.md` (R3) |
| Load tests or chaos experiments against free hosts | Course rule: run them locally only |

## 4. Fallbacks (only if a default platform fails)

| Part | Fallback | Free limit |
|---|---|---|
| Frontend | Netlify or GitHub Pages | Free static hosting |
| PostgreSQL | Neon free | 1 GB per project |
| Cache | Upstash free Redis | 256 MB, 500K commands a month |
| Whole system | Laptop of a DevOps student with Cloudflare Tunnel | No platform limit; online only while the laptop runs |

## 5. How to update

Once a week, and before every demo:

1. Read the usage on each platform's dashboard: free instance hours on Render, storage and throughput per service on Aiven, builds and requests on Cloudflare Pages, and usage on Grafana Cloud.
2. Update **Our usage**, **Status** and **Last checked** in the tables above.
3. If a row is **Watch** or **Over**, or a platform changed its limits, add or update the risk in `docs/risks.md`.
