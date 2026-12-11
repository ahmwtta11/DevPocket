import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Download, FileUp, Plus, Trash2 } from 'lucide-react'
import { useI18n } from '@/i18n'
import type { Language } from '@/i18n/translations'
import { cn, formatBytes } from '@/lib/utils'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { ToolPanel } from './ToolKit'

export function bi(language: Language, en: string, tr: string): string {
  return language === 'tr' ? tr : en
}

export function Pane({
  title,
  icon,
  actions,
  footer,
  children,
  className,
  bodyClassName
}: {
  bodyClassName?: string
  title: ReactNode
  icon?: Parameters<typeof ToolPanel>[0]['icon']
  actions?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <ToolPanel title={title} icon={icon} actions={actions} footer={footer} className={className} bodyClassName={bodyClassName}>
      {children}
    </ToolPanel>
  )
}

export function TextPane({
  title,
  icon,
  value,
  onChange,
  placeholder,
  rows = 14,
  actions,
  footer,
  mono = true,
  readOnly = false
}: {
  title: ReactNode
  icon?: Parameters<typeof ToolPanel>[0]['icon']
  value: string
  onChange?: (value: string) => void
  placeholder?: string
  rows?: number
  actions?: ReactNode
  footer?: ReactNode
  mono?: boolean
  readOnly?: boolean
}) {
  return (
    <Pane title={title} icon={icon} actions={actions} footer={footer} bodyClassName="p-3">
      <Textarea
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        spellCheck={false}
        style={{ minHeight: rows * 22 }}
        className={cn(
          'flex-1 resize-y bg-surface/60 text-[12px]',
          mono ? 'font-mono leading-relaxed' : 'leading-relaxed'
        )}
      />
    </Pane>
  )
}

export function ResultPane({
  title,
  icon,
  value,
  empty,
  actions,
  footer,
  error,
  mono = true,
  onDownload,
  children
}: {
  title: ReactNode
  icon?: Parameters<typeof ToolPanel>[0]['icon']
  value?: string
  empty?: ReactNode
  actions?: ReactNode
  footer?: ReactNode
  error?: string | null
  mono?: boolean
  onDownload?: () => void
  children?: ReactNode
}) {
  const { t } = useI18n()
  return (
    <Pane
      title={title}
      icon={icon}
      actions={
        <>
          {value ? <CopyButton value={value} showLabel={false} variant="ghost" size="sm" /> : null}
          {onDownload && value ? (
            <IconButton
              label={t('common.download')}
              icon={<Download size={14} />}
              onClick={onDownload}
              className="h-7 w-7"
            />
          ) : null}
          {actions}
        </>
      }
      footer={footer}
      bodyClassName="p-3"
    >
      {error ? (
        <div className="rounded-xl border border-danger/20 bg-danger/8 p-3 text-[11px] leading-relaxed text-danger">
          {error}
        </div>
      ) : children ? (
        children
      ) : value ? (
        <pre
          className={cn(
            'max-h-[560px] min-h-[220px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 text-[12px] leading-relaxed text-ink',
            mono && 'font-mono'
          )}
        >
          {value}
        </pre>
      ) : (
        <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/30 px-5 py-10 text-center">
          <p className="text-[12px] text-muted">{empty ?? t('common.outputEmpty')}</p>
        </div>
      )}
    </Pane>
  )
}

export function FileDrop({
  accept,
  onFile,
  label,
  hint,
  multiple = false,
  files,
  onClear
}: {
  accept?: string
  onFile: (files: File[]) => void
  label?: string
  hint?: string
  multiple?: boolean
  files?: File[]
  onClear?: () => void
}) {
  const { t, language } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return
    onFile(Array.from(list))
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          handleFiles(event.dataTransfer.files)
        }}
        className={cn(
          'flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition',
          dragging ? 'border-accent/60 bg-accent/10' : 'border-line-strong bg-surface/40 hover:border-accent/35 hover:bg-surface'
        )}
      >
        <FileUp size={20} className="text-accent-strong" aria-hidden="true" />
        <span className="text-[12px] font-medium text-ink">
          {label ?? bi(language, 'Drop a file here or choose one', 'Dosyayı buraya bırak veya seç')}
        </span>
        <span className="text-[10px] text-muted">{hint ?? bi(language, 'Files stay on this computer.', 'Dosyalar bu bilgisayarda kalır.')}</span>
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      {files && files.length > 0 && (
        <div className="space-y-1">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface/50 px-2.5 py-1.5 text-[11px]"
            >
              <span className="min-w-0 flex-1 truncate text-ink">{file.name}</span>
              <span className="shrink-0 font-mono text-[10px] text-muted">{formatBytes(file.size, language)}</span>
              {onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  aria-label={t('common.clear')}
                  className="flex h-5 w-5 items-center justify-center rounded text-muted hover:bg-hover hover:text-danger"
                >
                  <Trash2 size={11} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  unit = ''
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  unit?: string
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
        <span>{label}</span>
        <span className="font-mono text-[10px] normal-case tracking-normal text-ink">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line accent-[var(--dp-accent)]"
      />
    </label>
  )
}

export function SelectRow({
  label,
  value,
  onChange,
  options
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
      {label}
      <Select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-8 w-full text-[11px] normal-case tracking-normal"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </label>
  )
}

export function CheckRow({
  label,
  checked,
  onChange
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-3.5 w-3.5 cursor-pointer accent-[var(--dp-accent)]"
      />
      {label}
    </label>
  )
}

export function NumberRow({
  label,
  value,
  min,
  max,
  onChange
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
      {label}
      <Input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number.parseInt(event.target.value, 10)
          onChange(Number.isFinite(next) ? Math.min(max, Math.max(min, next)) : min)
        }}
        className="mt-1 h-8 w-full font-mono text-[11px]"
      />
    </label>
  )
}

export function FieldRow({
  label,
  value,
  onChange,
  placeholder,
  mono = false,
  type = 'text'
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  mono?: boolean
  type?: string
}) {
  return (
    <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
      {label}
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn('mt-1 h-8 w-full text-[12px] normal-case tracking-normal', mono && 'font-mono')}
      />
    </label>
  )
}

export function CopyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface/50 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
        <CopyButton value={value} showLabel={false} variant="ghost" size="sm" className="h-6 w-6" />
      </div>
      <p className="mt-1 break-all font-mono text-[11.5px] text-ink">{value || '—'}</p>
    </div>
  )
}

export interface Pair {
  key: string
  value: string
}

export function KeyValueEditor({
  rows,
  onChange,
  keyLabel,
  valueLabel,
  addLabel
}: {
  rows: Pair[]
  onChange: (rows: Pair[]) => void
  keyLabel: string
  valueLabel: string
  addLabel: string
}) {
  return (
    <div className="space-y-1.5">
      {rows.map((row, index) => (
        <div key={index} className="flex items-center gap-1.5">
          <Input
            value={row.key}
            placeholder={keyLabel}
            aria-label={keyLabel}
            onChange={(event) => {
              const next = [...rows]
              next[index] = { ...row, key: event.target.value }
              onChange(next)
            }}
            className="h-8 flex-1 font-mono text-[11px]"
          />
          <Input
            value={row.value}
            placeholder={valueLabel}
            aria-label={valueLabel}
            onChange={(event) => {
              const next = [...rows]
              next[index] = { ...row, value: event.target.value }
              onChange(next)
            }}
            className="h-8 flex-1 font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={() => onChange(rows.filter((_, position) => position !== index))}
            aria-label="remove"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-hover hover:text-danger"
          >
            <Trash2 size={12} />
          </button>
        </div>
      ))}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onChange([...rows, { key: '', value: '' }])}
        className="w-full"
      >
        <Plus size={12} />
        {addLabel}
      </Button>
    </div>
  )
}

export function PreviewFrame({
  html,
  title,
  className
}: {
  html: string
  title: string
  className?: string
}) {
  return (
    <iframe
      title={title}
      sandbox=""
      srcDoc={html}
      className={cn('h-full min-h-[360px] w-full rounded-xl border border-line bg-white', className)}
    />
  )
}

export function StatGrid({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-line bg-surface/50 px-3 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted/70">{item.label}</p>
          <p className="mt-0.5 truncate font-mono text-[13px] font-medium text-ink">{item.value}</p>
        </div>
      ))}
    </div>
  )
}

export function useLocalList<T extends { id: string }>(storageKey: string, initial: T[]) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return initial
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as T[]) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items))
    } catch {
      // Storage may be full or disabled. The in-memory list still works.
    }
  }, [storageKey, items])

  const add = useCallback((item: T) => setItems((list) => [item, ...list]), [])
  const remove = useCallback((id: string) => setItems((list) => list.filter((item) => item.id !== id)), [])
  const update = useCallback(
    (id: string, patch: Partial<T>) =>
      setItems((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item))),
    []
  )

  return { items, setItems, add, remove, update }
}

export function useFileInput(onFiles: (files: File[]) => void) {
  const input = useRef<HTMLInputElement>(null)
  return {
    input,
    open: () => input.current?.click(),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      if (event.target.files) onFiles(Array.from(event.target.files))
      event.target.value = ''
    }
  }
}

export function downloadText(name: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
