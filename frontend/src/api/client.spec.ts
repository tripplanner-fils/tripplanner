import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { request } from './client'

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'http://api.test/')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

test('calls the configured address and returns the JSON body', async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ status: 'ok' }))
  vi.stubGlobal('fetch', fetchMock)

  await expect(request('/health')).resolves.toEqual({ status: 'ok' })
  expect(fetchMock.mock.calls[0]?.[0]).toBe('http://api.test/health')
})

test('reports the status of an error response', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })))
  await expect(request('/health')).rejects.toMatchObject({ name: 'ApiError', status: 503 })
})

test('explains when no response arrives', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  await expect(request('/health')).rejects.toThrow('No response from http://api.test')
})

test('explains when the address is missing', async () => {
  vi.stubEnv('VITE_API_URL', '')
  await expect(request('/health')).rejects.toThrow('VITE_API_URL is not set')
})
