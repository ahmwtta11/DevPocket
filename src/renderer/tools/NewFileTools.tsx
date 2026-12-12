import { useState } from 'react'
import { Archive, FolderArchive, KeyRound, Lock, Unlock } from 'lucide-react'
import { formatBytes } from '@/lib/utils'
import { downloadBlob, readAsArrayBuffer } from '@/lib/fileTools'
import { Button } from '@/components/ui/Button'
import { FieldLabel } from '@/components/tools/ToolKit'
import { FileDrop, Pane, ResultPane } from '@/components/tools/Workbench'

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100000, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export function FileCipherTool() {
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt')
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Blob | null>(null)
  const [resultName, setResultName] = useState('')

  const run = async () => {
    if (!file || !password) return
    setBusy(true)
    setError('')
    setResult(null)
    try {
      if (mode === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16))
        const iv = crypto.getRandomValues(new Uint8Array(12))
        const key = await deriveKey(password, salt)
        const data = await readAsArrayBuffer(file)
        const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
        const out = new Uint8Array(salt.length + iv.length + cipher.byteLength)
        out.set(salt, 0)
        out.set(iv, salt.length)
        out.set(new Uint8Array(cipher), salt.length + iv.length)
        const blob = new Blob([out], { type: 'application/octet-stream' })
        setResult(blob)
        setResultName(`${file.name}.enc`)
      } else {
        const data = new Uint8Array(await readAsArrayBuffer(file))
        const salt = data.slice(0, 16)
        const iv = data.slice(16, 28)
        const cipher = data.slice(28)
        const key = await deriveKey(password, salt)
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher)
        const blob = new Blob([plain], { type: 'application/octet-stream' })
        setResult(blob)
        setResultName(file.name.replace(/\.enc$/i, '') || `${file.name}.dec`)
      }
    } catch {
      setError(mode === 'encrypt' ? 'Şifreleme başarısız.' : 'Şifre açma başarısız. Anahtar veya dosya hatalı.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Pane title={mode === 'encrypt' ? 'Şifrele' : 'Şifreyi aç'}>
        <div className="flex gap-2">
          <Button variant={mode === 'encrypt' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('encrypt')}>
            <Lock size={13} /> Şifrele
          </Button>
          <Button variant={mode === 'decrypt' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('decrypt')}>
            <Unlock size={13} /> Şifreyi aç
          </Button>
        </div>
        <FileDrop accept="*/*" onFile={(files) => setFile(files[0] ?? null)} hint="Dosyayı sürükleyin veya seçin" />
        {file && <p className="text-[11px] text-muted">{file.name} · {formatBytes(file.size)}</p>}
        <div className="flex flex-col gap-1">
          <FieldLabel>Parola</FieldLabel>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[12px] outline-none"
            placeholder="Güçlü bir parola girin"
          />
        </div>
        <Button onClick={() => void run()} disabled={!file || !password || busy}>
          <KeyRound size={13} /> {busy ? 'İşleniyor…' : mode === 'encrypt' ? 'Şifrele ve indir' : 'Şifreyi aç ve indir'}
        </Button>
        {error && <p className="text-[11px] text-red-300">{error}</p>}
        <p className="text-[10.5px] text-muted/60">
          AES-256-GCM · paroladan PBKDF2 ile anahtar · her şey yerel çalışır.
        </p>
      </Pane>
      <ResultPane title="Sonuç">
        {result ? (
          <div className="flex flex-col gap-2">
            <p className="text-[11.5px] text-ink">{resultName} · {formatBytes(result.size)}</p>
            <Button onClick={() => downloadBlob(result, resultName)}>İndir</Button>
          </div>
        ) : (
          <p className="text-[11.5px] text-muted/60">Henüz sonuç yok.</p>
        )}
      </ResultPane>
    </div>
  )
}

// Minimal store-method ZIP writer (no compression) for a selected folder.
function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i]
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}

export function FolderZipTool() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [count, setCount] = useState(0)
  const [name, setName] = useState('arsiv.zip')

  const run = async () => {
    if (!('showDirectoryPicker' in window)) {
      setError('Bu tarayıcı klasör seçmeyi desteklemiyor.')
      return
    }
    setBusy(true)
    setError('')
    setCount(0)
    try {
      const dir = await (window as any).showDirectoryPicker()
      const files: { path: string; data: Uint8Array }[] = []
      async function walk(handle: any, prefix: string) {
        for await (const [entryName, handle2] of handle.entries()) {
          const path = prefix ? `${prefix}/${entryName}` : entryName
          if (handle2.kind === 'directory') await walk(handle2, path)
          else {
            const file = await handle2.getFile()
            const buf = new Uint8Array(await file.arrayBuffer())
            files.push({ path, data: buf })
          }
        }
      }
      await walk(dir, '')
      if (files.length === 0) throw new Error('Klasör boş.')

      // Build ZIP (store method).
      const enc = new TextEncoder()
      const parts: Uint8Array[] = []
      const central: Uint8Array[] = []
      let offset = 0
      const records: { name: Uint8Array; crc: number; size: number; offset: number }[] = []

      for (const f of files) {
        const nameBytes = enc.encode(f.path)
        const crc = crc32(f.data)
        const size = f.data.length
        const local = new Uint8Array(30 + nameBytes.length)
        const dv = new DataView(local.buffer)
        dv.setUint32(0, 0x04034b50, true)
        dv.setUint16(4, 20, true)
        dv.setUint16(6, 0, true)
        dv.setUint16(8, 0, true) // store
        dv.setUint16(10, 0, true)
        dv.setUint16(12, 0, true)
        dv.setUint32(14, crc, true)
        dv.setUint32(18, size, true)
        dv.setUint32(22, size, true)
        dv.setUint16(26, nameBytes.length, true)
        dv.setUint16(28, 0, true)
        local.set(nameBytes, 30)
        records.push({ name: nameBytes, crc, size, offset })
        parts.push(local, f.data)
        offset += local.length + f.data.length
      }

      for (const r of records) {
        const ch = new Uint8Array(46 + r.name.length)
        const dv = new DataView(ch.buffer)
        dv.setUint32(0, 0x02014b50, true)
        dv.setUint16(4, 20, true)
        dv.setUint16(6, 20, true)
        dv.setUint16(8, 0, true)
        dv.setUint16(10, 0, true)
        dv.setUint16(12, 0, true)
        dv.setUint16(14, 0, true)
        dv.setUint32(16, r.crc, true)
        dv.setUint32(20, r.size, true)
        dv.setUint32(24, r.size, true)
        dv.setUint16(28, r.name.length, true)
        dv.setUint16(30, 0, true)
        dv.setUint16(32, 0, true)
        dv.setUint16(34, 0, true)
        dv.setUint16(36, 0, true)
        dv.setUint32(38, 0, true)
        dv.setUint32(42, r.offset, true)
        ch.set(r.name, 46)
        central.push(ch)
      }

      const centralSize = central.reduce((a, c) => a + c.length, 0)
      const centralOffset = offset
      for (const c of central) {
        parts.push(c)
        offset += c.length
      }

      const eocd = new Uint8Array(22)
      const ev = new DataView(eocd.buffer)
      ev.setUint32(0, 0x06054b50, true)
      ev.setUint16(4, 0, true)
      ev.setUint16(6, 0, true)
      ev.setUint16(8, records.length, true)
      ev.setUint16(10, records.length, true)
      ev.setUint32(12, centralSize, true)
      ev.setUint32(16, centralOffset, true)
      ev.setUint16(20, 0, true)
      parts.push(eocd)

      const total = parts.reduce((a, p) => a + p.length, 0)
      const out = new Uint8Array(total)
      let pos = 0
      for (const p of parts) {
        out.set(p, pos)
        pos += p.length
      }
      const blob = new Blob([out], { type: 'application/zip' })
      downloadBlob(blob, name)
      setCount(files.length)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ZIP oluşturulamadı.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Pane title="Klasörü ZIP yap">
        <div className="flex flex-col gap-1">
          <FieldLabel>Çıktı dosya adı</FieldLabel>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[12px] outline-none"
          />
        </div>
        <Button onClick={() => void run()} disabled={busy}>
          <FolderArchive size={13} /> {busy ? 'Hazırlanıyor…' : 'Klasör seç ve ZIP oluştur'}
        </Button>
        {count > 0 && <p className="text-[11.5px] text-ink">{count} dosya ZIP'e eklendi.</p>}
        {error && <p className="text-[11px] text-red-300">{error}</p>}
        <p className="text-[10.5px] text-muted/60">
          Klasör seçici ile tüm dosyalar okunur, sıkıştırılmadan (store) ZIP üretilir.
        </p>
      </Pane>
      <ResultPane title="Bilgi">
        <div className="flex items-start gap-2 text-[11.5px] text-muted">
          <Archive size={14} className="mt-0.5 shrink-0" />
          <p>ZIP sıkıştırma kullanmaz; büyük klasörler için biraz daha büyük dosya oluşur. Tüm işlem yerel çalışır.</p>
        </div>
      </ResultPane>
    </div>
  )
}

