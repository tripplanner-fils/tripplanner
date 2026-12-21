# TripPlanner – Scope, User Stories and Definition of Done

## 1. Product scope

TripPlanner lets a user book a whole trip in one go: **a flight, a hotel and a rental car**, from three independent providers, with one payment.

**In scope**
- Search a trip: combined flight + hotel + car offers for a destination and dates
- Book a trip: reserve all three and pay, with live step-by-step status
- Cancel a trip: cancel a confirmed booking and get a refund
- User accounts: register and log in (proof of concept)
- Provider services are stubs written by the team (sample offers, can simulate slow or failing providers)

**Out of scope**
- Real airline, hotel or car rental integrations
- Real payments (the payment service is simulated, no card data is stored)
- Changing a booking after it is confirmed (only full cancellation)
- Mobile app, multiple languages, multiple currencies

## 2. Users

| User | Goal |
|---|---|
| Traveller (USER) | Find, book and cancel trips |
| Administrator (ADMIN) | See all bookings and check failed ones |

## 3. User stories

### US-1 Search a trip
**As a** traveller, **I want to** search by destination, dates and number of travellers, **so that** I see combined flight + hotel + car offers in one list.

**Acceptance criteria**
- [ ] Return date before departure date, or 0 travellers, is rejected with a clear message
- [ ] Results show combined offers with the total price, sortable by price
- [ ] If one provider is slow or down, the other results are still shown with a message that some offers are missing
- [ ] If nothing is found, an empty-results message is shown

### US-2 View a combined offer
**As a** traveller, **I want to** open an offer, **so that** I see the flight, hotel and car details and the cancellation conditions before booking.

**Acceptance criteria**
- [ ] The offer shows flight, hotel, car, total price and cancellation fees
- [ ] An expired offer cannot be booked and the user is asked to search again

### US-3 Book a trip
**As a** logged-in traveller, **I want to** book the offer and pay once, **so that** my flight, hotel and car are all reserved together.

**Acceptance criteria**
- [ ] The booking reserves the flight, hotel and car, then takes the payment
- [ ] If any step fails, the steps already done are undone (released or refunded) and the booking is marked failed
- [ ] Clicking "Book" twice does not create two bookings
- [ ] The user is never shown "confirmed" before all steps are done

### US-4 Follow the booking status live
**As a** traveller, **I want to** see each booking step as it happens, **so that** I know what is going on.

**Acceptance criteria**
- [ ] Each step is shown as pending, done, failed or undone, updated without reloading the page
- [ ] The final result (confirmed or failed) is shown with a clear message
- [ ] A confirmed booking shows the itinerary with the provider references

### US-5 Cancel a trip
**As a** traveller, **I want to** cancel a confirmed booking, **so that** I get my money back minus any fees.

**Acceptance criteria**
- [ ] Before confirming, the user sees the cancellation fees and the refund amount
- [ ] The car, hotel and flight are cancelled (in reverse order) and the refund is issued
- [ ] The cancellation progress is shown step by step, like the booking
- [ ] Only the owner of the booking can cancel it, and only once

### Other flows (proof of concept)
Register and log in, "My trips" and the admin bookings view are built as a proof of concept: they work end to end with minimal screens. Booking and cancelling need a logged-in user; search does not.

## 4. Definition of Done

### For every ticket
- [ ] All acceptance criteria of the ticket are met
- [ ] Code is merged to `main` through a pull request linked to the issue
- [ ] The pull request is approved by the right reviewer (see Team conventions, #14)
- [ ] The CI pipeline is green
- [ ] It works locally from a fresh clone with `make up`
- [ ] New logic has tests; changed APIs have an updated OpenAPI file
- [ ] New settings are in `.env.example`; no secrets in Git
- [ ] README or docs are updated if needed
- [ ] The author can demo it and explain the code

### For every assignment (sprint)
- [ ] All tickets of the sprint meet the ticket Definition of Done
- [ ] The instructor's acceptance checks pass locally and at the public URL
- [ ] At least 3 ADRs are written in `docs/adr/`
- [ ] The design document and diagrams match the code
- [ ] Every claim in the report is backed by a test, a log or a screenshot
- [ ] The demo script is ready and rehearsed by this assignment's speaker
- [ ] The free-tier usage table is up to date
- [ ] Peer reviews are submitted

### What "done" means in each assignment

| Assignment | Done when |
|---|---|
| A1 Foundations | `make up` runs the main flow locally; the public URL works; a stopped service gives a clear error, not a blank page; a changed OpenAPI file fails the contract test; no service reads another's database |
| A2 Data and messaging | The saga finishes after a consumer restart with no duplicate effect; a duplicate message has one effect; a failing step runs compensation and the UI shows it; the cache has no stampede; the search index can be rebuilt from events |
| A3 Platform and GitOps | The local cluster is recreated from code; manual changes are reverted by GitOps; a bad release is stopped by the readiness probe; a merge to main updates the online version shown in the UI |
| A4 Observability and resilience | Any request can be traced through logs, traces and metrics in one minute; injected latency opens the circuit breaker and the UI degrades; stopping Kafka loses no message; every alert has a runbook |
| A5 Security, scale, cost | Requests with no token or another user's token are rejected (tested in CI); a fake secret or vulnerable image blocks the merge; the load test is repeatable with one command; the demo starts from a clean state |

## 5. Board setup

- **Columns:** Backlog → To do → In progress → Review → Done
- **Fields:** Sprint, Priority (High / Medium / Low), Estimate
- **Labels:** `PM`, `BackEnd`, `FrontEnd`, `Devops`, `QA`, `decision`, `docs`, `bug`
- Every issue has a role label, an assignee and a sprint
