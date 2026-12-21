import { useTheme } from './theme-provider'

const SCHEMES: { value: string; label: string; swatch: string }[] = [
  { value: 'neutral', label: 'Neutral', swatch: 'oklch(0.439 0 0)' },
  ...['amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'orange', 'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet'].map((c) => ({
    value: c,
    label: c[0].toUpperCase() + c.slice(1),
    swatch: `var(--color-${c}-500)`,
  })),
  { value: 'yellow', label: 'Yellow', swatch: 'var(--color-yellow-400)' },
]

/** A grid of colour swatches. Fits inside a dropdown menu or a popover. */
export function ColorSchemePicker() {
  const { colorScheme, setColorScheme } = useTheme()
  return (
    <div className="grid grid-cols-6 gap-1.5 p-2" role="group" aria-label="Colour scheme">
      {SCHEMES.map(({ value, label, swatch }) => {
        const active = colorScheme === value
        return (
          <button
            key={value}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => setColorScheme(value)}
            className="size-6 rounded-full border-2 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            style={{ backgroundColor: swatch, borderColor: active ? 'var(--foreground)' : 'transparent' }}
          />
        )
      })}
    </div>
  )
}
