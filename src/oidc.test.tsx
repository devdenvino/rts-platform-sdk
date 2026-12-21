// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildOidcProps, OidcAuthProvider } from './oidc'
import { restoreRedirectUrl, storeRedirectUrl } from './redirect'
import { useAuth } from './auth'

const oidc = vi.hoisted(() => ({ state: { isLoading: false, isAuthenticated: false, error: undefined as Error | undefined } }))
vi.mock('react-oidc-context', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAutoSignin: () => oidc.state,
  useAuth: () => ({ ...oidc.state, user: { access_token: 'tok' } }),
}))

beforeEach(() => { sessionStorage.clear(); window.history.replaceState({}, '', '/') })
afterEach(cleanup)

const settings = { authority: 'https://idp.example/realms/r', clientId: 'app' }

describe('buildOidcProps', () => {
  it('rejects missing settings', () => {
    expect(() => buildOidcProps({ authority: '', clientId: 'a' })).toThrow(/authority/)
  })
  it('sends kc_idp_hint only when set', () => {
    expect(buildOidcProps(settings).extraQueryParams).toBeUndefined()
    expect(buildOidcProps({ ...settings, kcIdpHint: '' }).extraQueryParams).toBeUndefined()
    expect(buildOidcProps({ ...settings, kcIdpHint: 'corp' }).extraQueryParams).toEqual({ kc_idp_hint: 'corp' })
  })
  it('defaults the redirect to the current page without its query', () => {
    window.history.replaceState({}, '', '/app/home?x=1')
    expect(buildOidcProps(settings).redirect_uri).toBe(`${window.location.origin}/app/home`)
  })
})

describe('redirect memory', () => {
  it('returns the stored page once, then forgets it', () => {
    window.history.replaceState({}, '', '/reports?tab=2#top')
    storeRedirectUrl()
    expect(restoreRedirectUrl()).toBe('/reports?tab=2#top')
    expect(restoreRedirectUrl()).toBeNull()
  })
  it('does not store the root or an identity-provider callback', () => {
    storeRedirectUrl()
    window.history.replaceState({}, '', '/cb?code=a&state=b')
    storeRedirectUrl()
    expect(restoreRedirectUrl()).toBeNull()
  })
})

function Inside() { return <p>token:{useAuth().user?.access_token}</p> }
const ui = (extra = {}) => render(<OidcAuthProvider settings={settings} loading={(m) => <p>{m}</p>} renderError={(e) => <p>fail:{e.message}</p>} {...extra}><Inside /></OidcAuthProvider>)

describe('OidcAuthProvider', () => {
  it('shows loading, then children with the session once signed in', () => {
    oidc.state = { isLoading: true, isAuthenticated: false, error: undefined }
    ui(); expect(screen.getByText('Authenticating...')).toBeTruthy(); cleanup()
    oidc.state = { isLoading: false, isAuthenticated: true, error: undefined }
    ui(); expect(screen.getByText('token:tok')).toBeTruthy()
  })
  it('shows the redirecting message when signed out', () => {
    oidc.state = { isLoading: false, isAuthenticated: false, error: undefined }
    ui(); expect(screen.getByText('Redirecting to sign in...')).toBeTruthy()
  })
  it('shows an error without rendering children', () => {
    oidc.state = { isLoading: false, isAuthenticated: false, error: new Error('boom') }
    ui(); expect(screen.getByText('fail:boom')).toBeTruthy(); expect(screen.queryByText(/token:/)).toBeNull()
  })
  it('remembers the page while signed out', () => {
    window.history.replaceState({}, '', '/deep/link')
    oidc.state = { isLoading: false, isAuthenticated: false, error: undefined }
    ui(); expect(restoreRedirectUrl()).toBe('/deep/link')
  })
})
