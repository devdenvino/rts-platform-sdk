import { WebStorageStateStore } from 'oidc-client-ts'
import { useEffect, useState, type ReactNode } from 'react'
import { AuthProvider, useAuth as useOidcAuth, useAutoSignin, type AuthProviderNoUserManagerProps } from 'react-oidc-context'
import { AuthStateProvider, type AuthState } from './auth'
import { isOidcCallback, restoreRedirectUrl, storeRedirectUrl } from './redirect'

/** Where and how a standalone app signs in. Nothing here is built in: the app reads it from its own config. */
export interface OidcSettings {
  authority: string
  clientId: string
  /** Sent as kc_idp_hint to skip the provider's login chooser. Omit or leave empty to not send it. */
  kcIdpHint?: string
  /** Defaults to the current page without its query string. */
  redirectUri?: string
  postLogoutRedirectUri?: string
}

export function buildOidcProps(s: OidcSettings, storage: Storage = window.localStorage): AuthProviderNoUserManagerProps {
  if (!s.authority || !s.clientId) throw new Error('OIDC settings need an authority and a clientId.')
  return {
    authority: s.authority,
    client_id: s.clientId,
    redirect_uri: s.redirectUri ?? window.location.origin + window.location.pathname,
    post_logout_redirect_uri: s.postLogoutRedirectUri ?? `${window.location.origin}/`,
    loadUserInfo: true,
    userStore: new WebStorageStateStore({ store: storage }),
    // An empty kc_idp_hint can make some providers reject the login, so it is sent only when set.
    ...(s.kcIdpHint ? { extraQueryParams: { kc_idp_hint: s.kcIdpHint } } : {}),
    onSigninCallback: () => {
      window.history.replaceState({}, document.title, restoreRedirectUrl() ?? window.location.pathname + window.location.hash)
    },
  }
}

export interface OidcAuthProviderProps {
  settings: OidcSettings
  /** Shown while signing in or redirecting. */
  loading?: (message: string) => ReactNode
  /** Shown when sign-in fails. */
  renderError?: (error: Error) => ReactNode
  children: ReactNode
}

function Gate({ loading = () => null, renderError = (e) => <p role="alert">{e.message}</p>, children }: Omit<OidcAuthProviderProps, 'settings'>) {
  const { isLoading, isAuthenticated, error } = useAutoSignin({ signinMethod: 'signinRedirect' })
  const auth = useOidcAuth()

  useEffect(() => {
    if (!isAuthenticated && !isLoading && !isOidcCallback()) storeRedirectUrl()
  }, [isAuthenticated, isLoading])

  if (isLoading) return <>{loading('Authenticating...')}</>
  if (error) return <>{renderError(error)}</>
  if (!isAuthenticated) return <>{loading('Redirecting to sign in...')}</>
  return <AuthStateProvider value={auth as unknown as AuthState}>{children}</AuthStateProvider>
}

/**
 * Standalone sign-in for an app that runs without a host: signs in through the identity provider,
 * returns the user to the page they asked for, and supplies the session to `useAuth`.
 * Children render only once the user is signed in.
 */
export function OidcAuthProvider({ settings, ...gate }: OidcAuthProviderProps) {
  // `settings` is read once: it comes from config that is set before the app starts.
  const [props] = useState(() => buildOidcProps(settings))
  return (
    <AuthProvider {...props}>
      <Gate {...gate} />
    </AuthProvider>
  )
}
