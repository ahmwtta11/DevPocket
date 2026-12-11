import { useState } from 'react'
import {
  Braces,
  Check,
  CircleCheck,
  Dices,
  Download,
  FingerprintPattern,
  Hash,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash,
  X
} from 'lucide-react'
import { useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n/translations'
import { useToastStore } from '@/stores/toast'
import { saveFile } from '@/lib/file'
import { cn, formatDateTime, formatNumber, stripIpcError } from '@/lib/utils'
import {
  bcryptHash,
  bcryptVerify,
  computeHmac,
  generateApiKeys,
  generateNanoIds,
  generatePasswords,
  generateRsaKeyPair,
  generateSecureRandom,
  generateUlid,
  ulidTimestamp,
  type DigestFormat,
  type HmacAlgorithm,
  type PasswordOptions,
  type RandomFormat,
  type RsaKeyPair
} from '@/lib/security'
import {
  ChoiceChips,
  ErrorNotice,
  FieldLabel,
  Stat,
  ToolPanel
} from '@/components/tools/ToolKit'
import { Button, IconButton } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Select, Textarea } from '@/components/ui/Input'

function ToggleChip({
  label,
  value,
  onChange
}: {
  label: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={value}
      onClick={() => onChange(!value)}
      className={cn(
        'h-8 rounded-lg border px-2.5 text-[11px] font-medium transition',
        value
          ? 'border-accent/30 bg-accent/10 text-accent-strong'
          : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
      )}
    >
      {label}
    </button>
  )
}

function DownloadButton({ value, filename }: { value: string; filename: string }) {
  const { t } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const handle = async () => {
    try {
      const result = await saveFile({
        defaultName: filename,
        content: value,
        encoding: 'utf8',
        filters: [{ name: 'Text', extensions: [filename.split('.').pop() ?? 'txt'] }]
      })
      if (!result.canceled && result.fileName) {
        addToast(t('toast.saved', { name: result.fileName }), 'success')
      }
    } catch (error) {
      addToast(stripIpcError(error) || t('toast.saveFailed'), 'error')
    }
  }
  return (
    <IconButton
      label={t('common.download')}
      icon={<Download size={14} />}
      onClick={() => void handle()}
      className="h-7 w-7"
    />
  )
}

const STRENGTH_KEYS: Record<string, TranslationKey> = {
  weak: 'password.weak',
  fair: 'password.fair',
  strong: 'password.strong',
  'very-strong': 'password.veryStrong'
}

const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 20,
  count: 5,
  lowercase: true,
  uppercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: false
}

export function PasswordTool() {
  const { t, language } = useI18n()
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState(() => {
    try {
      return generatePasswords(DEFAULT_PASSWORD_OPTIONS)
    } catch {
      return null
    }
  })

  const update = (partial: Partial<PasswordOptions>) => {
    setOptions((current) => ({ ...current, ...partial }))
  }

  const generate = () => {
    try {
      setResult(generatePasswords(options))
      setError(null)
    } catch (generateError) {
      setResult(null)
      setError(generateError instanceof Error ? generateError.message : String(generateError))
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <ToolPanel icon={KeyRound} title={t('password.options')} footer={<span>{t('password.note')}</span>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <FieldLabel htmlFor="password-length">{t('common.length')}</FieldLabel>
              <Input
                id="password-length"
                type="number"
                min={4}
                max={128}
                value={options.length}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  update({ length: Number.isFinite(value) ? Math.min(128, Math.max(4, value)) : 4 })
                }}
                className="mt-2 h-9 font-mono text-[11px]"
              />
            </label>
            <label className="block">
              <FieldLabel htmlFor="password-count">{t('common.count')}</FieldLabel>
              <Input
                id="password-count"
                type="number"
                min={1}
                max={20}
                value={options.count}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  update({ count: Number.isFinite(value) ? Math.min(20, Math.max(1, value)) : 1 })
                }}
                className="mt-2 h-9 font-mono text-[11px]"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <ToggleChip label={t('password.lowercase')} value={options.lowercase} onChange={(value) => update({ lowercase: value })} />
            <ToggleChip label={t('password.uppercase')} value={options.uppercase} onChange={(value) => update({ uppercase: value })} />
            <ToggleChip label={t('password.numbers')} value={options.numbers} onChange={(value) => update({ numbers: value })} />
            <ToggleChip label={t('password.symbols')} value={options.symbols} onChange={(value) => update({ symbols: value })} />
            <ToggleChip
              label={t('password.excludeAmbiguous')}
              value={options.excludeAmbiguous}
              onChange={(value) => update({ excludeAmbiguous: value })}
            />
          </div>
          <Button variant="primary" size="md" onClick={generate} fullWidth>
            <RefreshCw size={14} />
            {t('common.generate')}
          </Button>
          {error && <ErrorNotice message={t('password.invalid')} detail={error} />}
          {result && (
            <div className="grid grid-cols-2 gap-2">
              <Stat label={t('password.entropy')} value={t('common.bits', { count: Math.round(result.entropy) })} accent />
              <Stat label={t('password.strength')} value={t(STRENGTH_KEYS[result.strength] ?? 'password.weak')} />
              <Stat label={t('password.pool')} value={formatNumber(result.poolSize, language)} />
              <Stat label={t('common.count')} value={formatNumber(result.passwords.length, language)} />
            </div>
          )}
          <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted/70">
            <ShieldCheck size={12} className="mt-px shrink-0 text-teal" />
            {t('password.secureNote')}
          </p>
        </div>
      </ToolPanel>

      <ToolPanel
        icon={KeyRound}
        title={t('common.output')}
        actions={result ? <CopyButton value={result.passwords.join('\n')} label={t('common.output')} showLabel={false} variant="ghost" size="sm" /> : null}
        footer={
          <>
            <span>{t('password.localNote')}</span>
            <span className="font-mono">crypto.getRandomValues</span>
          </>
        }
      >
        {result && result.passwords.length > 0 ? (
          <div className="space-y-1.5">
            {result.passwords.map((password, index) => (
              <div key={`${index}-${password}`} className="flex items-center gap-2 rounded-lg border border-line bg-surface/50 px-3 py-2">
                <span className="w-4 font-mono text-[9px] text-muted/40">{index + 1}</span>
                <code className="min-w-0 flex-1 break-all font-mono text-[12px] text-ink">{password}</code>
                <CopyButton value={password} label={t('common.copy')} showLabel={false} variant="ghost" size="sm" />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <KeyRound size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('password.empty')}</p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}

const RANDOM_FORMATS: RandomFormat[] = ['hex', 'base64', 'base64url', 'decimal', 'binary']

export function SecureRandomTool() {
  const { t, language } = useI18n()
  const [length, setLength] = useState(32)
  const [format, setFormat] = useState<RandomFormat>('hex')
  const [output, setOutput] = useState(() => generateSecureRandom(32, 'hex'))
  const [error, setError] = useState<string | null>(null)

  const generate = () => {
    try {
      setOutput(generateSecureRandom(length, format))
      setError(null)
    } catch (generateError) {
      setOutput('')
      setError(generateError instanceof Error ? generateError.message : String(generateError))
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <ToolPanel icon={Dices} title={t('random.options')}>
        <div className="space-y-4">
          <label className="block">
            <FieldLabel htmlFor="random-length">{t('random.bytes')}</FieldLabel>
            <Input
              id="random-length"
              type="number"
              min={1}
              max={1024}
              value={length}
              onChange={(event) => {
                const value = Number.parseInt(event.target.value, 10)
                setLength(Number.isFinite(value) ? Math.min(1024, Math.max(1, value)) : 1)
              }}
              className="mt-2 h-9 font-mono text-[11px]"
            />
          </label>
          <div>
            <FieldLabel>{t('common.format')}</FieldLabel>
            <ChoiceChips
              className="mt-2"
              options={RANDOM_FORMATS.map((value) => ({
                value,
                label: value === 'base64url' ? 'Base64URL' : value.charAt(0).toUpperCase() + value.slice(1)
              }))}
              value={format}
              onChange={setFormat}
              ariaLabel={t('common.format')}
            />
          </div>
          <Button variant="primary" size="md" onClick={generate} fullWidth>
            <Sparkles size={14} />
            {t('common.generate')}
          </Button>
          {error && <ErrorNotice message={t('random.invalid')} detail={error} />}
          <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted/70">
            <ShieldCheck size={12} className="mt-px shrink-0 text-teal" />
            {t('random.note')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('common.length')} value={formatNumber(output.length, language)} />
            <Stat label={t('random.entropy')} value={t('common.bits', { count: length * 8 })} />
          </div>
        </div>
      </ToolPanel>
      <ToolPanel
        icon={Dices}
        title={t('common.output')}
        actions={
          output ? (
            <>
              <CopyButton value={output} label={t('common.output')} showLabel={false} variant="ghost" size="sm" />
              <DownloadButton value={output} filename={`devpocket-random.${format === 'base64url' ? 'txt' : 'txt'}`} />
            </>
          ) : null
        }
        footer={
          <>
            <span>{t('random.note')}</span>
            <span className="font-mono">Web Crypto</span>
          </>
        }
      >
        {output ? (
          <pre className="min-h-[360px] flex-1 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-line bg-surface/50 p-4 font-mono text-[12px] leading-relaxed text-ink">
            {output}
          </pre>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <Dices size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('random.empty')}</p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}

export function HmacTool() {
  const { t } = useI18n()
  const [message, setMessage] = useState('')
  const [secret, setSecret] = useState('')
  const [algorithm, setAlgorithm] = useState<HmacAlgorithm>('SHA-256')
  const [format, setFormat] = useState<DigestFormat>('hex')
  const [digest, setDigest] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const compute = async () => {
    setLoading(true)
    setError(null)
    try {
      setDigest(await computeHmac(message, secret, algorithm, format))
    } catch (computeError) {
      setDigest('')
      setError(computeError instanceof Error ? computeError.message : String(computeError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_430px]">
      <ToolPanel
        icon={Hash}
        title={t('common.input')}
        actions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMessage('what do ya want for nothing?')
                setSecret('Jefe')
              }}
            >
              {t('common.example')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMessage('')
                setSecret('')
                setDigest('')
                setError(null)
              }}
            >
              <Trash size={12} />
            </Button>
          </>
        }
        footer={
          <>
            <span>{t('hmac.note')}</span>
            <span className="font-mono">HMAC</span>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <FieldLabel htmlFor="hmac-message">{t('hmac.message')}</FieldLabel>
            <Textarea
              id="hmac-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={t('hmac.messagePlaceholder')}
              spellCheck={false}
              className="mt-2 min-h-[150px] resize-none font-mono text-[12px]"
            />
          </div>
          <div>
            <FieldLabel htmlFor="hmac-secret">{t('hmac.secret')}</FieldLabel>
            <Input
              id="hmac-secret"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
              placeholder={t('hmac.secretPlaceholder')}
              spellCheck={false}
              className="mt-2 font-mono text-[12px]"
            />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[10px] text-muted">
              <span className="mb-1 block">{t('common.algorithm')}</span>
              <Select
                value={algorithm}
                onChange={(event) => setAlgorithm(event.target.value as HmacAlgorithm)}
                className="h-9 w-[150px] text-[11px]"
              >
                {(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as HmacAlgorithm[]).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </label>
            <div>
              <span className="mb-1 block text-[10px] text-muted">{t('common.format')}</span>
              <ChoiceChips
                options={[
                  { value: 'hex', label: 'Hex' },
                  { value: 'base64', label: 'Base64' }
                ]}
                value={format}
                onChange={setFormat}
                ariaLabel={t('common.format')}
              />
            </div>
          </div>
          <Button variant="primary" size="md" onClick={() => void compute()} loading={loading} disabled={!message || !secret}>
            <Hash size={14} />
            {t('hmac.compute')}
          </Button>
        </div>
      </ToolPanel>

      <ToolPanel
        icon={ShieldCheck}
        title={t('common.output')}
        actions={digest ? <CopyButton value={digest} label={t('common.output')} showLabel={false} variant="ghost" size="sm" /> : null}
        footer={
          <>
            <span>{algorithm} · {format.toUpperCase()}</span>
            <span className="font-mono">Web Crypto</span>
          </>
        }
      >
        {error ? (
          <ErrorNotice message={t('hmac.invalid')} detail={error} />
        ) : digest ? (
          <>
            <div className="rounded-xl border border-line bg-surface/50 p-3">
              <p className="break-all font-mono text-[12px] leading-[1.8] text-ink">{digest}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Stat label={t('common.length')} value={digest.length} />
              <Stat label={t('common.algorithm')} value={algorithm} />
            </div>
            <p className="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-muted/70">
              <LockKeyhole size={12} className="mt-px shrink-0 text-teal" />
              {t('hmac.note')}
            </p>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <Hash size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('hmac.empty')}</p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}

export function RsaTool() {
  const { t } = useI18n()
  const [bits, setBits] = useState(2048)
  const [keys, setKeys] = useState<RsaKeyPair | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generate = async () => {
    setLoading(true)
    setError(null)
    try {
      setKeys(await generateRsaKeyPair(bits))
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : String(generateError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <ToolPanel icon={ShieldCheck} title={t('rsa.options')}>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[10px] text-muted">
            <span>{t('common.bits')}</span>
            <Select
              value={String(bits)}
              onChange={(event) => setBits(Number(event.target.value))}
              className="h-9 w-[120px] text-[11px]"
            >
              {[2048, 3072, 4096].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </label>
          <Button variant="primary" size="md" onClick={() => void generate()} loading={loading}>
            <KeyRound size={14} />
            {t('rsa.generate')}
          </Button>
          <span className="flex items-center gap-1.5 text-[10px] text-muted">
            <LockKeyhole size={11} className="text-teal" />
            {t('rsa.note')}
          </span>
          {keys && (
            <span className="ml-auto rounded-md border border-line bg-surface px-2 py-1 font-mono text-[9px] text-muted">
              RSASSA-PKCS1-v1_5 · SHA-256 · {keys.bits} bit
            </span>
          )}
        </div>
        {error && (
          <div className="mt-3">
            <ErrorNotice message={t('rsa.invalid')} detail={error} />
          </div>
        )}
      </ToolPanel>

      {loading ? (
        <ToolPanel icon={KeyRound} title={t('common.output')}>
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <LoaderCircle size={26} className="animate-spin text-accent-strong" />
            <p className="mt-3 text-[12px] text-muted">{t('rsa.generating')}</p>
          </div>
        </ToolPanel>
      ) : keys ? (
        <div className="grid gap-3 xl:grid-cols-2">
          {[
            { title: t('rsa.publicKey'), value: keys.publicKey, filename: 'devpocket-public.pem' },
            { title: t('rsa.privateKey'), value: keys.privateKey, filename: 'devpocket-private.pem' }
          ].map((entry) => (
            <ToolPanel
              key={entry.title}
              icon={KeyRound}
              title={entry.title}
              actions={
                <>
                  <CopyButton value={entry.value} label={entry.title} showLabel={false} variant="ghost" size="sm" />
                  <DownloadButton value={entry.value} filename={entry.filename} />
                </>
              }
              footer={
                <>
                  <span>PEM · PKCS#8/SPKI</span>
                  <span className="font-mono">{t('common.localOnly')}</span>
                </>
              }
            >
              <pre className="min-h-[320px] flex-1 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-line bg-surface/50 p-3 font-mono text-[10.5px] leading-relaxed text-ink">
                {entry.value}
              </pre>
            </ToolPanel>
          ))}
        </div>
      ) : (
        <ToolPanel icon={KeyRound} title={t('common.output')}>
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <KeyRound size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('rsa.empty')}</p>
          </div>
        </ToolPanel>
      )}
    </div>
  )
}

export function BcryptTool() {
  const { t } = useI18n()
  const [mode, setMode] = useState<'hash' | 'verify'>('hash')
  const [password, setPassword] = useState('')
  const [hashInput, setHashInput] = useState('')
  const [rounds, setRounds] = useState(10)
  const [hashOutput, setHashOutput] = useState('')
  const [verified, setVerified] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = () => {
    setError(null)
    setVerified(null)
    try {
      if (mode === 'hash') {
        setHashOutput(bcryptHash(password, rounds))
      } else {
        setVerified(bcryptVerify(password, hashInput))
      }
    } catch (runError) {
      setHashOutput('')
      setError(runError instanceof Error ? runError.message : String(runError))
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_430px]">
      <ToolPanel icon={LockKeyhole} title={t('bcrypt.title')} footer={<span>{t('bcrypt.note')}</span>}>
        <div className="space-y-4">
          <ChoiceChips
            options={[
              { value: 'hash', label: t('bcrypt.hashTab') },
              { value: 'verify', label: t('bcrypt.verifyTab') }
            ]}
            value={mode}
            onChange={setMode}
            ariaLabel={t('bcrypt.mode')}
          />
          <div>
            <FieldLabel htmlFor="bcrypt-password">{t('bcrypt.password')}</FieldLabel>
            <Input
              id="bcrypt-password"
              type="text"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t('bcrypt.passwordPlaceholder')}
              className="mt-2 font-mono text-[12px]"
            />
          </div>
          {mode === 'hash' ? (
            <label className="block">
              <FieldLabel htmlFor="bcrypt-rounds">{t('bcrypt.cost')}</FieldLabel>
              <Input
                id="bcrypt-rounds"
                type="number"
                min={4}
                max={12}
                value={rounds}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  setRounds(Number.isFinite(value) ? Math.min(12, Math.max(4, value)) : 10)
                }}
                className="mt-2 h-9 w-[110px] font-mono text-[11px]"
              />
            </label>
          ) : (
            <div>
              <FieldLabel htmlFor="bcrypt-hash">{t('bcrypt.hashInput')}</FieldLabel>
              <Textarea
                id="bcrypt-hash"
                value={hashInput}
                onChange={(event) => setHashInput(event.target.value)}
                placeholder="$2b$10$..."
                spellCheck={false}
                className="mt-2 min-h-[100px] resize-none break-all font-mono text-[11px]"
              />
            </div>
          )}
          <Button
            variant="primary"
            size="md"
            onClick={run}
            disabled={!password || (mode === 'verify' && !hashInput)}
          >
            <LockKeyhole size={14} />
            {mode === 'hash' ? t('bcrypt.hash') : t('bcrypt.verify')}
          </Button>
          {error && <ErrorNotice message={t('bcrypt.invalid')} detail={error} />}
        </div>
      </ToolPanel>

      <ToolPanel
        icon={Check}
        title={t('common.output')}
        actions={hashOutput ? <CopyButton value={hashOutput} label={t('common.output')} showLabel={false} variant="ghost" size="sm" /> : null}
        footer={
          <>
            <span>bcryptjs · {mode === 'hash' ? `${rounds} rounds` : 'verify'}</span>
            <span className="font-mono">{t('common.localOnly')}</span>
          </>
        }
      >
        {mode === 'hash' && hashOutput ? (
          <>
            <div className="rounded-xl border border-line bg-surface/50 p-3">
              <p className="break-all font-mono text-[11.5px] leading-relaxed text-ink">{hashOutput}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Stat label={t('bcrypt.cost')} value={rounds} />
              <Stat label={t('common.length')} value={hashOutput.length} />
            </div>
          </>
        ) : mode === 'verify' && verified !== null ? (
          <div
            className={cn(
              'flex items-center gap-3 rounded-xl border p-4',
              verified ? 'border-teal/25 bg-teal/10' : 'border-danger/25 bg-danger/8'
            )}
          >
            {verified ? <CircleCheck size={20} className="text-teal" /> : <X size={20} className="text-danger" />}
            <div>
              <p className={cn('text-[13px] font-medium', verified ? 'text-teal' : 'text-danger')}>
                {verified ? t('bcrypt.valid') : t('bcrypt.invalidResult')}
              </p>
              <p className="mt-0.5 text-[10px] text-muted">
                {verified ? t('bcrypt.validHint') : t('bcrypt.invalidHint')}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <LockKeyhole size={22} className="text-muted/35" />
            <p className="mt-3 text-[12px] text-muted">{t('bcrypt.empty')}</p>
          </div>
        )}
      </ToolPanel>
    </div>
  )
}

const API_KEY_DEFAULTS = { prefix: 'dp', length: 32, count: 3 }

export function ApiKeyTool() {
  const { t } = useI18n()
  const [options, setOptions] = useState(API_KEY_DEFAULTS)
  const [keys, setKeys] = useState<string[]>(() => generateApiKeys(API_KEY_DEFAULTS))
  const [error, setError] = useState<string | null>(null)

  const generate = () => {
    try {
      setKeys(generateApiKeys(options))
      setError(null)
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : String(generateError))
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <ToolPanel icon={FingerprintPattern} title={t('apikey.options')}>
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="api-prefix">{t('common.prefix')}</FieldLabel>
            <Input
              id="api-prefix"
              value={options.prefix}
              onChange={(event) => setOptions((current) => ({ ...current, prefix: event.target.value }))}
              placeholder="dp"
              spellCheck={false}
              className="mt-2 font-mono text-[12px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <FieldLabel htmlFor="api-length">{t('common.length')}</FieldLabel>
              <Input
                id="api-length"
                type="number"
                min={8}
                max={128}
                value={options.length}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  setOptions((current) => ({
                    ...current,
                    length: Number.isFinite(value) ? Math.min(128, Math.max(8, value)) : 8
                  }))
                }}
                className="mt-2 h-9 font-mono text-[11px]"
              />
            </label>
            <label className="block">
              <FieldLabel htmlFor="api-count">{t('common.count')}</FieldLabel>
              <Input
                id="api-count"
                type="number"
                min={1}
                max={20}
                value={options.count}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  setOptions((current) => ({
                    ...current,
                    count: Number.isFinite(value) ? Math.min(20, Math.max(1, value)) : 1
                  }))
                }}
                className="mt-2 h-9 font-mono text-[11px]"
              />
            </label>
          </div>
          <Button variant="primary" size="md" onClick={generate} fullWidth>
            <RefreshCw size={14} />
            {t('common.generate')}
          </Button>
          {error && <ErrorNotice message={t('apikey.invalid')} detail={error} />}
          <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted/70">
            <ShieldCheck size={12} className="mt-px shrink-0 text-teal" />
            {t('apikey.note')}
          </p>
        </div>
      </ToolPanel>
      <ToolPanel
        icon={FingerprintPattern}
        title={t('common.output')}
        actions={keys.length > 0 ? <CopyButton value={keys.join('\n')} label={t('common.output')} showLabel={false} variant="ghost" size="sm" /> : null}
        footer={
          <>
            <span>{t('apikey.note')}</span>
            <span className="font-mono">Base62 · crypto</span>
          </>
        }
      >
        <div className="space-y-1.5">
          {keys.map((key, index) => (
            <div key={`${index}-${key}`} className="flex items-center gap-2 rounded-lg border border-line bg-surface/50 px-3 py-2">
              <span className="w-4 font-mono text-[9px] text-muted/40">{index + 1}</span>
              <code className="min-w-0 flex-1 break-all font-mono text-[11.5px] text-ink">{key}</code>
              <CopyButton value={key} label={t('common.copy')} showLabel={false} variant="ghost" size="sm" />
            </div>
          ))}
        </div>
      </ToolPanel>
    </div>
  )
}

const NANOID_ALPHABET = '_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function NanoIdTool() {
  const { t } = useI18n()
  const [alphabet, setAlphabet] = useState(NANOID_ALPHABET)
  const [size, setSize] = useState(21)
  const [count, setCount] = useState(5)
  const [ids, setIds] = useState<string[]>(() => generateNanoIds(NANOID_ALPHABET, 21, 5))
  const [error, setError] = useState<string | null>(null)

  const generate = () => {
    try {
      setIds(generateNanoIds(alphabet, size, count))
      setError(null)
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : String(generateError))
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <ToolPanel icon={Braces} title={t('nanoid.options')}>
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="nanoid-alphabet">{t('nanoid.alphabet')}</FieldLabel>
            <Textarea
              id="nanoid-alphabet"
              value={alphabet}
              onChange={(event) => setAlphabet(event.target.value)}
              spellCheck={false}
              className="mt-2 min-h-[90px] resize-none break-all font-mono text-[11px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <FieldLabel htmlFor="nanoid-size">{t('common.length')}</FieldLabel>
              <Input
                id="nanoid-size"
                type="number"
                min={1}
                max={128}
                value={size}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  setSize(Number.isFinite(value) ? Math.min(128, Math.max(1, value)) : 1)
                }}
                className="mt-2 h-9 font-mono text-[11px]"
              />
            </label>
            <label className="block">
              <FieldLabel htmlFor="nanoid-count">{t('common.count')}</FieldLabel>
              <Input
                id="nanoid-count"
                type="number"
                min={1}
                max={20}
                value={count}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  setCount(Number.isFinite(value) ? Math.min(20, Math.max(1, value)) : 1)
                }}
                className="mt-2 h-9 font-mono text-[11px]"
              />
            </label>
          </div>
          <Button variant="primary" size="md" onClick={generate} fullWidth>
            <RefreshCw size={14} />
            {t('common.generate')}
          </Button>
          {error && <ErrorNotice message={t('nanoid.invalid')} detail={error} />}
          <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted/70">
            <ShieldCheck size={12} className="mt-px shrink-0 text-teal" />
            {t('nanoid.note')}
          </p>
        </div>
      </ToolPanel>
      <ToolPanel
        icon={Braces}
        title={t('common.output')}
        actions={ids.length > 0 ? <CopyButton value={ids.join('\n')} label={t('common.output')} showLabel={false} variant="ghost" size="sm" /> : null}
        footer={
          <>
            <span>{t('nanoid.note')}</span>
            <span className="font-mono">nanoid</span>
          </>
        }
      >
        <div className="space-y-1.5">
          {ids.map((id, index) => (
            <div key={`${index}-${id}`} className="flex items-center gap-2 rounded-lg border border-line bg-surface/50 px-3 py-2">
              <span className="w-4 font-mono text-[9px] text-muted/40">{index + 1}</span>
              <code className="min-w-0 flex-1 break-all font-mono text-[11.5px] text-ink">{id}</code>
              <CopyButton value={id} label={t('common.copy')} showLabel={false} variant="ghost" size="sm" />
            </div>
          ))}
        </div>
      </ToolPanel>
    </div>
  )
}

export function UlidTool() {
  const { t, language } = useI18n()
  const [count, setCount] = useState(5)
  const [ids, setIds] = useState<string[]>(() => Array.from({ length: 5 }, () => generateUlid()))
  const now = new Date()
  const generate = () => setIds(Array.from({ length: count }, () => generateUlid()))

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <ToolPanel icon={FingerprintPattern} title={t('ulid.options')}>
        <div className="space-y-4">
          <label className="block">
            <FieldLabel htmlFor="ulid-count">{t('common.count')}</FieldLabel>
            <Input
              id="ulid-count"
              type="number"
              min={1}
              max={20}
              value={count}
              onChange={(event) => {
                const value = Number.parseInt(event.target.value, 10)
                setCount(Number.isFinite(value) ? Math.min(20, Math.max(1, value)) : 1)
              }}
              className="mt-2 h-9 w-[110px] font-mono text-[11px]"
            />
          </label>
          <Button variant="primary" size="md" onClick={generate} fullWidth>
            <RefreshCw size={14} />
            {t('common.generate')}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('ulid.time')} value={formatDateTime(now, language, { timeStyle: 'medium' })} />
            <Stat label={t('ulid.sortable')} value={t('common.yes')} />
          </div>
          <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted/70">
            <ShieldCheck size={12} className="mt-px shrink-0 text-teal" />
            {t('ulid.note')}
          </p>
        </div>
      </ToolPanel>
      <ToolPanel
        icon={FingerprintPattern}
        title={t('common.output')}
        actions={ids.length > 0 ? <CopyButton value={ids.join('\n')} label={t('common.output')} showLabel={false} variant="ghost" size="sm" /> : null}
        footer={
          <>
            <span>{t('ulid.note')}</span>
            <span className="font-mono">Crockford Base32</span>
          </>
        }
      >
        <div className="space-y-1.5">
          {ids.map((id, index) => {
            const timestamp = ulidTimestamp(id)
            return (
              <div key={`${index}-${id}`} className="rounded-lg border border-line bg-surface/50 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="w-4 font-mono text-[9px] text-muted/40">{index + 1}</span>
                  <code className="min-w-0 flex-1 break-all font-mono text-[11.5px] text-ink">{id}</code>
                  <CopyButton value={id} label={t('common.copy')} showLabel={false} variant="ghost" size="sm" />
                </div>
                {timestamp && (
                  <p className="mt-0.5 pl-6 font-mono text-[9px] text-muted/60">
                    {formatDateTime(timestamp, language, { dateStyle: 'medium', timeStyle: 'medium' })}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </ToolPanel>
    </div>
  )
}
