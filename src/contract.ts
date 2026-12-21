/**
 * Contract between the hub and an app it hosts, version 2 (`mount`).
 * An app exposes `./mount` from its federation build; the hub calls it with a MountContext.
 * Changing a type here is a contract change: bump CONTRACT_VERSION and tell app teams.
 */
import type { RouterHistory } from '@tanstack/react-router'
import type { ComponentType } from 'react'
import type { User } from 'oidc-client-ts'

export const CONTRACT_VERSION = 2

/** A link in the hub sidebar. */
export interface PageLink {
  title: string
  href?: string
  description?: string
  /** Role inside the app itself. The hub cannot check it; the app's API enforces it. */
  requiredAppRole?: string
  /** "client:role" the signed-in user needs for the hub to show the link. */
  requiredAuthRole?: string
  disabled?: boolean
  isActive?: boolean
  icon?: ComponentType<{ className?: string }>
}

export interface NavMenu extends PageLink {
  pageLinks?: PageLink[]
}

export interface NavData {
  menuItems: NavMenu[]
  basePath?: string
}

export interface HubAuth {
  /** The signed-in user right now. Read at call time: a captured value goes stale after a token refresh. */
  getUser: () => User | null | undefined
  /** Calls `listener` whenever the hub's user changes. Returns an unsubscribe function. */
  subscribe: (listener: () => void) => () => void
  /** Refreshes the token through the hub's single OIDC session. Resolves to the new user. */
  signinSilent: () => Promise<User | null | undefined>
  signoutRedirect: () => Promise<void>
}

export interface MountContext {
  contractVersion: number
  /** Path the app is mounted under, e.g. '/billing'. */
  basepath: string
  /** The hub's history, so the hub's and the app's routers see every navigation. */
  history: RouterHistory
  auth: HubAuth
  /** Navigate anywhere in the hub, including to another app. */
  navigate: (to: string) => void
  /** Puts the app's menu in the hub sidebar. */
  setNav: (nav: { navItems: NavData; endNavItems: NavData }) => void
}

export type Unmount = () => void
export type Mount = (element: HTMLElement, context: MountContext) => Unmount
