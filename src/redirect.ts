const KEY = 'sdk_auth_redirect_url'

/** True on the page the identity provider sends the browser back to. */
export function isOidcCallback(search = window.location.search): boolean {
  const p = new URLSearchParams(search)
  return p.has('code') || p.has('state') || p.has('session_state')
}

/** Remembers where the user was so sign-in can bring them back. The site root is not worth remembering. */
export function storeRedirectUrl(): void {
  const { pathname, search, hash } = window.location
  const url = pathname + search + hash
  if (!isOidcCallback() && url !== '/') sessionStorage.setItem(KEY, url)
}

/** The remembered URL, cleared as it is read. */
export function restoreRedirectUrl(): string | null {
  const url = sessionStorage.getItem(KEY)
  if (url) sessionStorage.removeItem(KEY)
  return url
}
