# TripPlanner – Failure Analysis

## 1. Calls and failures

For every important call: what happens when it **times out**, when it is **delivered twice**, and when it **partly fails**.

| # | Call | Timeout | Duplicate delivery | Partial failure |
|---|---|---|---|---|
| 1 | Frontend → Gateway: any request | Frontend stops waiting after 10 s and shows a message with the correlation id; safe requests (GET) are retried once | GET is harmless; POST carries an idempotency key, so the second one returns the first result | Gateway returns a clear JSON error; the screen shows what worked and what did not |
| 2 | Gateway → Auth: login | Gateway returns 504; user can try again | Login has no side effect; a second token is simply issued | – (single step) |
| 3 | Gateway → Trips: create booking | Gateway returns 504; the user checks the booking by its id; the idempotency key stops a second booking on retry | Same idempotency key → same booking returned, no new one | Booking is saved as PENDING before any step runs, so it is never lost |
| 4 | Trips → Flights / Hotels / Cars: search offers | Each provider has its own timeout (2 s); results from the others are still returned | Search has no side effect | Search is marked PARTIAL and the screen says some offers are missing |
| 5 | Trips → Flights: reserve flight | Step is retried with backoff; after the last retry it is FAILED and the saga compensates | Flights keeps the request id (bookingId + step); a second request returns the same reservation | Flight reserved but reply lost → retry finds the existing reservation |
| 6 | Trips → Hotels: reserve hotel | Same as #5; on final failure the flight is released | Same as #5 (request id per step) | Flight reserved, hotel failed → flight is released (compensation) |
| 7 | Trips → Cars: reserve car | Same as #5; on final failure the hotel and flight are released | Same as #5 | Flight and hotel reserved, car failed → hotel and flight released, in reverse order |
| 8 | Trips → Payments: charge | Not retried blindly: Trips first asks Payments for the status of that idempotency key | Payments idempotency key → charged only once | Charge failed → all three reservations are released |
| 9 | Trips → providers: release or cancel (compensation) | Retried with backoff until it succeeds; after many failures the booking is flagged for manual check | Releasing an already released reservation is a no-op | Some items cancelled, one not → booking marked PARTIALLY_COMPLETED and shown to the admin |
| 10 | Trips → Payments: refund | Status checked by idempotency key before retrying | Refund idempotency key → refunded only once | Refund failed after cancellations → cancellation stays IN_PROGRESS and the refund is retried |

**General rules:** a timeout on every outgoing call; retries only for idempotent calls, with exponential backoff and jitter; every state-changing request has an idempotency key or a request id; every saga step is saved before and after it runs.

## 2. Consistency per data item

| Data item | Owner | Consistency | Why |
|---|---|---|---|
| User account and roles | Auth | Strong | Login must see the latest password and role |
| Booking and its steps | Trips | Strong (inside Trips) | The saga must never lose or repeat a step |
| One trip across flight, hotel, car and payment | Trips (saga) | Eventual | Four services and databases; the saga brings them to CONFIRMED or fully undone |
| Flight / hotel / car reservation | Each provider | Strong (inside the provider) | A seat or room must not be reserved twice |
| Payment and refund | Payments | Strong | Money must never be charged or refunded twice |
| Offers in search results | Providers, copied by Trips | Eventual | Prices may be a few minutes old; booking re-checks the offer |
| "My trips" list (A2) | Trips read model | Eventual | Built from events; may lag a few seconds |
| Search index (A2) | OpenSearch | Eventual | Copy of offers for searching, never the system of record |
| Cache (A2) | Valkey | Eventual | Short TTL; a miss falls back to the providers |

## 3. Data stores during a network partition (CAP)

| Store | Choice | What happens during a partition |
|---|---|---|
| PostgreSQL (all 6 databases) | **CP** | Single node: if a service cannot reach its database, it refuses writes and returns an error instead of guessing. Bookings and payments stay correct. |
| Kafka (A2) | **CP** | Producers wait for acknowledgement; if the broker is unreachable, the outbox keeps the messages in PostgreSQL and they are sent when it returns. Nothing is lost. |
| Valkey cache (A2) | **AP** | If the cache is unreachable, Trips skips it and asks the providers directly. Stale data is acceptable for a few minutes. |
| OpenSearch (A2) | **AP** | Single node, no replicas: if it is unreachable, search falls back to calling the providers directly; results may be less complete. |
