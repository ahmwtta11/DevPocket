import { useEffect, useState } from 'react'
import {
  CircleAlert,
  FileUp,
  FolderOpen,
  Hash,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Trash
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import type { HashAlgorithm, PickedFile } from '@shared/ipc'
import { hashAlgorithms, hashText } from '@/lib/hash'
import { formatBytes, stripIpcError } from '@/lib/utils'
import { SegmentedTabs } from '@/components/ui/SegmentedTabs'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Textarea } from '@/components/ui/Input'

type HashMode = 'text' | 'file'

export function HashTool() {
  const { t, language } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const [mode, setMode] = useState<HashMode>('text')
  const [algorithm, setAlgorithm] = useState<HashAlgorithm>('sha256')
  const [text, setText] = useState('')
  const [textDigest, setTextDigest] = useState('')
  const [textLoading, setTextLoading] = useState(false)
  const [file, setFile] = useState<PickedFile | null>(null)
  const [fileDigest, setFileDigest] = useState('')
  const [fileLoading, setFileLoading] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  const digest = mode === 'text' ? textDigest : fileDigest
  const loading = mode === 'text' ? textLoading : fileLoading

  const algorithmLabel =
    hashAlgorithms.find((item) => item.id === algorithm)?.label ?? algorithm.toUpperCase()

  const generateTextDigest = async (nextAlgorithm: HashAlgorithm = algorithm) => {
    if (!text.trim()) {
      addToast(t('hash.emptyText'), 'error')
      return
    }
    setTextLoading(true)
    try {
      const result = await hashText(text, nextAlgorithm)
      setTextDigest(result)
    } catch {
      addToast(t('hash.fileError'), 'error')
    } finally {
      setTextLoading(false)
    }
  }

  const selectAlgorithm = (next: HashAlgorithm) => {
    setAlgorithm(next)
    if (mode === 'text' && textDigest) {
      void generateTextDigest(next)
    }
  }

  useEffect(() => {
    if (!file) return undefined
    let cancelled = false

    const run = async () => {
      if (!window.devpocket?.hashFile) {
        setFileError(t('hash.bridgeUnavailable'))
        return
      }
      setFileLoading(true)
      setFileError(null)
      try {
        const result = await window.devpocket.hashFile(file.token, algorithm)
        if (!cancelled) setFileDigest(result)
      } catch (error) {
        if (!cancelled) setFileError(stripIpcError(error) || t('hash.fileError'))
      } finally {
        if (!cancelled) setFileLoading(false)
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [algorithm, file, t])

  const pickFile = async () => {
    if (!window.devpocket?.pickFile) {
      setFileError(t('hash.bridgeUnavailable'))
      return
    }
    try {
      const picked = await window.devpocket.pickFile()
      if (picked) {
        setFile(picked)
        setFileDigest('')
        setFileError(null)
      }
    } catch (error) {
      const message = stripIpcError(error) || t('hash.selectError')
      setFileError(message)
      addToast(message, 'error')
    }
  }

  const currentError = mode === 'file' ? fileError : null

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_420px]">
      <section className="dp-card flex min-h-[460px] flex-col overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <SegmentedTabs
            options={[
              { value: 'text', label: t('hash.textTab'), icon: Hash },
              { value: 'file', label: t('hash.fileTab'), icon: FileUp }
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel={t('tool.hash.name')}
            size="sm"
          />
          <div className="flex items-center gap-1.5 text-[10px] text-muted">
            <ShieldCheck size={12} className="text-teal" />
            {mode === 'text' ? t('hash.localNote') : t('hash.fileLocalNote')}
          </div>
        </header>

        <div className="flex flex-1 flex-col p-4">
          <div className="mb-3">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {t('hash.algorithm')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {hashAlgorithms.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectAlgorithm(item.id)}
                  aria-pressed={algorithm === item.id}
                  className={
                    algorithm === item.id
                      ? 'h-8 rounded-lg border border-accent/30 bg-accent/10 px-3 font-mono text-[11px] font-medium text-accent-strong transition'
                      : 'h-8 rounded-lg border border-line bg-surface px-3 font-mono text-[11px] text-muted transition hover:border-line-strong hover:text-ink'
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'text' ? (
            <>
              <label
                htmlFor="hash-text"
                className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted"
              >
                {t('hash.textLabel')}
              </label>
              <Textarea
                id="hash-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={t('hash.textPlaceholder')}
                spellCheck={false}
                className="min-h-[250px] flex-1 resize-none font-mono text-[12px]"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => void generateTextDigest()}
                  loading={textLoading}
                  disabled={!text.trim()}
                >
                  <Hash size={14} />
                  {t('hash.hashBtn')}
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setText('')
                    setTextDigest('')
                  }}
                  disabled={!text && !textDigest}
                >
                  <Trash size={13} />
                  {t('common.clear')}
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => setText('The quick brown fox jumps over the lazy dog.')}
                >
                  <Sparkles size={13} />
                  {t('common.example')}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col">
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface/35 px-6 py-10 text-center">
                {file ? (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-teal/20 bg-teal/10 text-teal">
                      <FileUp size={22} />
                    </span>
                    <p className="mt-4 max-w-full truncate text-[13px] font-medium text-ink">
                      {file.name}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      {formatBytes(file.size, language)}
                    </p>
                    <Button variant="secondary" size="sm" onClick={pickFile} className="mt-4">
                      <FolderOpen size={13} />
                      {t('hash.fileChange')}
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-card text-muted">
                      <Hash size={22} />
                    </span>
                    <p className="mt-4 text-[13px] font-medium text-ink">{t('hash.fileNone')}</p>
                    <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-muted">
                      {t('hash.fileHint')}
                    </p>
                    <Button variant="primary" size="md" onClick={pickFile} className="mt-4">
                      <FolderOpen size={14} />
                      {t('hash.fileBtn')}
                    </Button>
                  </>
                )}
              </div>

              {file && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-surface/50 px-3 py-2 text-[10px] text-muted">
                  <MultiAlgorithmBits algorithm={algorithm} />
                  <span className="text-muted/30">·</span>
                  <span>{t('hash.lowercaseHex')}</span>
                  <span className="ml-auto flex items-center gap-1.5 text-teal">
                    <LockKeyhole size={11} />
                    {t('hash.fileLocalNote')}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="dp-card flex min-h-[460px] flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={13} className="text-teal" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('hash.result')}
            </h2>
          </div>
          <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[9px] text-muted">
            {algorithmLabel}
          </span>
        </header>

        <div className="flex flex-1 flex-col p-4">
          {loading ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <LoaderCircle size={26} className="animate-spin text-accent-strong" />
              <p className="mt-3 text-[12px] text-muted">{t('hash.hashing')}</p>
            </div>
          ) : currentError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/8 p-3.5" role="alert">
              <CircleAlert size={15} className="mt-0.5 shrink-0 text-danger" />
              <p className="text-[11px] leading-relaxed text-danger">{currentError}</p>
            </div>
          ) : digest ? (
            <>
              <div className="rounded-xl border border-line bg-surface/60 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted/70">
                    {algorithmLabel} · {digest.length * 4} bit
                  </span>
                  <CopyButton value={digest} showLabel={false} variant="ghost" size="sm" />
                </div>
                <p className="break-all font-mono text-[12px] leading-[1.75] text-ink">{digest}</p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line bg-surface/50 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-muted/70">HEX</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink">{digest.length} chars</p>
                </div>
                <div className="rounded-lg border border-line bg-surface/50 px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-muted/70">
                    {t('hash.algorithm')}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink">{algorithmLabel}</p>
                </div>
              </div>
              <p className="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-muted/70">
                <ShieldCheck size={12} className="mt-px shrink-0 text-teal" />
                {mode === 'text' ? t('hash.localNote') : t('hash.fileLocalNote')}
              </p>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-muted">
                <Hash size={21} />
              </span>
              <p className="mt-3 max-w-[230px] text-[12px] leading-relaxed text-muted">
                {mode === 'text' ? t('hash.emptyResult') : t('hash.emptyFile')}
              </p>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-[9px] text-muted/60">
          <span className="font-mono">{algorithmLabel.replace('-', '')}</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={10} className="text-teal" />
            Web Crypto · local
          </span>
        </footer>
      </section>
    </div>
  )
}

function MultiAlgorithmBits({ algorithm }: { algorithm: HashAlgorithm }) {
  const bits = algorithm === 'sha256' ? 256 : algorithm === 'sha384' ? 384 : 512
  return <span className="font-mono">{bits}-bit digest</span>
}
