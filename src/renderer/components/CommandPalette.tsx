import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bookmark,
  CornerDownLeft,
  Info,
  LayoutDashboard,
  LayoutGrid,
  Library,
  Search,
  Settings,
  Star,
  X,
  type LucideIcon
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { usePreferences } from '@/stores/preferences'
import { useUiStore } from '@/stores/ui'
import { getToolSearchFields, tools } from '@/data/tools'
import { searchItems } from '@/lib/search'
import { cn, isEditableElement } from '@/lib/utils'
import { Kbd } from './Kbd'
import { BrandMark } from './BrandMark'
import { Input } from './ui/Input'
import { Modal } from './ui/Modal'
import { IconButton } from './ui/Button'

type ResultGroup = 'recent' | 'tools' | 'pages'

interface PageCommand {
  path: string
  labelKey: 'nav.dashboard' | 'nav.allTools' | 'nav.favorites' | 'nav.recent' | 'nav.settings' | 'nav.about'
  icon: LucideIcon
}

const pageCommands: PageCommand[] = [
  { path: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { path: '/tools', labelKey: 'nav.allTools', icon: Library },
  { path: '/favorites', labelKey: 'nav.favorites', icon: Star },
  { path: '/recent', labelKey: 'nav.recent', icon: Bookmark },
  { path: '/settings', labelKey: 'nav.settings', icon: Settings },
  { path: '/about', labelKey: 'nav.about', icon: Info }
]

interface PaletteEntry {
  id: string
  group: ResultGroup
  label: string
  description?: string
  icon: LucideIcon
  iconClass?: string
  path: string
}

export function CommandPalette() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const open = useUiStore((state) => state.commandOpen)
  const openCommand = useUiStore((state) => state.openCommand)
  const closeCommand = useUiStore((state) => state.closeCommand)
  const recent = usePreferences((state) => state.recent)
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
  }, [open])

  useEffect(() => {
    const handleGlobalSearch = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openCommand()
      }
    }
    window.addEventListener('keydown', handleGlobalSearch)
    return () => window.removeEventListener('keydown', handleGlobalSearch)
  }, [openCommand])

  const entries = useMemo<PaletteEntry[]>(() => {
    const trimmed = query.trim()
    const searchPageEntries = (): PaletteEntry[] =>
      pageCommands.map((command) => ({
        id: `page-${command.path}`,
        group: 'pages',
        label: t(command.labelKey),
        icon: command.icon,
        path: command.path
      }))

    if (!trimmed) {
      const recentEntries: PaletteEntry[] = recent
        .map((item) => tools.find((tool) => tool.id === item.id))
        .filter((tool): tool is (typeof tools)[number] => Boolean(tool))
        .slice(0, 4)
        .map((tool) => ({
          id: `recent-${tool.id}`,
          group: 'recent',
          label: t(tool.nameKey),
          description: t(tool.descriptionKey),
          icon: tool.icon,
          path: tool.path
        }))

      const featured =
        recentEntries.length === 0
          ? tools.slice(0, 4).map((tool) => ({
              id: `featured-${tool.id}`,
              group: 'tools' as const,
              label: t(tool.nameKey),
              description: t(tool.descriptionKey),
              icon: tool.icon,
              path: tool.path
            }))
          : []

      return [...recentEntries, ...featured, ...searchPageEntries()]
    }

    const matchedTools = searchItems(tools, trimmed, (tool) => getToolSearchFields(tool, t))
      .slice(0, 7)
      .map((tool) => ({
        id: `search-tool-${tool.id}`,
        group: 'tools' as const,
        label: t(tool.nameKey),
        description: t(tool.descriptionKey),
        icon: tool.icon,
        path: tool.path
      }))

    const matchedPages = searchItems(pageCommands, trimmed, (command) => [t(command.labelKey)])
      .slice(0, 4)
      .map((command) => ({
        id: `search-page-${command.path}`,
        group: 'pages' as const,
        label: t(command.labelKey),
        icon: command.icon,
        path: command.path
      }))

    return [...matchedTools, ...matchedPages]
  }, [query, recent, t])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    const active = document.querySelector(`[data-command-index="${activeIndex}"]`)
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const selectEntry = (entry: PaletteEntry | undefined) => {
    if (!entry) return
    closeCommand()
    navigate(entry.path)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, Math.max(entries.length - 1, 0)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(Math.max(entries.length - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      selectEntry(entries[activeIndex])
    }
  }

  const groupLabel: Record<ResultGroup, string> = {
    recent: t('command.recent'),
    tools: t('command.tools'),
    pages: t('command.pages')
  }

  return (
    <Modal
      open={open}
      onClose={closeCommand}
      ariaLabel={t('command.title')}
      hideHeader
      hideClose
      initialFocusRef={inputRef}
      className="max-w-[610px]"
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Search size={17} className="shrink-0 text-muted" aria-hidden="true" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('command.placeholder')}
          aria-label={t('command.placeholder')}
          role="combobox"
          aria-expanded="true"
          aria-controls="command-results"
          aria-activedescendant={
            entries[activeIndex] ? `command-item-${entries[activeIndex].id}` : undefined
          }
          aria-autocomplete="list"
          className="h-9 border-0 bg-transparent px-0 text-[14px] focus:bg-transparent focus:ring-0"
        />
        <IconButton
          label={t('common.close')}
          icon={<X size={15} />}
          onClick={closeCommand}
          className="h-8 w-8"
        />
      </div>

      <div className="max-h-[430px] min-h-[240px] overflow-y-auto p-2" id="command-results" role="listbox">
        {entries.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted">
              <Search size={17} />
            </div>
            <p className="text-sm font-medium text-ink">
              {query.trim() ? t('command.noResults', { query: query.trim() }) : t('command.empty')}
            </p>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-muted">
              {t('dashboard.heroSubtitle')}
            </p>
          </div>
        ) : (
          entries.map((entry, index) => {
            const showGroup = index === 0 || entries[index - 1]?.group !== entry.group
            const Icon = entry.icon
            const isActive = index === activeIndex
            return (
              <div key={entry.id}>
                {showGroup && (
                  <p className="px-2.5 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-[0.13em] text-muted/80 first:pt-1.5">
                    {groupLabel[entry.group]}
                  </p>
                )}
                <div
                  id={`command-item-${entry.id}`}
                  data-command-index={index}
                  role="option"
                  aria-selected={isActive}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => selectEntry(entry)}
                  className={cn(
                    'group flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 transition-colors',
                    isActive ? 'bg-hover' : 'hover:bg-hover/60'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                      isActive
                        ? 'border-accent/20 bg-accent/10 text-accent-strong'
                        : 'border-line bg-surface text-muted'
                    )}
                  >
                    <Icon size={15} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-ink">
                      {entry.label}
                    </span>
                    {entry.description && (
                      <span className="mt-0.5 block truncate text-[11px] text-muted">
                        {entry.description}
                      </span>
                    )}
                  </span>
                  {isActive && (
                    <span className="flex items-center gap-1.5 text-[10px] text-muted">
                      {t('command.openHint')}
                      <CornerDownLeft size={12} />
                    </span>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-2.5">
        <div className="flex items-center gap-2 text-[10px] text-muted">
          <BrandMark size={18} />
          <span>DevPocket</span>
          <span className="text-muted/40">·</span>
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            <span className="hidden sm:inline">navigate</span>
            <Kbd>↵</Kbd>
            <span className="hidden sm:inline">open</span>
            <Kbd>esc</Kbd>
          </span>
        </div>
        <span className="hidden items-center gap-1.5 text-[10px] text-muted sm:flex">
          <LayoutGrid size={11} />{tools.length} tools
        </span>
      </div>
    </Modal>
  )
}
