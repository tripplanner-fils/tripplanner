# ADR 001 – NestJS as the backend framework

- **Status:** Accepted
- **Date:** December 2026
- **Owners:** Tudor Florina-Iuliana (PM), Gheorghe Vlad Gabriel (Tech Lead)
- **Issue:** #10

## Context

TripPlanner has 6 backend services (auth, trips, flights, hotels, cars, payments) and an API gateway. Every service needs the same basics: REST endpoints, input validation, configuration from environment variables, an OpenAPI file, health endpoints and structured logs. The team also needs a structure that juniors can follow, so that all services look alike.

## Options

1. **NestJS (TypeScript)**: a framework with modules, controllers and services; official packages for configuration, validation, OpenAPI (Swagger), health checks and Kafka.
2. **Express (TypeScript)**: minimal and well known, but every service would build its own structure, validation and OpenAPI setup.
3. **Fastify**: fast, with schema validation, but fewer ready-made modules for what we need later (Kafka, health, OpenAPI).

## Decision

We use **NestJS with TypeScript** for all backend services and the gateway.

## Consequences

- All services share one structure, so a developer can move between services easily and reviews are simpler.
- OpenAPI files, health endpoints and configuration validation come from official packages, which saves time for Assignment 1.
- The same language as the frontend (TypeScript) lets the team share types and generate the API client from OpenAPI.
- NestJS adds more files and concepts (decorators, dependency injection) than Express; juniors need time to learn them (risk R10).
- Each service starts heavier in memory than a plain Express app, which counts against the 512 MB limit of Render free instances.
