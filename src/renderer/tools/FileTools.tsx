import { useMemo, useState } from 'react'
import {
  Binary,
  Crop,
  FileArchive,
  FileText,
  FingerprintPattern,
  Image as ImageIcon,
  Pipette,
  Plus
} from 'lucide-react'
import { PDFDocument } from 'pdf-lib'
import { useI18n } from '@/i18n'
import { formatBytes } from '@/lib/utils'
import {
  base64FromDataUrl,
  dataUriCss,
  downloadBlob,
  hashFileBytes,
  imageExtension,
  inspectZip,
  loadImageFile,
  pdfPageRange,
  readAsArrayBuffer,
  readAsDataUrl,
  readPdfMetadata,
  resizeImageFile
} from '@/lib/fileTools'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Select } from '@/components/ui/Input'
import { ChoiceChips, FieldLabel, Stat } from '@/components/tools/ToolKit'
import {
  bi,
  CheckRow,
  FieldRow,
  FileDrop,
  NumberRow,
  Pane,
  ResultPane,
  Slider,
  downloadText
} from '@/components/tools/Workbench'

export function ImageResizerTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const [width, setWidth] = useState(800)
  const [height, setHeight] = useState(600)
  const [lockRatio, setLockRatio] = useState(true)
  const [quality, setQuality] = useState(0.9)
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png')
  const [output, setOutput] = useState<Blob | null>(null)

  const load = async (files: File[]) => {
    const next = files[0]
    if (!next) return
    setFile(next)
    setPreview(await readAsDataUrl(next))
    const image = await loadImageFile(next)
    setNatural({ width: image.naturalWidth, height: image.naturalHeight })
    setWidth(image.naturalWidth)
    setHeight(image.naturalHeight)
    setOutput(null)
  }

  const ratio = natural ? natural.width / natural.height : 1
  const updateWidth = (value: number) => {
    setWidth(value)
    if (lockRatio) setHeight(Math.max(1, Math.round(value / ratio)))
  }
  const updateHeight = (value: number) => {
    setHeight(value)
    if (lockRatio) setWidth(Math.max(1, Math.round(value * ratio)))
  }

  const resize = async () => {
    if (!file) return
    setOutput(await resizeImageFile(file, width, height, format, quality))
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Image', 'Görsel')} icon={Crop}>
        <FileDrop accept="image/*" files={file ? [file] : []} onFile={(files) => void load(files)} onClear={() => { setFile(null); setPreview(''); setOutput(null) }} />
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <NumberRow label={bi(language, 'Width', 'Genişlik')} value={width} min={1} max={8000} onChange={updateWidth} />
            <NumberRow label={bi(language, 'Height', 'Yükseklik')} value={height} min={1} max={8000} onChange={updateHeight} />
          </div>
          <CheckRow label={bi(language, 'Keep aspect ratio', 'En-boy oranını koru')} checked={lockRatio} onChange={setLockRatio} />
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            {bi(language, 'Format', 'Biçim')}
            <Select value={format} onChange={(event) => setFormat(event.target.value as typeof format)} className="mt-1 h-8 w-full text-[11px]">
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/webp">WebP</option>
            </Select>
          </label>
          <Slider label={bi(language, 'Quality', 'Kalite')} value={Math.round(quality * 100)} min={30} max={100} onChange={(value) => setQuality(value / 100)} unit="%" />
          <Button variant="primary" size="md" fullWidth onClick={() => void resize()} disabled={!file}>
            {bi(language, 'Resize image', 'Görseli boyutlandır')}
          </Button>
        </div>
      </Pane>
      <Pane
        title={bi(language, 'Result', 'Sonuç')}
        icon={Crop}
        actions={output ? <Button variant="secondary" size="sm" onClick={() => downloadBlob(output, `resized-${width}x${height}.${imageExtension(output.type)}`)}>{bi(language, 'Download', 'İndir')}</Button> : null}
      >
        <div className="checkerboard flex min-h-[300px] flex-1 items-center justify-center rounded-xl border border-line p-3">
          {output ? (
            <img src={URL.createObjectURL(output)} alt="" className="max-h-[380px] max-w-full object-contain" />
          ) : preview ? (
            <img src={preview} alt="" className="max-h-[380px] max-w-full object-contain opacity-60" />
          ) : (
            <p className="text-[11px] text-muted">{bi(language, 'Choose an image to begin.', 'Başlamak için görsel seç.')}</p>
          )}
        </div>
        {natural && (
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Stat label={bi(language, 'Original', 'Özgün')} value={`${natural.width}×${natural.height}`} />
            <Stat label={bi(language, 'Target', 'Hedef')} value={`${width}×${height}`} />
            <Stat label={bi(language, 'File size', 'Dosya boyutu')} value={output ? formatBytes(output.size, language) : '—'} accent />
          </div>
        )}
      </Pane>
    </div>
  )
}

export function ImageFormatConverterTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/webp')
  const [quality, setQuality] = useState(0.85)
  const [output, setOutput] = useState<Blob | null>(null)

  const convert = async () => {
    if (!file) return
    const image = await loadImageFile(file)
    setOutput(await resizeImageFile(file, image.naturalWidth, image.naturalHeight, format, quality))
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Source', 'Kaynak')} icon={ImageIcon}>
        <FileDrop accept="image/*" files={file ? [file] : []} onFile={async (files) => {
          const next = files[0]
          if (!next) return
          setFile(next)
          setPreview(await readAsDataUrl(next))
          setOutput(null)
        }} />
        <div className="mt-2 space-y-2">
          <ChoiceChips
            ariaLabel="format"
            value={format}
            onChange={setFormat}
            options={[
              { value: 'image/png', label: 'PNG' },
              { value: 'image/jpeg', label: 'JPEG' },
              { value: 'image/webp', label: 'WebP' }
            ]}
          />
          {format !== 'image/png' && <Slider label={bi(language, 'Quality', 'Kalite')} value={Math.round(quality * 100)} min={30} max={100} onChange={(value) => setQuality(value / 100)} unit="%" />}
          <Button variant="primary" size="md" fullWidth onClick={() => void convert()} disabled={!file}>
            {bi(language, 'Convert', 'Dönüştür')}
          </Button>
        </div>
      </Pane>
      <Pane
        title={bi(language, 'Converted image', 'Dönüştürülen görsel')}
        icon={ImageIcon}
        actions={output ? <Button variant="secondary" size="sm" onClick={() => downloadBlob(output, `converted.${imageExtension(output.type)}`)}>{bi(language, 'Download', 'İndir')}</Button> : null}
      >
        <div className="checkerboard flex min-h-[300px] flex-1 items-center justify-center rounded-xl border border-line p-3">
          {output ? (
            <img src={URL.createObjectURL(output)} alt="" className="max-h-[380px] max-w-full object-contain" />
          ) : preview ? (
            <img src={preview} alt="" className="max-h-[380px] max-w-full object-contain opacity-60" />
          ) : (
            <p className="text-[11px] text-muted">{bi(language, 'Choose an image to begin.', 'Başlamak için görsel seç.')}</p>
          )}
        </div>
        {output && (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Stat label={bi(language, 'New type', 'Yeni tür')} value={output.type} />
            <Stat label={bi(language, 'New size', 'Yeni boyut')} value={formatBytes(output.size, language)} accent hint={file ? formatBytes(file.size, language) : undefined} />
          </div>
        )}
      </Pane>
    </div>
  )
}

export function ImageColorPickerTool() {
  const { language } = useI18n()
  const [preview, setPreview] = useState('')
  const [colors, setColors] = useState<string[]>([])
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)

  const pick = async (event: React.MouseEvent<HTMLImageElement>) => {
    const image = event.currentTarget
    const rect = image.getBoundingClientRect()
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * image.naturalWidth)
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * image.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(image, 0, 0)
    const pixel = context.getImageData(x, y, 1, 1).data
    const hex = `#${[pixel[0], pixel[1], pixel[2]].map((value) => value.toString(16).padStart(2, '0')).join('')}`
    setColors((current) => [hex, ...current.filter((color) => color !== hex)].slice(0, 12))
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Pane title={bi(language, 'Click a pixel', 'Bir piksele tıkla')} icon={Pipette}>
        <FileDrop accept="image/*" onFile={async (files) => {
          const next = files[0]
          if (!next) return
          setPreview(await readAsDataUrl(next))
          const image = await loadImageFile(next)
          setSize({ width: image.naturalWidth, height: image.naturalHeight })
        }} />
        {preview ? (
          <div className="checkerboard mt-2 flex min-h-[300px] items-center justify-center rounded-xl border border-line p-2">
            <img src={preview} onClick={(event) => void pick(event)} alt="" className="max-h-[420px] max-w-full cursor-crosshair object-contain" />
          </div>
        ) : (
          <p className="mt-3 text-[11px] text-muted">{bi(language, 'Choose an image, then click a pixel.', 'Görsel seç, sonra bir piksele tıkla.')}</p>
        )}
        {size && <p className="mt-2 font-mono text-[10px] text-muted">{size.width} × {size.height}</p>}
      </Pane>
      <Pane title={bi(language, 'Picked colors', 'Seçilen renkler')} icon={Pipette}>
        <div className="space-y-1.5">
          {colors.map((color) => (
            <div key={color} className="flex items-center gap-2 rounded-lg border border-line bg-surface/50 p-1.5">
              <span className="h-7 w-7 rounded-md border border-line" style={{ background: color }} />
              <span className="flex-1 font-mono text-[11px] text-ink">{color}</span>
              <CopyButton value={color} showLabel={false} variant="ghost" size="sm" className="h-7 w-7" />
            </div>
          ))}
          {colors.length === 0 && <p className="text-[11px] text-muted">{bi(language, 'No colors picked yet.', 'Henüz renk seçilmedi.')}</p>}
        </div>
      </Pane>
    </div>
  )
}

export function FileMetadataTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'File', 'Dosya')} icon={FileText}>
        <FileDrop files={file ? [file] : []} onFile={(files) => setFile(files[0] ?? null)} onClear={() => setFile(null)} />
      </Pane>
      <Pane title={bi(language, 'Metadata', 'Üst veri')} icon={FileText}>
        <div className="grid grid-cols-2 gap-2">
          <Stat label={bi(language, 'Name', 'Ad')} value={file?.name ?? '—'} />
          <Stat label={bi(language, 'Type', 'Tür')} value={file?.type || '—'} />
          <Stat label={bi(language, 'Size', 'Boyut')} value={file ? formatBytes(file.size, language) : '—'} accent />
          <Stat label={bi(language, 'Bytes', 'Bayt')} value={file ? file.size.toLocaleString() : '—'} />
          <Stat label={bi(language, 'Last modified', 'Son değişim')} value={file ? new Date(file.lastModified).toLocaleString() : '—'} />
          <Stat label={bi(language, 'Extension', 'Uzantı')} value={file?.name.split('.').pop() ?? '—'} />
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted/70">
          {bi(language, 'The app reads only the file you choose. Nothing is uploaded.', 'Uygulama yalnızca seçtiğin dosyayı okur. Hiçbir şey yüklenmez.')}
        </p>
      </Pane>
    </div>
  )
}

export function FileHashCheckerTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [algorithm, setAlgorithm] = useState<'sha256' | 'sha384' | 'sha512'>('sha256')
  const [hash, setHash] = useState('')
  const [expected, setExpected] = useState('')
  const [busy, setBusy] = useState(false)

  const compute = async (next: File, algo: typeof algorithm) => {
    setBusy(true)
    setHash('')
    try {
      setHash(await hashFileBytes(next, algo))
    } finally {
      setBusy(false)
    }
  }

  const match = hash && expected ? hash.toLowerCase() === expected.trim().toLowerCase() : null

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'File', 'Dosya')} icon={FingerprintPattern}>
        <FileDrop files={file ? [file] : []} onFile={(files) => {
          const next = files[0]
          if (!next) return
          setFile(next)
          void compute(next, algorithm)
        }} />
        <div className="mt-2">
          <ChoiceChips
            ariaLabel="algorithm"
            value={algorithm}
            onChange={(value) => {
              setAlgorithm(value)
              if (file) void compute(file, value)
            }}
            options={[
              { value: 'sha256', label: 'SHA-256' },
              { value: 'sha384', label: 'SHA-384' },
              { value: 'sha512', label: 'SHA-512' }
            ]}
          />
        </div>
      </Pane>
      <Pane title={bi(language, 'Digest', 'Özet')} icon={FingerprintPattern}>
        <div className="space-y-2">
          <div className="rounded-xl border border-line bg-surface/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <FieldLabel>{algorithm.toUpperCase()}</FieldLabel>
              <CopyButton value={hash} showLabel={false} variant="ghost" size="sm" />
            </div>
            <p className="mt-1 break-all font-mono text-[11px] text-ink">{busy ? '…' : hash || '—'}</p>
          </div>
          <FieldRow label={bi(language, 'Expected hash', 'Beklenen özet')} value={expected} onChange={setExpected} mono />
          {match !== null && (
            <div className={match ? 'rounded-lg bg-success/10 px-3 py-2 text-[11px] text-success' : 'rounded-lg bg-danger/8 px-3 py-2 text-[11px] text-danger'}>
              {match ? bi(language, 'The hashes match.', 'Özetler eşleşiyor.') : bi(language, 'The hashes do not match.', 'Özetler eşleşmiyor.')}
            </div>
          )}
          <p className="text-[10px] leading-relaxed text-muted/70">
            {bi(language, 'Large files are hashed in memory with Web Crypto.', 'Büyük dosyalar Web Crypto ile bellekte özetlenir.')}
          </p>
        </div>
      </Pane>
    </div>
  )
}

export function DataUriGeneratorTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [dataUrl, setDataUrl] = useState('')
  const [mode, setMode] = useState<'uri' | 'css'>('uri')
  const output = mode === 'css' && dataUrl ? dataUriCss(dataUrl) : dataUrl

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'File', 'Dosya')} icon={Binary}>
        <FileDrop accept="image/*,.woff,.woff2,.ttf,.svg" files={file ? [file] : []} onFile={async (files) => {
          const next = files[0]
          if (!next) return
          setFile(next)
          setDataUrl(await readAsDataUrl(next))
        }} onClear={() => { setFile(null); setDataUrl('') }} />
        <div className="mt-2 space-y-2">
          <ChoiceChips
            ariaLabel="mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'uri', label: 'Data URI' },
              { value: 'css', label: 'CSS' }
            ]}
          />
          <Stat label={bi(language, 'Encoded length', 'Kodlanmış uzunluk')} value={dataUrl ? `${dataUrl.length.toLocaleString()} chars` : '—'} />
          {dataUrl && <CopyButton value={base64FromDataUrl(dataUrl).slice(0, 40)} showLabel={false} variant="ghost" size="sm" />}
        </div>
      </Pane>
      <ResultPane title={bi(language, 'Data URI', 'Data URI')} icon={Binary} value={output} onDownload={() => downloadText('data-uri.txt', output)} footer={<span>{file ? formatBytes(file.size, language) : '—'}</span>} />
    </div>
  )
}

export function PdfMetadataTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState<ReturnType<typeof readPdfMetadata> | null>(null)
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title="PDF" icon={FileText}>
        <FileDrop accept="application/pdf,.pdf" files={file ? [file] : []} onFile={async (files) => {
          const next = files[0]
          if (!next) return
          setFile(next)
          setError(null)
          try {
            setMeta(readPdfMetadata(await readAsArrayBuffer(next)))
          } catch (readError) {
            setError(readError instanceof Error ? readError.message : String(readError))
            setMeta(null)
          }
        }} />
        {error && <p className="mt-2 rounded-lg bg-danger/8 px-2.5 py-2 text-[10.5px] text-danger">{error}</p>}
      </Pane>
      <Pane title={bi(language, 'Metadata', 'Üst veri')} icon={FileText}>
        {meta ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="PDF" value={`v${meta.version}`} accent />
              <Stat label={bi(language, 'Pages', 'Sayfa')} value={meta.pages} />
              <Stat label={bi(language, 'Encrypted', 'Şifreli')} value={meta.encrypted ? bi(language, 'Yes', 'Evet') : bi(language, 'No', 'Hayır')} />
              <Stat label={bi(language, 'File size', 'Dosya boyutu')} value={file ? formatBytes(file.size, language) : '—'} />
            </div>
            {[
              ['Title', meta.title],
              ['Author', meta.author],
              ['Subject', meta.subject],
              ['Creator', meta.creator],
              ['Producer', meta.producer],
              ['Created', meta.created],
              ['Modified', meta.modified]
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-line bg-surface/50 px-2.5 py-1.5">
                <p className="text-[9px] uppercase tracking-[0.1em] text-muted">{label}</p>
                <p className="break-words text-[11px] text-ink">{value || '—'}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-muted">{bi(language, 'Choose a PDF to read its metadata.', 'Üst veriyi okumak için PDF seç.')}</p>
        )}
      </Pane>
    </div>
  )
}

export function PdfMergerTool() {
  const { language } = useI18n()
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pages, setPages] = useState<number | null>(null)

  const merge = async () => {
    if (files.length < 2) return
    setBusy(true)
    setError(null)
    try {
      const merged = await PDFDocument.create()
      for (const file of files) {
        const source = await PDFDocument.load(await file.arrayBuffer())
        const copied = await merged.copyPages(source, source.getPageIndices())
        copied.forEach((page) => merged.addPage(page))
      }
      const bytes = await merged.save()
      setPages(merged.getPageCount())
      setResult(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }))
    } catch (mergeError) {
      setError(mergeError instanceof Error ? mergeError.message : String(mergeError))
      setResult(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'PDF files', 'PDF dosyaları')} icon={FileArchive}>
        <FileDrop accept="application/pdf,.pdf" multiple files={files} onFile={(next) => { setFiles((current) => [...current, ...next]); setResult(null) }} onClear={() => { setFiles([]); setResult(null) }} hint={bi(language, 'The files are merged in the listed order.', 'Dosyalar listelenen sırayla birleştirilir.')} />
        <Button variant="primary" size="md" fullWidth className="mt-2" onClick={() => void merge()} loading={busy} disabled={files.length < 2}>
          <Plus size={14} />
          {bi(language, 'Merge PDFs', 'PDF’leri birleştir')}
        </Button>
        {error && <p className="mt-2 rounded-lg bg-danger/8 px-2.5 py-2 text-[10.5px] text-danger">{error}</p>}
      </Pane>
      <Pane
        title={bi(language, 'Merged document', 'Birleşik belge')}
        icon={FileArchive}
        actions={result ? <Button variant="secondary" size="sm" onClick={() => downloadBlob(result, 'merged.pdf')}>{bi(language, 'Download', 'İndir')}</Button> : null}
      >
        {result ? (
          <div className="grid grid-cols-2 gap-2">
            <Stat label={bi(language, 'Files', 'Dosya')} value={files.length} />
            <Stat label={bi(language, 'Pages', 'Sayfa')} value={pages ?? '—'} accent />
            <Stat label={bi(language, 'Size', 'Boyut')} value={formatBytes(result.size, language)} />
            <Stat label="Type" value="application/pdf" />
          </div>
        ) : (
          <p className="text-[11px] text-muted">{bi(language, 'Add two or more PDF files, then merge them.', 'İki veya daha fazla PDF ekle, sonra birleştir.')}</p>
        )}
      </Pane>
    </div>
  )
}

export function PdfSplitterTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [range, setRange] = useState('1-1')
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const split = async () => {
    if (!file) return
    setError(null)
    try {
      const source = await PDFDocument.load(await file.arrayBuffer())
      const pages = source.getPageCount()
      setPageCount(pages)
      const parsed = pdfPageRange(range, pages)
      if (!parsed) throw new Error(bi(language, 'Enter a valid page range, for example 1-3.', 'Geçerli bir sayfa aralığı gir, örneğin 1-3.'))
      const output = await PDFDocument.create()
      const copied = await output.copyPages(source, Array.from({ length: parsed.end - parsed.start }, (_, index) => parsed.start + index))
      copied.forEach((page) => output.addPage(page))
      const bytes = await output.save()
      setResult(new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }))
    } catch (splitError) {
      setError(splitError instanceof Error ? splitError.message : String(splitError))
      setResult(null)
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title="PDF" icon={FileArchive}>
        <FileDrop accept="application/pdf,.pdf" files={file ? [file] : []} onFile={async (files) => {
          const next = files[0]
          if (!next) return
          setFile(next)
          setResult(null)
          try {
            const source = await PDFDocument.load(await next.arrayBuffer())
            setPageCount(source.getPageCount())
            setRange(`1-${Math.min(source.getPageCount(), 3)}`)
          } catch {
            setPageCount(0)
          }
        }} />
        <div className="mt-2 space-y-2">
          <FieldRow label={bi(language, 'Page range', 'Sayfa aralığı')} value={range} onChange={setRange} placeholder="1-3" mono />
          <Stat label={bi(language, 'Total pages', 'Toplam sayfa')} value={pageCount || '—'} />
          <Button variant="primary" size="md" fullWidth onClick={() => void split()} disabled={!file}>
            {bi(language, 'Extract pages', 'Sayfaları ayır')}
          </Button>
          {error && <p className="rounded-lg bg-danger/8 px-2.5 py-2 text-[10.5px] text-danger">{error}</p>}
        </div>
      </Pane>
      <Pane
        title={bi(language, 'New document', 'Yeni belge')}
        icon={FileArchive}
        actions={result ? <Button variant="secondary" size="sm" onClick={() => downloadBlob(result, `pages-${range}.pdf`)}>{bi(language, 'Download', 'İndir')}</Button> : null}
      >
        {result ? <Stat label={bi(language, 'Extracted size', 'Ayırılan boyut')} value={formatBytes(result.size, language)} accent /> : <p className="text-[11px] text-muted">{bi(language, 'Choose a PDF and a page range.', 'Bir PDF ve sayfa aralığı seç.')}</p>}
      </Pane>
    </div>
  )
}

export function ZipInspectorTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [info, setInfo] = useState<ReturnType<typeof inspectZip> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const summary = useMemo(() => {
    if (!info) return null
    const ratio = info.totalUncompressed > 0 ? Math.round((1 - info.totalCompressed / info.totalUncompressed) * 100) : 0
    return { ratio }
  }, [info])

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Pane title={bi(language, 'ZIP entries', 'ZIP girdileri')} icon={FileArchive}>
        <FileDrop accept=".zip,application/zip" files={file ? [file] : []} onFile={async (files) => {
          const next = files[0]
          if (!next) return
          setFile(next)
          setError(null)
          try {
            setInfo(inspectZip(await readAsArrayBuffer(next)))
          } catch (zipError) {
            setError(zipError instanceof Error ? zipError.message : String(zipError))
            setInfo(null)
          }
        }} />
        {error && <p className="mt-2 rounded-lg bg-danger/8 px-2.5 py-2 text-[10.5px] text-danger">{error}</p>}
        {info && (
          <div className="mt-2 max-h-[380px] overflow-auto rounded-xl border border-line">
            <table className="w-full border-collapse text-left text-[10.5px]">
              <thead className="sticky top-0 bg-card">
                <tr>
                  {['Name', 'Size', 'Packed', 'Method', 'Modified'].map((header) => (
                    <th key={header} className="border-b border-line px-2 py-1.5 font-mono text-accent-strong">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {info.entries.map((entry, index) => (
                  <tr key={`${entry.name}-${index}`} className="odd:bg-surface/30">
                    <td className="max-w-[260px] truncate border-b border-line/60 px-2 py-1 text-ink/85">{entry.name}</td>
                    <td className="whitespace-nowrap border-b border-line/60 px-2 py-1 font-mono text-muted">{formatBytes(entry.uncompressedSize, language)}</td>
                    <td className="whitespace-nowrap border-b border-line/60 px-2 py-1 font-mono text-muted">{formatBytes(entry.compressedSize, language)}</td>
                    <td className="border-b border-line/60 px-2 py-1 text-muted">{entry.method}</td>
                    <td className="whitespace-nowrap border-b border-line/60 px-2 py-1 font-mono text-muted/70">{entry.modified || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Pane>
      <Pane title={bi(language, 'Summary', 'Özet')} icon={FileArchive}>
        {info ? (
          <div className="grid grid-cols-2 gap-2">
            <Stat label={bi(language, 'Entries', 'Girdi')} value={info.entries.length} accent />
            <Stat label={bi(language, 'Ratio', 'Oran')} value={`${summary?.ratio ?? 0}%`} />
            <Stat label={bi(language, 'Unpacked', 'Açılmış')} value={formatBytes(info.totalUncompressed, language)} />
            <Stat label={bi(language, 'Packed', 'Paket')} value={formatBytes(info.totalCompressed, language)} />
            <div className="col-span-2">
              <Stat label={bi(language, 'Comment', 'Yorum')} value={info.comment || '—'} />
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-muted">{bi(language, 'Choose a ZIP file to list its contents.', 'İçeriği listelemek için ZIP dosyası seç.')}</p>
        )}
      </Pane>
    </div>
  )
}
