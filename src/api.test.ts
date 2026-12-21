import type { AxiosAdapter, AxiosResponse } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { createApiClient, type ApiAuth, type ApiError } from './api'

/** Answers each request from `respond`, recording the Authorization header it saw. */
function fake(respond: (n: number, auth?: string) => { status: number; data?: unknown }) {
  const seen: (string | undefined)[] = []
  const adapter: AxiosAdapter = (config) => {
    const auth = config.headers.get('Authorization') as string | undefined
    seen.push(auth)
    const { status, data } = respond(seen.length, auth)
    const res = { status, statusText: '', data: data ?? {}, headers: {}, config } as AxiosResponse
    return status < 400 ? Promise.resolve(res) : Promise.reject(Object.assign(new Error(`HTTP ${status}`), { isAxiosError: true, config, response: res }))
  }
  return { adapter, seen }
}

const auth = (token: string | undefined, refresh: ApiAuth['refresh']): ApiAuth => ({ getToken: () => token, refresh })

describe('createApiClient', () => {
  it('adds the bearer token', async () => {
    const { adapter, seen } = fake(() => ({ status: 200 }))
    const api = createApiClient({ baseURL: 'http://x', auth: auth('t1', async () => 't2') })
    await api.get('/a', { adapter })
    expect(seen).toEqual(['Bearer t1'])
  })

  it('refreshes once on 401 and retries with the new token', async () => {
    const { adapter, seen } = fake((n) => (n === 1 ? { status: 401 } : { status: 200 }))
    const refresh = vi.fn(async () => 't2')
    const api = createApiClient({ baseURL: 'http://x', auth: auth('t1', refresh) })
    await api.get('/a', { adapter })
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(seen).toEqual(['Bearer t1', 'Bearer t2'])
  })

  it('does not loop when the retry is also 401', async () => {
    const { adapter, seen } = fake(() => ({ status: 401 }))
    const api = createApiClient({ baseURL: 'http://x', auth: auth('t1', async () => 't2') })
    await expect(api.get('/a', { adapter })).rejects.toMatchObject({ status: 401 })
    expect(seen).toHaveLength(2)
  })

  it('reports a failed refresh as authentication_failed', async () => {
    const { adapter } = fake(() => ({ status: 401 }))
    const api = createApiClient({ baseURL: 'http://x', auth: auth('t1', async () => { throw new Error('nope') }) })
    await expect(api.get('/a', { adapter })).rejects.toMatchObject({ errorType: 'authentication_failed' })
  })

  it('does not try to refresh when signed out', async () => {
    const { adapter } = fake(() => ({ status: 401 }))
    const refresh = vi.fn()
    const api = createApiClient({ baseURL: 'http://x', auth: auth(undefined, refresh) })
    await expect(api.get('/a', { adapter })).rejects.toMatchObject({ status: 401 })
    expect(refresh).not.toHaveBeenCalled()
  })

  it('enriches server errors and calls onError except for 401 and 403', async () => {
    const onError = vi.fn<(e: ApiError) => void>()
    const { adapter } = fake((n) => (n === 1 ? { status: 422, data: { message: 'bad input', error_type: 'validation' } } : { status: 403 }))
    const api = createApiClient({ baseURL: 'http://x', auth: auth('t', async () => 't'), onError })
    await expect(api.get('/a', { adapter })).rejects.toMatchObject({ message: 'bad input', status: 422, errorType: 'validation' })
    await expect(api.get('/b', { adapter })).rejects.toMatchObject({ status: 403 })
    expect(onError).toHaveBeenCalledTimes(1)
  })
})
