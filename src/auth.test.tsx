// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import type { User } from 'oidc-client-ts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthStateProvider, HostAuthProvider, useAuth, type AuthState } from './auth'
import type { HostAuth } from './contract'

const user = (token: string, expired = false) => ({ access_token: token, expired }) as User

function hostWith(initial: User | null) {
  let current = initial
  const listeners = new Set<() => void>()
  const host: HostAuth = {
    getUser: () => current,
    subscribe: (l) => (listeners.add(l), () => listeners.delete(l)),
    signinSilent: vi.fn(async () => current),
    signoutRedirect: vi.fn(async () => undefined),
  }
  return { host, set: (u: User | null) => { current = u; listeners.forEach((l) => l()) } }
}

function Show() {
  const a = useAuth()
  return <p>{a.isAuthenticated ? `in:${a.user?.access_token}` : 'out'}</p>
}

afterEach(cleanup)

describe('HostAuthProvider', () => {
  it('follows the host session as it changes', () => {
    const { host, set } = hostWith(user('t1'))
    render(<HostAuthProvider auth={host}><Show /></HostAuthProvider>)
    expect(screen.getByText('in:t1')).toBeTruthy()
    act(() => set(user('t2')))
    expect(screen.getByText('in:t2')).toBeTruthy()
    act(() => set(null))
    expect(screen.getByText('out')).toBeTruthy()
  })

  it('treats an expired user as signed out', () => {
    const { host } = hostWith(user('t1', true))
    render(<HostAuthProvider auth={host}><Show /></HostAuthProvider>)
    expect(screen.getByText('out')).toBeTruthy()
  })

  it('sends refresh and sign-out to the host', async () => {
    const { host } = hostWith(user('t1'))
    let state!: AuthState
    function Grab() { state = useAuth(); return null }
    render(<HostAuthProvider auth={host}><Grab /></HostAuthProvider>)
    await state.signinSilent()
    await state.signoutRedirect()
    expect(host.signinSilent).toHaveBeenCalledTimes(1)
    expect(host.signoutRedirect).toHaveBeenCalledTimes(1)
  })
})

describe('useAuth', () => {
  it('fails clearly outside a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Show />)).toThrow(/auth provider/)
    spy.mockRestore()
  })

  it('reads what AuthStateProvider supplies', () => {
    const value = { user: user('s1'), isAuthenticated: true, isLoading: false } as AuthState
    render(<AuthStateProvider value={value}><Show /></AuthStateProvider>)
    expect(screen.getByText('in:s1')).toBeTruthy()
  })
})
