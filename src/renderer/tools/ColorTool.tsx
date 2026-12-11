import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { CircleAlert, Droplet, Palette, Star, Trash } from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { useToastStore } from '@/stores/toast'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  DEFAULT_COLOR,
  canonicalColor,
  colorFormatName,
  colorFormats,
  colorInputHex,
  cssColor,
  formatHex,
  formatRgba,
  parseColor,
  type Rgba
} from '@/lib/color'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input } from '@/components/ui/Input'

const COLOR_PRESETS = ['#8B7CFF', '#45D6B5', '#5AA7FF', '#F0B55A', '#FF7A9E', '#5FD6E8', '#F3F4F8', '#0B0D12']

function colorLuminance(rgba: Rgba): number {
  const channel = (value: number) => {
    const normalized = value / 255
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(rgba.r) + 0.7152 * channel(rgba.g) + 0.0722 * channel(rgba.b)
}

export function ColorTool() {
  const { t } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const recentColors = usePreferences((state) => state.recentColors)
  const favoriteColors = usePreferences((state) => state.favoriteColors)
  const addRecentColor = usePreferences((state) => state.addRecentColor)
  const toggleFavoriteColor = usePreferences((state) => state.toggleFavoriteColor)
  const clearRecentColors = usePreferences((state) => state.clearRecentColors)

  const [input, setInput] = useState('#8B7CFF')
  const [lastValid, setLastValid] = useState<Rgba>(DEFAULT_COLOR)
  const debouncedInput = useDebouncedValue(input, 600)

  const parsed = useMemo(() => parseColor(input), [input])
  const valid = parsed.ok
  const rgba = valid ? parsed.rgba : lastValid
  const canonical = canonicalColor(rgba)
  const isFavorite = favoriteColors.includes(canonical)
  const luminance = colorLuminance(rgba)
  const darkText = luminance > 0.55

  useEffect(() => {
    if (parsed.ok) setLastValid(parsed.rgba)
  }, [parsed])

  useEffect(() => {
    const result = parseColor(debouncedInput)
    if (!result.ok) return
    addRecentColor(canonicalColor(result.rgba))
  }, [addRecentColor, debouncedInput])

  const handlePick = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = parseColor(event.target.value)
    if (picked.ok) setInput(formatHex({ ...picked.rgba, a: rgba.a }, true))
  }

  const handleOpacity = (value: number) => {
    setInput(formatRgba({ ...rgba, a: value / 100 }))
  }

  const handleFavorite = () => {
    const added = toggleFavoriteColor(canonical)
    addToast(t(added ? 'toast.favoriteAdded' : 'toast.favoriteRemoved'), 'success')
  }

  const formats = colorFormats(rgba)

  return (
    <div className="space-y-3">
      <div className="grid gap-3 xl:grid-cols-[420px_minmax(0,1fr)]">
        <section className="dp-card overflow-hidden">
          <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Palette size={13} className="text-accent-strong" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {t('color.current')}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleFavorite}
              aria-pressed={isFavorite}
              aria-label={t(isFavorite ? 'color.removeFavorite' : 'color.addFavorite')}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-lg transition',
                isFavorite
                  ? 'text-warning hover:bg-warning/10'
                  : 'text-muted/50 hover:bg-hover hover:text-ink'
              )}
            >
              <Star size={14} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          </header>

          <div className="p-4">
            <div
              className="checkerboard relative h-[190px] overflow-hidden rounded-xl ring-1 ring-line"
              aria-hidden="true"
            >
              <div className="absolute inset-0" style={{ background: cssColor(rgba) }} />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-3 pt-10 text-white">
                <p className="font-mono text-[18px] font-semibold tracking-[-0.02em]">
                  {formatHex(rgba, true)}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-white/75">{formatRgba(rgba)}</p>
              </div>
              <span
                className={cn(
                  'absolute left-3 top-3 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-medium backdrop-blur-sm',
                  darkText ? 'bg-black/10 text-black/70' : 'bg-white/15 text-white/85'
                )}
              >
                {Math.round(rgba.a * 100)}%
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label
                className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-line"
                title={t('color.picker')}
              >
                <span
                  className="absolute inset-0"
                  style={{ background: formatHex(rgba, false) }}
                  aria-hidden="true"
                />
                <Droplet size={14} className={darkText ? 'text-black/55' : 'text-white/75'} />
                <input
                  type="color"
                  value={colorInputHex(rgba)}
                  onChange={handlePick}
                  aria-label={t('color.picker')}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t('color.placeholder')}
                aria-label={t('color.input')}
                spellCheck={false}
                className="dp-code h-10 flex-1 text-[12px]"
              />
              <CopyButton
                value={formatHex(rgba, true)}
                showLabel={false}
                variant="secondary"
                className="h-10 w-10"
              />
            </div>

            {!valid && input.trim() && (
              <p className="mt-2 flex items-center gap-1.5 text-[10px] text-danger" role="alert">
                <CircleAlert size={11} />
                {t('color.invalid')}
              </p>
            )}

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="color-opacity"
                  className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
                >
                  {t('color.opacity')}
                </label>
                <span className="font-mono text-[10px] tabular-nums text-muted">
                  {Math.round(rgba.a * 100)}%
                </span>
              </div>
              <input
                id="color-opacity"
                type="range"
                min={0}
                max={100}
                value={Math.round(rgba.a * 100)}
                onChange={(event) => handleOpacity(Number(event.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line-strong accent-[var(--dp-accent)]"
              />
              <div className="mt-1 flex justify-between text-[8px] text-muted/50">
                <span>0</span>
                <span>50</span>
                <span>100</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setInput(preset)}
                  aria-label={preset}
                  title={preset}
                  className="h-6 w-6 rounded-md border border-line transition hover:scale-110"
                  style={{ background: preset }}
                />
              ))}
            </div>
          </div>

          <footer className="border-t border-line px-4 py-2.5 text-[9.5px] text-muted/60">
            {t('color.alphaHint')}
          </footer>
        </section>

        <section className="dp-card flex flex-col overflow-hidden">
          <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Palette size={13} className="text-teal" aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                {t('color.formats')}
              </h2>
            </div>
            <span className="font-mono text-[9px] text-muted/60">HEX · RGB · HSL</span>
          </header>

          <div className="flex-1 divide-y divide-line">
            {formats.map((format) => (
              <div
                key={format.format}
                className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-hover"
              >
                <span className="w-12 shrink-0 rounded border border-line bg-surface px-1.5 py-0.5 text-center font-mono text-[9px] font-medium uppercase tracking-wide text-muted">
                  {colorFormatName(format.format)}
                </span>
                <code className="min-w-0 flex-1 break-all font-mono text-[12px] text-ink">
                  {format.value}
                </code>
                <CopyButton
                  value={format.value}
                  label={t('color.copyFormat', { format: colorFormatName(format.format) })}
                  showLabel={false}
                  variant="ghost"
                  size="sm"
                  className="opacity-60 transition group-hover:opacity-100"
                />
              </div>
            ))}
          </div>

          <footer className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[9px] text-muted/60">
            <span className="flex items-center gap-1.5">
              <Star size={10} className="text-warning" />
              {isFavorite ? t('color.favorites') : t('color.alphaHint')}
            </span>
            <span className="font-mono">{canonical}</span>
          </footer>
        </section>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <section className="dp-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[12px] font-semibold text-ink">{t('color.recent')}</h2>
            {recentColors.length > 0 && (
              <Button size="sm" variant="ghost" onClick={clearRecentColors} className="h-6 px-1.5">
                <Trash size={11} />
                {t('color.clearRecent')}
              </Button>
            )}
          </div>
          {recentColors.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {recentColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setInput(color)}
                  title={color}
                  aria-label={color}
                  className="group flex items-center gap-2 rounded-lg border border-line bg-surface/50 p-1.5 pr-2.5 transition hover:border-line-strong hover:bg-card-hover"
                >
                  <span
                    className="h-6 w-6 rounded-md border border-line"
                    style={{ background: color }}
                  />
                  <span className="font-mono text-[9.5px] text-muted transition group-hover:text-ink">
                    {color.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[10.5px] text-muted">
              {t('color.recentEmpty')}
            </p>
          )}
        </section>

        <section className="dp-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[12px] font-semibold text-ink">{t('color.favorites')}</h2>
            <span className="text-[9px] text-muted/60">{favoriteColors.length}</span>
          </div>
          {favoriteColors.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {favoriteColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setInput(color)}
                  title={color}
                  aria-label={color}
                  className="group flex items-center gap-2 rounded-lg border border-line bg-surface/50 p-1.5 pr-2.5 transition hover:border-line-strong hover:bg-card-hover"
                >
                  <span
                    className="h-6 w-6 rounded-md border border-line"
                    style={{ background: color }}
                  />
                  <span className="font-mono text-[9.5px] text-muted transition group-hover:text-ink">
                    {color.toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[10.5px] text-muted">
              {t('color.favoritesEmpty')}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
