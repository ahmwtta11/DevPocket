import { useMemo, useState } from 'react'
import {
  Braces,
  FileJson,
  FileText,
  Globe,
  Image as ImageIcon,
  Link,
  ListFilter,
  LoaderCircle,
  Play,
  Search,
  Sparkles,
  Terminal,
  Webhook
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { useToastStore } from '@/stores/toast'
import { stripIpcError } from '@/lib/utils'
import {
  buildQueryString,
  buildRobotsTxt,
  buildWebhookPayload,
  curlToFetch,
  curlToGo,
  curlToHttpie,
  curlToPython,
  detectBodyKind,
  extractOpenGraph,
  formatJsonBody,
  headerHint,
  parseCurl,
  parseOpenApi,
  parseQueryString,
  parseRawHeaders,
  parseUrlParts,
  type HeaderEntry,
  type WebhookProvider
} from '@/lib/apiTools'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { ChoiceChips, FieldLabel, Stat } from '@/components/tools/ToolKit'
import {
  bi,
  CheckRow,
  CopyField,
  FieldRow,
  KeyValueEditor,
  Pane,
  ResultPane,
  TextPane,
  downloadText,
  type Pair
} from '@/components/tools/Workbench'

const defaultHeaders: Pair[] = [{ key: 'Accept', value: 'application/json' }]

export function HttpRequestTool() {
  const { language } = useI18n()
  const addToast = useToastStore((state) => state.addToast)
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('https://api.github.com/repos/electron/electron')
  const [headers, setHeaders] = useState<Pair[]>(defaultHeaders)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [response, setResponse] = useState<Awaited<ReturnType<typeof window.devpocket.httpRequest>> | null>(null)

  const send = async () => {
    setLoading(true)
    setError(null)
    try {
      if (!window.devpocket?.httpRequest) throw new Error('The request bridge is not available.')
      const result = await window.devpocket.httpRequest({
        method,
        url,
        headers: headers
          .filter((header) => header.key.trim())
          .map((header) => ({ name: header.key, value: header.value })) as HeaderEntry[],
        body: body || undefined
      })
      setResponse(result)
      addToast(bi(language, `Response received: ${result.status}`, `Yanıt alındı: ${result.status}`), 'success')
    } catch (requestError) {
      setResponse(null)
      setError(stripIpcError(requestError))
    } finally {
      setLoading(false)
    }
  }

  const prettyBody = response
    ? detectBodyKind(response.contentType, response.body) === 'json'
      ? formatJsonBody(response.body)
      : response.body
    : ''

  return (
    <div className="space-y-3">
      <Pane
        title={bi(language, 'Request', 'İstek')}
        icon={Globe}
        actions={
          <Button variant="primary" size="sm" onClick={() => void send()} loading={loading}>
            {loading ? <LoaderCircle size={13} /> : <Play size={13} />}
            {bi(language, 'Send', 'Gönder')}
          </Button>
        }
        footer={
          <>
            <span>{bi(language, 'Requests leave this computer only when you press Send.', 'İstekler yalnızca Gönder’e bastığında bu bilgisayardan çıkar.')}</span>
            <span className="font-mono">20s</span>
          </>
        }
      >
        <div className="grid gap-2 sm:grid-cols-[110px_minmax(0,1fr)]">
          <Select value={method} onChange={(event) => setMethod(event.target.value)} className="h-9 font-mono text-[12px]">
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <Input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://api.example.com/items"
            className="h-9 font-mono text-[12px]"
          />
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div>
            <FieldLabel>{bi(language, 'Headers', 'Başlıklar')}</FieldLabel>
            <div className="mt-1.5">
              <KeyValueEditor
                rows={headers}
                onChange={setHeaders}
                keyLabel="Name"
                valueLabel="Value"
                addLabel={bi(language, 'Add header', 'Başlık ekle')}
              />
            </div>
          </div>
          <div>
            <FieldLabel>{bi(language, 'Body', 'Gövde')}</FieldLabel>
            <Textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder='{"hello": "world"}'
              spellCheck={false}
              className="mt-1.5 min-h-[118px] font-mono text-[11.5px]"
            />
          </div>
        </div>
      </Pane>

      {error && (
        <div className="rounded-xl border border-danger/20 bg-danger/8 p-3 text-[11px] leading-relaxed text-danger">{error}</div>
      )}

      {response && (
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
          <ResultPane
            title={bi(language, 'Response body', 'Yanıt gövdesi')}
            icon={Braces}
            value={prettyBody}
            mono={detectBodyKind(response.contentType, response.body) !== 'html'}
          />
          <Pane title={bi(language, 'Details', 'Ayrıntılar')} icon={ListFilter}>
            <div className="grid grid-cols-2 gap-2">
              <Stat label={bi(language, 'Status', 'Durum')} value={response.status} accent />
              <Stat label={bi(language, 'Time', 'Süre')} value={`${response.timeMs} ms`} />
              <Stat label={bi(language, 'Size', 'Boyut')} value={`${response.size} B`} />
              <Stat label={bi(language, 'Headers', 'Başlık')} value={response.headers.length} />
            </div>
            <div className="mt-3 max-h-[340px] space-y-1 overflow-auto rounded-lg border border-line bg-surface/40 p-2">
              {response.headers.map((header) => (
                <div key={header.name} className="text-[10.5px] leading-relaxed">
                  <span className="font-mono text-accent-strong">{header.name}</span>
                  <span className="text-muted">: </span>
                  <span className="break-all font-mono text-ink/85">{header.value}</span>
                </div>
              ))}
            </div>
          </Pane>
        </div>
      )}
    </div>
  )
}

export function ApiResponseViewerTool() {
  const { language } = useI18n()
  const [raw, setRaw] = useState(
    'HTTP/1.1 200 OK\nContent-Type: application/json\nCache-Control: no-store\n\n{\n  "id": 1,\n  "name": "DevPocket",\n  "ok": true\n}'
  )

  const parsed = useMemo(() => {
    const normalized = raw.replace(/\r\n/g, '\n')
    const split = normalized.indexOf('\n\n')
    const head = split >= 0 ? normalized.slice(0, split) : normalized
    const body = split >= 0 ? normalized.slice(split + 2) : ''
    const lines = head.split('\n').filter(Boolean)
    const statusLine = lines[0] ?? ''
    const status = statusLine.match(/HTTP\/[\d.]+\s+(\d{3})\s*(.*)/)
    const headers = parseRawHeaders(lines.slice(1).join('\n')).headers
    const contentType = headers.find((header) => header.name.toLowerCase() === 'content-type')?.value ?? ''
    const kind = detectBodyKind(contentType, body)
    return {
      status: status ? Number(status[1]) : 0,
      statusText: status?.[2] ?? '',
      headers,
      body: kind === 'json' ? formatJsonBody(body) : body,
      kind
    }
  }, [raw])

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title={bi(language, 'Raw response', 'Ham yanıt')}
        icon={Terminal}
        value={raw}
        onChange={setRaw}
        rows={20}
        placeholder={'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{}'}
      />
      <ResultPane
        title={bi(language, 'Parsed response', 'Ayrıştırılmış yanıt')}
        icon={Braces}
        value={parsed.body}
        error={raw.trim() && parsed.status === 0 ? bi(language, 'The status line was not found.', 'Durum satırı bulunamadı.') : null}
        footer={
          <>
            <span>{parsed.status ? `${parsed.status} ${parsed.statusText}` : '—'}</span>
            <span className="font-mono">{parsed.headers.length} headers</span>
          </>
        }
      >
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            {parsed.status > 0 && (
              <span
                className={
                  parsed.status < 300
                    ? 'rounded-md bg-success/10 px-2 py-1 font-mono text-[10px] text-success'
                    : parsed.status < 400
                      ? 'rounded-md bg-warning/10 px-2 py-1 font-mono text-[10px] text-warning'
                      : 'rounded-md bg-danger/10 px-2 py-1 font-mono text-[10px] text-danger'
                }
              >
                {parsed.status} {parsed.statusText}
              </span>
            )}
            <span className="rounded-md bg-accent/10 px-2 py-1 font-mono text-[10px] text-accent-strong">{parsed.kind.toUpperCase()}</span>
          </div>
          <div className="max-h-[160px] space-y-0.5 overflow-auto rounded-lg border border-line bg-surface/40 p-2">
            {parsed.headers.map((header, index) => (
              <p key={`${header.name}-${index}`} className="text-[10.5px] leading-relaxed">
                <span className="font-mono text-accent-strong">{header.name}</span>
                <span className="text-muted">: </span>
                <span className="break-all font-mono text-ink/85">{header.value}</span>
              </p>
            ))}
            {parsed.headers.length === 0 && <p className="text-[10px] text-muted">{bi(language, 'No headers.', 'Başlık yok.')}</p>}
          </div>
          <pre className="min-h-[180px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-3 font-mono text-[11.5px] leading-relaxed text-ink">
            {parsed.body}
          </pre>
        </div>
      </ResultPane>
    </div>
  )
}

export function WebhookPayloadTool() {
  const { language } = useI18n()
  const [provider, setProvider] = useState<WebhookProvider>('github')
  const [event, setEvent] = useState('opened')
  const [message, setMessage] = useState('')
  const [output, setOutput] = useState(() => buildWebhookPayload('github', 'opened', ''))

  const generate = () => setOutput(buildWebhookPayload(provider, event, message))

  return (
    <div className="grid gap-3 xl:grid-cols-[340px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Payload options', 'Yük seçenekleri')} icon={Webhook}>
        <div className="space-y-3">
          <div>
            <FieldLabel>{bi(language, 'Provider', 'Sağlayıcı')}</FieldLabel>
            <ChoiceChips
              className="mt-1.5"
              ariaLabel="provider"
              value={provider}
              onChange={(value) => setProvider(value)}
              options={[
                { value: 'github', label: 'GitHub' },
                { value: 'stripe', label: 'Stripe' },
                { value: 'generic', label: bi(language, 'Generic', 'Genel') }
              ]}
            />
          </div>
          <FieldRow
            label={bi(language, 'Event', 'Olay')}
            value={event}
            onChange={setEvent}
            placeholder={provider === 'stripe' ? 'payment_intent.succeeded' : 'opened'}
            mono
          />
          <FieldRow
            label={bi(language, 'Message or title', 'Mesaj veya başlık')}
            value={message}
            onChange={setMessage}
            placeholder={bi(language, 'Optional text', 'İsteğe bağlı metin')}
          />
          <Button variant="primary" size="md" fullWidth onClick={generate}>
            <Sparkles size={14} />
            {bi(language, 'Generate payload', 'Yük oluştur')}
          </Button>
          <p className="text-[10px] leading-relaxed text-muted/70">
            {bi(
              language,
              'The payload is created locally. Random values are new on every run.',
              'Yük yerel olarak üretilir. Rastgele değerler her çalıştırmada yenilenir.'
            )}
          </p>
        </div>
      </Pane>
      <ResultPane
        title={bi(language, 'JSON payload', 'JSON yükü')}
        icon={Braces}
        value={output}
        onDownload={() => downloadText('webhook-payload.json', output, 'application/json')}
      />
    </div>
  )
}

export function OgPreviewTool() {
  const { language } = useI18n()
  const [html, setHtml] = useState(
    '<html><head>\n<meta property="og:title" content="DevPocket">\n<meta property="og:description" content="A fast, private developer toolkit.">\n<meta property="og:image" content="https://example.com/card.png">\n<meta property="og:site_name" content="DevPocket">\n</head></html>'
  )
  const data = extractOpenGraph(html)
  const image = data.image || data.twitterImage

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title={bi(language, 'HTML source', 'HTML kaynağı')}
        icon={FileText}
        value={html}
        onChange={setHtml}
        rows={20}
        placeholder={bi(language, 'Paste the page head here', 'Sayfa başını buraya yapıştır')}
      />
      <Pane title={bi(language, 'Link card preview', 'Bağlantı kartı önizlemesi')} icon={ImageIcon}>
        <div className="mx-auto w-full max-w-[520px] overflow-hidden rounded-2xl border border-line bg-card shadow-[0_18px_40px_rgba(0,0,0,0.18)]">
          <div className="checkerboard flex aspect-[1.91/1] items-center justify-center overflow-hidden border-b border-line">
            {image ? (
              <img src={image} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImageIcon size={34} className="text-muted/40" />
            )}
          </div>
          <div className="space-y-1.5 p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{data.siteName || 'example.com'}</p>
            <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink">{data.title || bi(language, 'No title', 'Başlık yok')}</p>
            <p className="line-clamp-3 text-[12px] leading-relaxed text-muted">{data.description || bi(language, 'No description', 'Açıklama yok')}</p>
            <p className="truncate pt-1 font-mono text-[10px] text-muted/60">{data.url || '—'}</p>
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <CopyField label="og:title" value={data.title} />
          <CopyField label="og:type" value={data.type} />
          <CopyField label="og:image" value={image} />
          <CopyField label="twitter:card" value={data.twitterCard} />
        </div>
      </Pane>
    </div>
  )
}

export function UrlParserTool() {
  const { language } = useI18n()
  const [input, setInput] = useState('https://user:pass@example.com:8443/path/page?tab=1&lang=tr#section')
  const parts = parseUrlParts(input)
  const query = parts ? parseQueryString(parts.query) : []
  const rows: { label: string; value: string }[] = parts
    ? [
        { label: bi(language, 'Protocol', 'Protokol'), value: parts.protocol },
        { label: bi(language, 'Hostname', 'Sunucu adı'), value: parts.hostname },
        { label: bi(language, 'Port', 'Bağlantı noktası'), value: parts.port },
        { label: bi(language, 'Path', 'Yol'), value: parts.pathname },
        { label: bi(language, 'Query', 'Sorgu'), value: parts.query },
        { label: bi(language, 'Fragment', 'Parça'), value: parts.hash },
        { label: bi(language, 'Username', 'Kullanıcı adı'), value: parts.username },
        { label: bi(language, 'Origin', 'Köken'), value: parts.origin }
      ]
    : []

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Pane title={bi(language, 'URL input', 'URL girdisi')} icon={Link}>
        <Input value={input} onChange={(event) => setInput(event.target.value)} className="font-mono text-[12px]" placeholder="https://example.com" />
        {!parts && input.trim() && (
          <p className="mt-2 text-[11px] text-danger">{bi(language, 'This URL cannot be parsed.', 'Bu URL ayrıştırılamadı.')}</p>
        )}
        <div className="mt-3 space-y-2">
          {rows.map((row) => (
            <CopyField key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      </Pane>
      <Pane title={bi(language, 'Query parameters', 'Sorgu parametreleri')} icon={ListFilter}>
        <div className="space-y-1">
          {query.map((row, index) => (
            <div key={`${row.key}-${index}`} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface/50 px-2.5 py-1.5">
              <span className="truncate font-mono text-[11px] text-accent-strong">{row.key}</span>
              <span className="truncate font-mono text-[11px] text-ink">{row.value || '—'}</span>
            </div>
          ))}
          {query.length === 0 && <p className="text-[11px] text-muted">{bi(language, 'No query parameters.', 'Sorgu parametresi yok.')}</p>}
        </div>
      </Pane>
    </div>
  )
}

export function HttpHeaderAnalyzerTool() {
  const { language } = useI18n()
  const [input, setInput] = useState(
    'Content-Type: application/json; charset=utf-8\nCache-Control: no-store\nX-Content-Type-Options: nosniff\nStrict-Transport-Security: max-age=31536000\nContent-Type: text/html'
  )
  const analyzed = parseRawHeaders(input)
  const security = [
    { name: 'strict-transport-security', label: 'HSTS' },
    { name: 'content-security-policy', label: 'CSP' },
    { name: 'x-content-type-options', label: 'nosniff' },
    { name: 'x-frame-options', label: 'Frame options' },
    { name: 'referrer-policy', label: 'Referrer policy' }
  ].map((item) => ({
    ...item,
    present: analyzed.headers.some((header) => header.name.toLowerCase() === item.name)
  }))

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title={bi(language, 'Raw headers', 'Ham başlıklar')}
        icon={ListFilter}
        value={input}
        onChange={setInput}
        rows={18}
        placeholder={'Content-Type: application/json\nCache-Control: no-store'}
        footer={<span>{analyzed.headers.length} {bi(language, 'headers', 'başlık')}</span>}
      />
      <Pane title={bi(language, 'Analysis', 'Analiz')} icon={Search}>
        <div className="space-y-1.5">
          {analyzed.headers.map((header, index) => {
            const hint = headerHint(header.name)
            return (
              <div key={`${header.name}-${index}`} className="rounded-lg border border-line bg-surface/50 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-accent-strong">{header.name}</span>
                  <span className="truncate font-mono text-[10.5px] text-ink/80">{header.value}</span>
                </div>
                {hint && <p className="mt-1 text-[10px] leading-relaxed text-muted">{hint}</p>}
              </div>
            )
          })}
          {analyzed.headers.length === 0 && <p className="text-[11px] text-muted">{bi(language, 'No headers found.', 'Başlık bulunamadı.')}</p>}
        </div>
        {(analyzed.duplicates.length > 0 || analyzed.issues.length > 0) && (
          <div className="mt-3 space-y-2">
            {analyzed.duplicates.length > 0 && (
              <p className="rounded-lg bg-warning/10 px-2.5 py-2 text-[10.5px] text-warning">
                {bi(language, 'Repeated header: ', 'Yinelenen başlık: ')}
                {analyzed.duplicates.join(', ')}
              </p>
            )}
            {analyzed.issues.length > 0 && (
              <p className="rounded-lg bg-danger/8 px-2.5 py-2 text-[10.5px] text-danger">
                {bi(language, 'Malformed lines: ', 'Bozuk satırlar: ')}
                {analyzed.issues.join(' · ')}
              </p>
            )}
          </div>
        )}
        <div className="mt-3 space-y-1.5">
          <FieldLabel>{bi(language, 'Security headers', 'Güvenlik başlıkları')}</FieldLabel>
          {security.map((item) => (
            <div key={item.name} className="flex items-center justify-between text-[11px]">
              <span className="font-mono text-muted">{item.label}</span>
              <span className={item.present ? 'text-success' : 'text-muted/60'}>
                {item.present ? bi(language, 'present', 'var') : bi(language, 'missing', 'yok')}
              </span>
            </div>
          ))}
        </div>
      </Pane>
    </div>
  )
}

export function RobotsTxtTool() {
  const { language } = useI18n()
  const [userAgent, setUserAgent] = useState('*')
  const [allow, setAllow] = useState('')
  const [disallow, setDisallow] = useState('/admin\n/private')
  const [sitemaps, setSitemaps] = useState('https://example.com/sitemap.xml')
  const [crawlDelay, setCrawlDelay] = useState('')
  const output = buildRobotsTxt({
    userAgent,
    allow: allow.split('\n'),
    disallow: disallow.split('\n'),
    sitemaps: sitemaps.split('\n').filter(Boolean),
    crawlDelay
  })

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Rules', 'Kurallar')} icon={FileText}>
        <div className="space-y-3">
          <FieldRow label={bi(language, 'User agent', 'Kullanıcı aracısı')} value={userAgent} onChange={setUserAgent} mono />
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Allow paths', 'İzin verilen yollar')}
            <Textarea value={allow} onChange={(event) => setAllow(event.target.value)} placeholder="/" className="mt-1 min-h-[64px] font-mono text-[11px]" />
          </label>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Disallow paths', 'Yasaklanan yollar')}
            <Textarea value={disallow} onChange={(event) => setDisallow(event.target.value)} placeholder="/admin" className="mt-1 min-h-[74px] font-mono text-[11px]" />
          </label>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Sitemaps', 'Site haritaları')}
            <Textarea value={sitemaps} onChange={(event) => setSitemaps(event.target.value)} placeholder="https://example.com/sitemap.xml" className="mt-1 min-h-[62px] font-mono text-[11px]" />
          </label>
          <FieldRow label={bi(language, 'Crawl delay (seconds)', 'Tarama gecikmesi (saniye)')} value={crawlDelay} onChange={setCrawlDelay} placeholder="10" mono />
        </div>
      </Pane>
      <ResultPane
        title="robots.txt"
        icon={FileText}
        value={output}
        onDownload={() => downloadText('robots.txt', output)}
        footer={<span>{output.split('\n').length} {bi(language, 'lines', 'satır')}</span>}
      />
    </div>
  )
}

const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-success/10 text-success',
  POST: 'bg-accent/10 text-accent-strong',
  PUT: 'bg-warning/10 text-warning',
  PATCH: 'bg-warning/10 text-warning',
  DELETE: 'bg-danger/10 text-danger'
}

export function OpenApiViewerTool() {
  const { language } = useI18n()
  const [input, setInput] = useState(
    'openapi: 3.0.0\ninfo:\n  title: Pocket API\n  version: 1.0.0\npaths:\n  /items:\n    get:\n      summary: List items\n      tags: [items]\n    post:\n      summary: Create an item\n      tags: [items]\n  /items/{id}:\n    delete:\n      summary: Delete an item'
  )
  const [query, setQuery] = useState('')
  const parsed = useMemo(() => {
    try {
      return { data: parseOpenApi(input), error: null as string | null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : String(error) }
    }
  }, [input])
  const endpoints = parsed.data
    ? parsed.data.endpoints.filter((endpoint) =>
        `${endpoint.method} ${endpoint.path} ${endpoint.summary}`.toLowerCase().includes(query.toLowerCase())
      )
    : []

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <TextPane
        title={bi(language, 'OpenAPI or Swagger document', 'OpenAPI veya Swagger belgesi')}
        icon={FileJson}
        value={input}
        onChange={setInput}
        rows={22}
        placeholder="openapi: 3.0.0"
      />
      <Pane title={bi(language, 'Endpoints', 'Uç noktalar')} icon={Globe}>
        {parsed.error ? (
          <p className="rounded-lg bg-danger/8 p-2.5 text-[11px] text-danger">{parsed.error}</p>
        ) : (
          <div className="flex min-h-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-[13px] font-semibold text-ink">{parsed.data?.title || '—'}</p>
              <span className="font-mono text-[10px] text-muted">v{parsed.data?.version || '?'}</span>
              <span className="ml-auto text-[10px] text-muted">{endpoints.length} / {parsed.data?.endpoints.length ?? 0}</span>
            </div>
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={bi(language, 'Filter endpoints', 'Uçları filtrele')} className="h-8 text-[11px]" />
            <div className="max-h-[420px] space-y-1 overflow-auto pr-1">
              {endpoints.map((endpoint) => (
                <div key={`${endpoint.method}-${endpoint.path}`} className="rounded-lg border border-line bg-surface/50 px-2.5 py-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${METHOD_COLORS[endpoint.method] ?? 'bg-surface text-muted'}`}>
                      {endpoint.method}
                    </span>
                    <span className="truncate font-mono text-[11px] text-ink">{endpoint.path}</span>
                  </div>
                  {endpoint.summary && <p className="mt-1 text-[10.5px] text-muted">{endpoint.summary}</p>}
                </div>
              ))}
              {endpoints.length === 0 && <p className="text-[11px] text-muted">{bi(language, 'No endpoints match.', 'Eşleşen uç yok.')}</p>}
            </div>
            {parsed.data && parsed.data.schemas.length > 0 && (
              <p className="text-[10px] text-muted">
                {bi(language, 'Schemas: ', 'Şemalar: ')}
                <span className="font-mono text-ink/75">{parsed.data.schemas.join(', ')}</span>
              </p>
            )}
          </div>
        )}
      </Pane>
    </div>
  )
}

export function QueryStringTool() {
  const { language } = useI18n()
  const [rows, setRows] = useState<Pair[]>([
    { key: 'q', value: 'dev pocket' },
    { key: 'lang', value: 'tr' }
  ])
  const [encode, setEncode] = useState(true)
  const [paste, setPaste] = useState('')
  const output = buildQueryString(rows, encode)

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Pane title={bi(language, 'Parameters', 'Parametreler')} icon={Link}>
        <KeyValueEditor
          rows={rows}
          onChange={setRows}
          keyLabel={bi(language, 'Key', 'Anahtar')}
          valueLabel={bi(language, 'Value', 'Değer')}
          addLabel={bi(language, 'Add parameter', 'Parametre ekle')}
        />
        <div className="mt-3 space-y-2">
          <CheckRow label={bi(language, 'Percent-encode values', 'Değerleri yüzde kodla')} checked={encode} onChange={setEncode} />
          <FieldLabel>{bi(language, 'Load from a URL or query string', 'URL veya sorgu dizesinden yükle')}</FieldLabel>
          <div className="flex gap-2">
            <Input value={paste} onChange={(event) => setPaste(event.target.value)} placeholder="?a=1&b=2" className="h-8 flex-1 font-mono text-[11px]" />
            <Button
              variant="secondary"
              size="sm"
              disabled={!paste.trim()}
              onClick={() => {
                setRows(parseQueryString(paste))
                setPaste('')
              }}
            >
              {bi(language, 'Load', 'Yükle')}
            </Button>
          </div>
        </div>
      </Pane>
      <ResultPane
        title={bi(language, 'Query string', 'Sorgu dizesi')}
        icon={Braces}
        value={output ? `?${output}` : ''}
        footer={<span>{rows.filter((row) => row.key).length} {bi(language, 'parameters', 'parametre')}</span>}
      />
    </div>
  )
}

export function CurlConverterTool() {
  const { language } = useI18n()
  const [input, setInput] = useState(
    "curl -X POST 'https://api.example.com/items' -H 'Content-Type: application/json' -H 'Authorization: Bearer token' -d '{\"name\":\"DevPocket\"}'"
  )
  const [target, setTarget] = useState<'fetch' | 'python' | 'go' | 'httpie'>('fetch')
  const parsed = useMemo(() => {
    try {
      const request = parseCurl(input)
      const output =
        target === 'fetch'
          ? curlToFetch(request)
          : target === 'python'
            ? curlToPython(request)
            : target === 'go'
              ? curlToGo(request)
              : curlToHttpie(request)
      return { output, error: null as string | null, request }
    } catch (error) {
      return { output: '', error: error instanceof Error ? error.message : String(error), request: null }
    }
  }, [input, target])

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane
        title={bi(language, 'cURL command', 'cURL komutu')}
        icon={Terminal}
        value={input}
        onChange={setInput}
        rows={18}
        placeholder="curl https://example.com"
      />
      <Pane
        title={bi(language, 'Code', 'Kod')}
        icon={Braces}
        actions={<CopyButton value={parsed.output} showLabel={false} variant="ghost" size="sm" />}
      >
        <ChoiceChips
          className="mb-2"
          ariaLabel="target"
          value={target}
          onChange={setTarget}
          options={[
            { value: 'fetch', label: 'fetch' },
            { value: 'python', label: 'Python' },
            { value: 'go', label: 'Go' },
            { value: 'httpie', label: 'HTTPie' }
          ]}
        />
        {parsed.error ? (
          <p className="rounded-lg bg-danger/8 p-2.5 text-[11px] text-danger">{parsed.error}</p>
        ) : (
          <pre className="min-h-[300px] flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3.5 font-mono text-[11.5px] leading-relaxed text-ink">
            {parsed.output}
          </pre>
        )}
        {parsed.request && (
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Stat label="Method" value={parsed.request.method} />
            <Stat label="Headers" value={parsed.request.headers.length} />
            <Stat label="Body" value={parsed.request.body ? 'yes' : 'no'} />
          </div>
        )}
      </Pane>
    </div>
  )
}
