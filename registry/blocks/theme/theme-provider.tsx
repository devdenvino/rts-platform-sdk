import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark' | 'system'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeState | undefined>(undefined)
const DARK_QUERY = '(prefers-color-scheme: dark)'

function read(storageKey: string, fallback: Theme): Theme {
  try {
    const value = (JSON.parse(localStorage.getItem(storageKey) ?? '{}') as { theme?: unknown }).theme
    return value === 'light' || value === 'dark' || value === 'system' ? value : fallback
  } catch {
    return fallback
  }
}

/**
 * Keeps the light/dark choice in localStorage and puts a `light` or `dark` class on <html>.
 * Apps that share a `storageKey` follow each other, also across tabs. Other fields stored under
 * the same key are kept. Changes are also broadcast on a channel of the same name, so other apps on the
 * page (and other tabs) follow at once.
 */
export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'rts:app-state',
}: {
  children: ReactNode
  defaultTheme?: Theme
  storageKey?: string
}) {
  const [theme, setThemeState] = useState<Theme>(() => read(storageKey, defaultTheme))

  const setTheme = useCallback(
    (next: Theme) => {
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as object
        const state = { ...stored, theme: next }
        localStorage.setItem(storageKey, JSON.stringify(state))
        // The storage event only reaches other tabs, so tell other apps on this page too.
        const channel = new BroadcastChannel(storageKey)
        channel.postMessage({ type: 'state-update', state })
        channel.close()
      } catch {
        // storage unavailable: the choice lasts until reload
      }
      setThemeState(next)
    },
    [storageKey],
  )

  // Another tab or another app on the page changed the choice.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey) setThemeState(read(storageKey, defaultTheme))
    }
    const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(storageKey)
    const onMessage = (e: MessageEvent<{ type?: string; state?: { theme?: unknown } }>) => {
      const t = e.data?.state?.theme
      if (e.data?.type === 'state-update' && (t === 'light' || t === 'dark' || t === 'system')) setThemeState(t)
    }
    window.addEventListener('storage', onStorage)
    channel?.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('storage', onStorage)
      channel?.close()
    }
  }, [storageKey, defaultTheme])

  useEffect(() => {
    const apply = () => {
      const resolved = theme === 'system' ? (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light') : theme
      document.documentElement.classList.remove('light', 'dark')
      document.documentElement.classList.add(resolved)
    }
    apply()
    if (theme !== 'system') return undefined
    const media = window.matchMedia(DARK_QUERY)
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeState {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.')
  return value
}
