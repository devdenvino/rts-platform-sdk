import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

/** What the client needs from whoever holds the session. Both calls read live state. */
export interface ApiAuth {
  /** The current access token, or undefined when signed out. */
  getToken: () => string | undefined
  /** Refreshes the session and resolves to the new access token. */
  refresh: () => Promise<string | undefined>
}

export interface ApiError extends Error {
  status?: number
  statusText?: string
  /** The server's `error_type`, or 'network_error', 'authentication_failed', 'authentication_required'. */
  errorType?: string
  data?: unknown
  traceback?: string
  code?: string
  originalError?: unknown
}

export interface ApiClientOptions {
  baseURL: string
  auth: ApiAuth
  /** Called with every error before it is thrown, e.g. to show a toast. Not called for 401 and 403. */
  onError?: (error: ApiError) => void
}

function apiError(message: string, status?: number, errorType?: string, originalError?: unknown): ApiError {
  return Object.assign(new Error(message), { status, errorType, originalError }) as ApiError
}

function enrich(error: AxiosError): ApiError {
  if (!error.response) {
    return Object.assign(apiError(error.message || 'Network error occurred', 0, 'network_error', error), { code: error.code })
  }
  const data = error.response.data as { error_message?: string; message?: string; error_type?: string; traceback?: string } | undefined
  const out = apiError(
    data?.error_message || data?.message || error.message || 'An unexpected error occurred',
    error.response.status,
    data?.error_type,
    error,
  )
  out.statusText = error.response.statusText
  out.data = data
  out.code = error.code
  if (data?.traceback) out.traceback = data.traceback
  return out
}

/** Axios client that adds the bearer token and, on a 401, refreshes once and retries. */
export function createApiClient({ baseURL, auth, onError }: ApiClientOptions): AxiosInstance {
  const instance = axios.create({ baseURL, headers: { 'Content-Type': 'application/json' } })

  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    // A retried request already carries the refreshed token.
    const token = (config as { _retry?: boolean })._retry ? undefined : auth.getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })

  instance.interceptors.response.use(undefined, async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined
    if (error.response?.status === 401 && original && !original._retry && auth.getToken()) {
      original._retry = true
      // Only the refresh is guarded: an error from the retried request reaches the caller as is.
      let token: string | undefined
      try {
        token = await auth.refresh()
      } catch (cause) {
        throw apiError('Authentication failed. Please sign in again.', 401, 'authentication_failed', cause)
      }
      if (!token) throw apiError('Session expired. Please sign in again.', 401, 'authentication_required')
      original.headers.Authorization = `Bearer ${token}`
      return instance(original)
    }
    const out = enrich(error)
    if (onError && out.status !== 401 && out.status !== 403) onError(out)
    throw out
  })

  return instance
}
