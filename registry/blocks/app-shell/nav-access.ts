import type { NavMenu } from '@devdenvino/rts-platform-sdk'

type Claims = { resource_access?: Record<string, { roles?: string[] }> }

/** Client roles from the access token payload (display only; the servers enforce access). */
export function resourceAccess(accessToken: string | undefined): Claims['resource_access'] {
  try {
    const payload = accessToken?.split('.')[1]
    if (!payload) return undefined
    const json = decodeURIComponent(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    )
    return (JSON.parse(json) as Claims).resource_access
  } catch {
    return undefined
  }
}

// "client:role" as in the catalog; items without one are open to every signed-in user.
function allowed(required: string | undefined, access: Claims['resource_access']): boolean {
  if (!required) return true
  const [client, role] = required.split(':')
  return !!client && !!role && !!access?.[client]?.roles?.includes(role)
}

/**
 * Drops disabled items and those whose requiredAuthRole the user lacks.
 * requiredAppRole (an app-internal role) is not checked here: the hub does not know it, so the item
 * stays visible and the app's own API refuses the call.
 */
export function visibleNav(items: NavMenu[], access: Claims['resource_access']): NavMenu[] {
  return items
    .map((item) => ({
      ...item,
      pageLinks: item.pageLinks?.filter((l) => !l.disabled && allowed(l.requiredAuthRole, access)),
    }))
    .filter((i) => !i.disabled && i.pageLinks?.length !== 0 && allowed(i.requiredAuthRole, access))
}
