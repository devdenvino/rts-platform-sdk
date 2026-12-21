/** Runtime settings an app reads from `window._env` (written by the host page or the deployment). */
export interface AppConfig {
  title?: string
  apiBase: string
  oidcConfig?: {
    authority: string
    clientId: string
    kcIdpHint?: string
    /** Allow sign-in over plain HTTP (applies a crypto.subtle polyfill). Development only. */
    allowInsecureContext?: boolean
  }
  /** Settings per embedded app, keyed by app id. */
  apps?: Record<string, AppConfig>
}

declare global {
  interface Window {
    _env?: AppConfig
  }
}

/** The config for `appId` when the host defines one, else the page's own config. */
export function getAppConfig(appId = ''): AppConfig | undefined {
  const env = typeof window === 'undefined' ? undefined : window._env
  return env?.apps?.[appId] ?? env
}
