/**
 * Contract between a host (a shell application) and an app it embeds, version 2 (`mount`).
 * Any shell can be a host and any app can be embedded, as long as both follow this contract.
 * An app exposes `./mount` from its Module Federation build; the host calls it with a MountContext.
 * Changing a type here is a contract change: bump CONTRACT_VERSION and tell the app teams.
 */
import type { RouterHistory } from '@tanstack/react-router'
import type { ComponentType } from 'react'
import type { User } from 'oidc-client-ts'

export const CONTRACT_VERSION = 2

/** A navigation link the app asks the host to show. */
export interface PageLink {
  title: string
  href?: string
  description?: string
  /** Role inside the app itself. The host cannot check it; the app's API enforces it. */
  requiredAppRole?: string
  /** Role the signed-in user needs for the host to show the link. The format is agreed between the host and the identity provider, e.g. "client:role". */
  requiredAuthRole?: string
  disabled?: boolean
  isActive?: boolean
  icon?: ComponentType<{ className?: string }>
}

export interface NavMenu extends PageLink {
  pageLinks?: PageLink[]
}

/** An entry the app wants in the host's user menu, e.g. Profile or Settings. `href` is relative to `basePath`. */
export interface UserLink {
  title: string
  href: string
  /** A component that takes `className`, e.g. an icon. */
  icon?: ComponentType<{ className?: string }>
}

export interface NavData {
  menuItems: NavMenu[]
  basePath?: string
  /** Shown in the host's user menu while this app is open. Read from the main menu data only (not the end menu). */
  userLinks?: UserLink[]
}

export interface HostAuth {
  /** The signed-in user right now. Read at call time: a captured value goes stale after a token refresh. */
  getUser: () => User | null | undefined
  /** Calls `listener` whenever the host's user changes. Returns an unsubscribe function. */
  subscribe: (listener: () => void) => () => void
  /** Refreshes the token through the host's single sign-in session. Resolves to the new user. */
  signinSilent: () => Promise<User | null | undefined>
  signoutRedirect: (args?: { post_logout_redirect_uri?: string }) => Promise<void>
}

export interface MountContext {
  contractVersion: number
  /** Path the app is mounted under, e.g. '/billing'. */
  basepath: string
  /** The host's history, so the host's and the app's routers see every navigation. */
  history: RouterHistory
  auth: HostAuth
  /** Navigate anywhere in the host, including to another app. */
  navigate: (to: string) => void
  /** Shows the app's menu in the host's navigation. */
  setNav: (nav: { navItems: NavData; endNavItems: NavData }) => void
}

export type Unmount = () => void
export type Mount = (element: HTMLElement, context: MountContext) => Unmount
