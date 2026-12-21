# ADR 003 – Vue 3 with TypeScript as the frontend framework

- **Status:** Accepted
- **Date:** December 2026
- **Owners:** Tudor Florina-Iuliana (PM), Cretu Vlad (Frontend)
- **Issue:** #11

## Context

The web app needs screens for trip search, the combined offer view, booking progress with live step-by-step status, cancellation and the itinerary. It must be hosted for free as static files (Cloudflare Pages) and call the API through the gateway. The course allows React, Vue, Svelte or Angular.

## Options

1. **Vue 3 with TypeScript (Vite, Vue Router, Pinia)**: simple to learn, official tools for routing and shared state.
2. **React with TypeScript**: the largest ecosystem, but routing and state need extra libraries to choose and combine.
3. **Angular**: complete framework, but heavier and slower to learn for the juniors in the time we have.

## Decision

We use **Vue 3 with TypeScript**, built with **Vite**, with **Vue Router** for pages and **Pinia** for shared state. The API client is generated from the services' OpenAPI files.

## Consequences

- The app builds to static files, so it can be hosted for free on Cloudflare Pages with a preview per pull request.
- TypeScript is shared with the backend, and the generated API client keeps the UI in step with the API contracts.
- The API base URL comes from the environment, so the same build works locally and online; from Assignment 3 it is injected at run time.
- The app calls the gateway across origins, so CORS must be configured on the gateway.
- Fewer ready-made libraries than React for some needs, but enough for our screens.
