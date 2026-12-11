import { useState, useRef, useEffect } from 'react'
import { KeyRound, Send, Trash2, Sparkles } from 'lucide-react'
import { useI18n } from '@/i18n'
import { useAiStore, AI_MODELS } from '@/stores/ai'
import { aiToolDeclarations, runAiTool } from '@/lib/aiTools'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface GeminiPart {
  text?: string
  functionCall?: { name: string; args?: Record<string, unknown> }
  functionResponse?: { name: string; response: { result: string } }
}

interface GeminiContent {
  role: 'user' | 'model' | 'function'
  parts: GeminiPart[]
}

export function AiPage() {
  const { t } = useI18n()
  const apiKey = useAiStore((s) => s.apiKey)
  const model = useAiStore((s) => s.model)
  const messages = useAiStore((s) => s.messages)
  const setApiKey = useAiStore((s) => s.setApiKey)
  const setModel = useAiStore((s) => s.setModel)
  const addMessage = useAiStore((s) => s.addMessage)
  const clearMessages = useAiStore((s) => s.clearMessages)

  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [draftKey, setDraftKey] = useState(apiKey)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages, busy])

  useEffect(() => {
    setDraftKey(apiKey)
  }, [apiKey])

  const send = async () => {
    const text = input.trim()
    if (!text || busy) return
    if (!apiKey) {
      setShowSettings(true)
      setError('Add a Gemini API key first.')
      return
    }
    setError(null)
    setInput('')
    addMessage({ id: crypto.randomUUID(), role: 'user', content: text })

    const contents: GeminiContent[] = []
    for (const m of messages) {
      if (m.role === 'user') contents.push({ role: 'user', parts: [{ text: m.content }] })
      else if (m.role === 'assistant') contents.push({ role: 'model', parts: [{ text: m.content }] })
    }
    contents.push({ role: 'user', parts: [{ text }] })

    setBusy(true)
    try {
      let finalText = ''
      for (let step = 0; step < 8; step++) {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents,
              tools: [{ functionDeclarations: aiToolDeclarations }],
              generationConfig: { temperature: 0.7 }
            })
          }
        )
        if (!response.ok) {
          const body = await response.text()
          throw new Error(body.slice(0, 400))
        }
        const data = await response.json()
        const candidate = data?.candidates?.[0]
        const parts: GeminiPart[] = candidate?.content?.parts ?? []
        const functionCalls = parts.filter((p) => p.functionCall)

        if (functionCalls.length > 0) {
          contents.push({ role: 'model', parts })
          const responseParts: GeminiPart[] = []
          for (const fc of functionCalls) {
            const name = fc.functionCall!.name
            const args = (fc.functionCall!.args ?? {}) as Record<string, unknown>
            const result = await runAiTool(name, args)
            addMessage({ id: crypto.randomUUID(), role: 'tool', content: result, toolName: name })
            responseParts.push({ functionResponse: { name, response: { result } } })
          }
          contents.push({ role: 'function', parts: responseParts })
          continue
        }

        finalText = parts.map((p) => p.text ?? '').join('\n').trim()
        if (finalText) contents.push({ role: 'model', parts: [{ text: finalText }] })
        break
      }

      addMessage({ id: crypto.randomUUID(), role: 'assistant', content: finalText || '(no response)' })
    } catch (e) {
      addMessage({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Error: ${e instanceof Error ? e.message : String(e)}`
      })
    } finally {
      setBusy(false)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <PageHeader
        title={t('ai.title')}
        subtitle={t('ai.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowSettings((v) => !v)}>
              <KeyRound size={14} />
              {t('ai.settings')}
            </Button>
            <Button variant="ghost" size="sm" onClick={clearMessages} disabled={messages.length === 0}>
              <Trash2 size={14} />
              {t('ai.clear')}
            </Button>
          </div>
        }
      />

      {showSettings && (
        <div className="dp-card p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium text-muted">{t('ai.apiKey')}</span>
              <input
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-lg border border-line bg-surface/60 px-3 py-2 text-[12px] text-ink outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium text-muted">{t('ai.model')}</span>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-line bg-surface/60 px-3 py-2 text-[12px] text-ink outline-none focus:border-accent"
              >
                {AI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                setApiKey(draftKey)
                setShowSettings(false)
              }}
            >
              {t('ai.saveKey')}
            </Button>
            <p className="text-[10px] text-muted">{t('ai.keyHint')}</p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[12px] text-danger">
          {error}
        </div>
      )}

      <div ref={scrollRef} className="dp-card flex h-[520px] flex-col overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="m-auto max-w-md text-center text-muted">
            <Sparkles size={28} className="mx-auto mb-3 text-accent-strong" />
            <p className="text-[13px] font-medium text-ink">{t('ai.emptyTitle')}</p>
            <p className="mt-1 text-[11px]">{t('ai.emptyDesc')}</p>
          </div>
        )}
        <div className="flex flex-col gap-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed',
                m.role === 'user'
                  ? 'self-end bg-accent/15 text-ink ring-1 ring-accent/25'
                  : m.role === 'tool'
                    ? 'self-start bg-surface/70 font-mono text-[11px] text-muted ring-1 ring-line'
                    : 'self-start bg-card text-ink ring-1 ring-line'
              )}
            >
              {m.role === 'tool' && (
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-accent-strong">
                  {m.toolName}
                </div>
              )}
              <pre className="whitespace-pre-wrap break-words font-sans">{m.content}</pre>
            </div>
          ))}
          {busy && (
            <div className="self-start rounded-2xl bg-card px-3.5 py-2.5 text-[13px] text-muted ring-1 ring-line">
              {t('ai.thinking')}
            </div>
          )}
        </div>
      </div>

      <div className="dp-card flex items-end gap-2 p-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          placeholder={t('ai.placeholder')}
          className="flex-1 resize-none rounded-lg border border-line bg-surface/60 px-3 py-2 text-[13px] text-ink outline-none focus:border-accent"
        />
        <Button onClick={() => void send()} disabled={busy || !input.trim()}>
          <Send size={14} />
          {t('ai.send')}
        </Button>
      </div>
    </div>
  )
}