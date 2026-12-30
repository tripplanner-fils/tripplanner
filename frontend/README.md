# TripPlanner frontend

Vue 3 + TypeScript, built with Vite.

```sh
cp .env.example .env
npm ci
npm run dev
```

The app opens at http://localhost:5173. `VITE_API_URL` in `.env` is the address
of the API Gateway. The gateway must allow requests from `http://localhost:5173` (CORS).

All API calls go through `src/api/client.ts`.

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run lint` | Lint the source |
| `npm test` | Run unit tests |
| `npm run build` | Type-check and build to `dist/` |
