import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import type { User } from 'oidc-client-ts'
import type { HostAuth } from './contract'

/**
 * The session as an app sees it, wherever it runs: embedded in a host (see HostAuthProvider) or
 * standalone (the app feeds its own OIDC session in through AuthStateProvider).
 */
export interface AuthState {
  user: User | null | undefined
  isAuthenticated: boolean
  isLoading: boolean
  error?: Error
  /** Starts a sign-in. Embedded apps cannot redirect, so they refresh the host's session instead. */
  signinRedirect: () => Promise<unknown>
  /** Refreshes the token without a redirect. Resolves to the new user. */
  signinSilent: () => Promise<User | null | undefined>
  signoutRedirect: (args?: { post_logout_redirect_uri?: string }) => Promise<unknown>
  removeUser: () => Promise<unknown>
  /** Present when the session source emits events (standalone OIDC). */
  events?: {
    addSilentRenewError: (cb: (error: Error) => void) => void
    removeSilentRenewError: (cb: (error: Error) => void) => void
  }
}

const AuthContext = createContext<AuthState | null>(null)

/** Supplies the session to `useAuth`. Standalone apps pass their OIDC state here. */
export function AuthStateProvider({ value, children }: { value: AuthState; children: ReactNode }) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside an auth provider (HostAuthProvider or AuthStateProvider).')
  return value
}

/** Session for an embedded app: a live view of the host's session, nothing is stored here. */
export function HostAuthProvider({ auth, children }: { auth: HostAuth; children: ReactNode }) {
  // getUser() returns the same object until the host replaces it, which is what useSyncExternalStore needs.
  const user = useSyncExternalStore(auth.subscribe, auth.getUser)
  const value = useMemo<AuthState>(
    () => ({
      user,
      isAuthenticated: !!user && !user.expired,
      isLoading: false,
      signinRedirect: () => auth.signinSilent(),
      signinSilent: () => auth.signinSilent(),
      signoutRedirect: (args) => auth.signoutRedirect(args),
      removeUser: async () => undefined,
    }),
    [auth, user],
  )
  return <AuthStateProvider value={value}>{children}</AuthStateProvider>
}
