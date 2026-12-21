import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark' | 'system'
/** Name of a colour scheme defined in styles/themes.css (`[data-color-scheme='blue']`). */
export type ColorScheme = string

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
  colorScheme: ColorScheme
  setColorScheme: (scheme: ColorScheme) => void
}

interface Stored {
  theme: Theme
  colorScheme: ColorScheme
}

const ThemeContext = createContext<ThemeState | undefined>(undefined)
const DARK_QUERY = '(prefers-color-scheme: dark)'

function read(storageKey: string, fallback: Stored): Stored {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as { theme?: unknown; colorScheme?: unknown }
    return {
      theme: s.theme === 'light' || s.theme === 'dark' || s.theme === 'system' ? s.theme : fallback.theme,
      colorScheme: typeof s.colorScheme === 'string' && s.colorScheme ? s.colorScheme : fallback.colorScheme,
    }
  } catch {
    return fallback
  }
}

/**
 * Keeps the light/dark choice and the colour scheme in localStorage, and puts a `light` or `dark`
 * class and a `data-color-scheme` attribute on <html>. Apps that share a `storageKey` follow each
 * other. Changes are also broadcast on a channel of the same name, so other apps on the page (and
 * other tabs) follow at once. Other fields stored under the same key are kept.
 */
export function ThemeProvider({
  children,
  defaultTheme = 'system',
  defaultColorScheme = 'neutral',
  storageKey = 'rts:app-state',
}: {
  children: ReactNode
  defaultTheme?: Theme
  defaultColorScheme?: ColorScheme
  storageKey?: string
}) {
  const fallback = useMemo(() => ({ theme: defaultTheme, colorScheme: defaultColorScheme }), [defaultTheme, defaultColorScheme])
  const [state, setState] = useState<Stored>(() => read(storageKey, fallback))

  const update = useCallback(
    (patch: Partial<Stored>) => {
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as object
        const next = { ...stored, ...patch }
        localStorage.setItem(storageKey, JSON.stringify(next))
        // The storage event only reaches other tabs, so tell other apps on this page too.
        const channel = new BroadcastChannel(storageKey)
        channel.postMessage({ type: 'state-update', state: next })
        channel.close()
      } catch {
        // storage unavailable: the choice lasts until reload
      }
      setState((s) => ({ ...s, ...patch }))
    },
    [storageKey],
  )

  // Another tab or another app on the page changed the choice.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey) setState(read(storageKey, fallback))
    }
    const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(storageKey)
    const onMessage = (e: MessageEvent<{ type?: string; state?: { theme?: unknown; colorScheme?: unknown } }>) => {
      if (e.data?.type !== 'state-update' || !e.data.state) return
      const { theme, colorScheme } = e.data.state
      setState((s) => ({
        theme: theme === 'light' || theme === 'dark' || theme === 'system' ? theme : s.theme,
        colorScheme: typeof colorScheme === 'string' && colorScheme ? colorScheme : s.colorScheme,
      }))
    }
    window.addEventListener('storage', onStorage)
    channel?.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('storage', onStorage)
      channel?.close()
    }
  }, [storageKey, fallback])

  const { theme, colorScheme } = state

  useEffect(() => {
    document.documentElement.setAttribute('data-color-scheme', colorScheme)
  }, [colorScheme])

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

  const value = useMemo(
    () => ({
      theme,
      colorScheme,
      setTheme: (t: Theme) => update({ theme: t }),
      setColorScheme: (c: ColorScheme) => update({ colorScheme: c }),
    }),
    [theme, colorScheme, update],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeState {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.')
  return value
}
