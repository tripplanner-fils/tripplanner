// The one place that talks to the API Gateway. Components call functions from
// src/api instead of using fetch directly.

export class ApiError extends Error {
  /** HTTP status, or undefined when no response arrived. */
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const TIMEOUT_MS = 10_000

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) {
    throw new ApiError('VITE_API_URL is not set. Copy .env.example to .env.')
  }

  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(baseUrl + path, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...init,
      headers,
    })
  } catch {
    // The browser reports a stopped server and a CORS block the same way.
    throw new ApiError(`No response from ${baseUrl}. Is the API running, with CORS enabled?`)
  }

  if (!response.ok) {
    throw new ApiError(`The API answered with status ${response.status}.`, response.status)
  }
  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError('The API did not return valid JSON.', response.status)
  }
}
