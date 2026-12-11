import { useMemo, useState } from 'react'
import {
  Binary,
  Film,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Move3d,
  Palette,
  Sparkles,
  Zap
} from 'lucide-react'
import { useI18n } from '@/i18n'
import { formatBytes } from '@/lib/utils'
import {
  ANIMATION_KEYFRAMES,
  GRADIENT_PRESETS,
  buildAnimationCss,
  buildFlexCss,
  buildGradientCss,
  buildGridCss,
  buildTransformCss,
  faviconHtml,
  optimizeSvg,
  parseSvgSize,
  svgDataUri,
  svgIsSafe,
  type AnimationPreset,
  type GradientStop
} from '@/lib/designTools'
import { downloadBlob, loadImageFile, readAsDataUrl, resizeImageFile } from '@/lib/fileTools'
import { Button } from '@/components/ui/Button'
import { CopyButton } from '@/components/ui/CopyButton'
import { Input, Select } from '@/components/ui/Input'
import { ChoiceChips, FieldLabel, Stat } from '@/components/tools/ToolKit'
import {
  bi,
  FieldRow,
  FileDrop,
  Pane,
  ResultPane,
  Slider,
  TextPane,
  downloadText
} from '@/components/tools/Workbench'

const SAMPLE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="#8B7CFF" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12h8M12 8v8"/></svg>'

export function SvgViewerTool() {
  const { language } = useI18n()
  const [input, setInput] = useState(SAMPLE_SVG)
  const [zoom, setZoom] = useState(1)
  const size = parseSvgSize(input)
  const safe = svgIsSafe(input)
  const valid = /<svg[\s>]/i.test(input)

  const exportPng = async () => {
    const dataUrl = svgDataUri(input)
    try {
      const image = await loadImageFile(new File([input], 'drawing.svg', { type: 'image/svg+xml' }))
      const canvas = document.createElement('canvas')
      const width = Number.parseFloat(size.width) || image.naturalWidth || 512
      const height = Number.parseFloat(size.height) || image.naturalHeight || 512
      canvas.width = Math.round(width * 2)
      canvas.height = Math.round(height * 2)
      const context = canvas.getContext('2d')
      if (!context) return
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((blob) => blob && downloadBlob(blob, 'drawing.png'), 'image/png')
    } catch {
      void dataUrl
    }
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <TextPane title={bi(language, 'SVG markup', 'SVG işaretlemesi')} icon={ImageIcon} value={input} onChange={setInput} rows={20} />
      <Pane
        title={bi(language, 'Render', 'Görünüm')}
        icon={ImageIcon}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void exportPng()} disabled={!safe || !valid}>
            {bi(language, 'Export PNG', 'PNG indir')}
          </Button>
        }
      >
        <div className="checkerboard flex min-h-[320px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-line p-4">
          {safe && valid ? (
            <img src={svgDataUri(input)} alt="SVG preview" style={{ transform: `scale(${zoom})` }} className="max-h-[300px] max-w-full" />
          ) : (
            <p className="max-w-[280px] text-center text-[11px] leading-relaxed text-danger">
              {valid
                ? bi(language, 'The SVG contains a script or an event handler. Preview is blocked.', 'SVG bir betik veya olay işleyici içeriyor. Önizleme engellendi.')
                : bi(language, 'No <svg> element was found.', '<svg> öğesi bulunamadı.')}
            </p>
          )}
        </div>
        <div className="mt-2">
          <Slider label={bi(language, 'Zoom', 'Yakınlaştırma')} value={zoom} min={0.5} max={3} step={0.1} onChange={setZoom} unit="×" />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Stat label="viewBox" value={size.viewBox || '—'} />
          <Stat label="width" value={size.width || 'auto'} />
          <Stat label="height" value={size.height || 'auto'} />
        </div>
      </Pane>
    </div>
  )
}

export function SvgOptimizerTool() {
  const { language } = useI18n()
  const [input, setInput] = useState(
    '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="120.000000" height="120.000000" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape">\n  <!-- icon -->\n  <metadata>generated</metadata>\n  <rect x="10.123456" y="10.987654" width="99.000000" height="99.000000" rx="12.000000" fill="#8B7CFF"/>\n</svg>'
  )
  const result = useMemo(() => optimizeSvg(input), [input])
  const savings = result.before > 0 ? Math.round((1 - result.after / result.before) * 100) : 0

  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <TextPane title={bi(language, 'Original SVG', 'Özgün SVG')} icon={ImageIcon} value={input} onChange={setInput} rows={18} footer={<span>{formatBytes(result.before, language)}</span>} />
      <ResultPane
        title={bi(language, 'Optimized SVG', 'En iyilenmiş SVG')}
        icon={Zap}
        value={result.output}
        onDownload={() => downloadText('optimized.svg', result.output, 'image/svg+xml')}
        footer={<span>{formatBytes(result.after, language)} · %{savings} {bi(language, 'saved', 'kazanç')}</span>}
      />
    </div>
  )
}

export function ImageToBase64Tool() {
  const { language } = useI18n()
  const [dataUrl, setDataUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [size, setSize] = useState(0)
  const [mode, setMode] = useState<'uri' | 'css' | 'html'>('uri')

  const output =
    mode === 'css' && dataUrl
      ? `background-image: url("${dataUrl}");`
      : mode === 'html' && dataUrl
        ? `<img src="${dataUrl}" alt="${fileName}" />`
        : dataUrl

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Image', 'Görsel')} icon={Binary}>
        <FileDrop
          accept="image/*"
          onClear={() => {
            setDataUrl('')
            setFileName('')
          }}
          onFile={async (files) => {
            const file = files[0]
            if (!file) return
            setFileName(file.name)
            setSize(file.size)
            setDataUrl(await readAsDataUrl(file))
          }}
        />
        {fileName && (
          <p className="mt-2 truncate rounded-lg border border-line bg-surface/50 px-2.5 py-1.5 text-[10.5px] text-muted">
            {fileName} · {formatBytes(size, language)}
          </p>
        )}
        {dataUrl && (
          <div className="mt-3 space-y-2">
            <ChoiceChips
              ariaLabel="format"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'uri', label: 'Data URI' },
                { value: 'css', label: 'CSS' },
                { value: 'html', label: 'HTML' }
              ]}
            />
            <Stat label={bi(language, 'Encoded size', 'Kodlanmış boyut')} value={formatBytes(new Blob([dataUrl]).size, language)} hint={formatBytes(size, language)} />
          </div>
        )}
        <p className="mt-3 text-[10px] leading-relaxed text-muted/70">
          {bi(language, 'Large files make long data URIs. Keep images below 100 KB for CSS.', 'Büyük dosyalar uzun data URI üretir. CSS için görselleri 100 KB altında tut.')}
        </p>
      </Pane>
      <ResultPane title={bi(language, 'Output', 'Çıktı')} icon={Binary} value={output} onDownload={() => downloadText('image.txt', output)} />
    </div>
  )
}

export function ImageMetadataTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null)
  const [preview, setPreview] = useState('')

  const load = async (files: File[]) => {
    const next = files[0]
    if (!next) return
    setFile(next)
    const url = await readAsDataUrl(next)
    setPreview(url)
    const image = await loadImageFile(next)
    setDimensions({ width: image.naturalWidth, height: image.naturalHeight })
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Image file', 'Görsel dosyası')} icon={ImageIcon}>
        <FileDrop accept="image/*" files={file ? [file] : []} onFile={(files) => void load(files)} onClear={() => { setFile(null); setPreview(''); setDimensions(null) }} />
        <div className="mt-3">
          {preview ? (
            <img src={preview} alt="" className="checkerboard max-h-[220px] w-full rounded-xl border border-line object-contain" />
          ) : (
            <p className="text-[11px] text-muted">{bi(language, 'Choose an image to read its metadata.', 'Üst veriyi okumak için görsel seç.')}</p>
          )}
        </div>
      </Pane>
      <Pane title={bi(language, 'Metadata', 'Üst veri')} icon={Sparkles}>
        <div className="grid grid-cols-2 gap-2">
          <Stat label={bi(language, 'File name', 'Dosya adı')} value={file?.name ?? '—'} />
          <Stat label={bi(language, 'Type', 'Tür')} value={file?.type || '—'} />
          <Stat label={bi(language, 'Size', 'Boyut')} value={file ? formatBytes(file.size, language) : '—'} />
          <Stat label={bi(language, 'Last modified', 'Son değişim')} value={file ? new Date(file.lastModified).toLocaleDateString() : '—'} />
          <Stat label={bi(language, 'Width', 'Genişlik')} value={dimensions ? `${dimensions.width}px` : '—'} accent />
          <Stat label={bi(language, 'Height', 'Yükseklik')} value={dimensions ? `${dimensions.height}px` : '—'} accent />
          <Stat
            label={bi(language, 'Aspect ratio', 'En-boy oranı')}
            value={dimensions ? `${(dimensions.width / dimensions.height).toFixed(2)} : 1` : '—'}
          />
          <Stat
            label={bi(language, 'Megapixels', 'Megapiksel')}
            value={dimensions ? ((dimensions.width * dimensions.height) / 1_000_000).toFixed(2) : '—'}
          />
        </div>
      </Pane>
    </div>
  )
}

const FAVICON_SIZES = [16, 32, 48, 180]

export function FaviconGeneratorTool() {
  const { language } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [icons, setIcons] = useState<{ size: number; url: string }[]>([])
  const [background, setBackground] = useState('#0B0D12')

  const generate = async (files: File[]) => {
    const next = files[0]
    if (!next) return
    setFile(next)
    const generated: { size: number; url: string }[] = []
    for (const size of FAVICON_SIZES) {
      const blob = await resizeImageFile(next, size, size, 'image/png', 1)
      generated.push({ size, url: URL.createObjectURL(blob) })
    }
    setIcons(generated)
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Source image', 'Kaynak görsel')} icon={Sparkles}>
        <FileDrop accept="image/*" files={file ? [file] : []} onFile={(files) => void generate(files)} />
        <div className="mt-3">
          <FieldRow label={bi(language, 'Preview background', 'Önizleme arka planı')} value={background} onChange={setBackground} mono />
          <div className="mt-2 flex items-center gap-2">
            <input type="color" value={background} onChange={(event) => setBackground(event.target.value)} className="h-8 w-10 cursor-pointer rounded border border-line bg-surface" aria-label="background" />
            <span className="font-mono text-[10px] text-muted">{background}</span>
          </div>
        </div>
      </Pane>
      <Pane
        title={bi(language, 'Generated icons', 'Üretilen simgeler')}
        icon={Layers}
        actions={icons.length > 0 ? <CopyButton value={faviconHtml()} showLabel={false} variant="ghost" size="sm" /> : null}
      >
        {icons.length === 0 ? (
          <p className="text-[11px] text-muted">{bi(language, 'Choose a square image to generate icons.', 'Simge üretmek için kare bir görsel seç.')}</p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {icons.map((icon) => (
                <div key={icon.size} className="flex flex-col items-center gap-2 rounded-xl border border-line p-3" style={{ background }}>
                  <img src={icon.url} alt={`${icon.size}px`} width={icon.size} height={icon.size} className="max-h-[72px] max-w-[72px]" />
                  <span className="font-mono text-[9px] text-muted">{icon.size}px</span>
                  <Button variant="ghost" size="sm" onClick={() => void fetch(icon.url).then((response) => response.blob()).then((blob) => downloadBlob(blob, `favicon-${icon.size}x${icon.size}.png`))}>
                    {bi(language, 'Download', 'İndir')}
                  </Button>
                </div>
              ))}
            </div>
            <div>
              <FieldLabel>HTML</FieldLabel>
              <pre className="mt-1 overflow-auto rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[10px] leading-relaxed text-ink/80">{faviconHtml()}</pre>
            </div>
          </div>
        )}
      </Pane>
    </div>
  )
}

export function CssAnimationTool() {
  const { language } = useI18n()
  const [preset, setPreset] = useState<AnimationPreset>('slideUp')
  const [name, setName] = useState('fade')
  const [duration, setDuration] = useState(1)
  const [delay, setDelay] = useState(0)
  const [timing, setTiming] = useState('ease-out')
  const [iteration, setIteration] = useState('infinite')
  const [replay, setReplay] = useState(0)
  const css = buildAnimationCss({ name: 'preview', preset, duration, delay, timing, iteration })
  const exportCss = buildAnimationCss({ name, preset, duration, delay, timing, iteration })

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Animation', 'Animasyon')} icon={Film}>
        <div className="space-y-3">
          <div>
            <FieldLabel>{bi(language, 'Preset', 'Hazır')}</FieldLabel>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(Object.keys(ANIMATION_KEYFRAMES) as AnimationPreset[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPreset(item)}
                  className={item === preset ? 'rounded-md border border-accent/30 bg-accent/10 px-2 py-1 text-[10px] text-accent-strong' : 'rounded-md border border-line bg-surface px-2 py-1 text-[10px] text-muted hover:text-ink'}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <FieldRow label={bi(language, 'Class name', 'Sınıf adı')} value={name} onChange={setName} mono />
          <Slider label={bi(language, 'Duration', 'Süre')} value={duration} min={0.2} max={5} step={0.1} onChange={setDuration} unit="s" />
          <Slider label={bi(language, 'Delay', 'Gecikme')} value={delay} min={0} max={3} step={0.1} onChange={setDelay} unit="s" />
          <SelectRowInline label="timing" value={timing} onChange={setTiming} options={['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'steps(4, end)']} />
          <SelectRowInline label="iteration" value={iteration} onChange={setIteration} options={['infinite', '1', '2', '3']} />
          <Button variant="secondary" size="sm" onClick={() => setReplay((value) => value + 1)}>
            {bi(language, 'Replay', 'Yeniden oynat')}
          </Button>
        </div>
      </Pane>
      <Pane
        title={bi(language, 'Preview and CSS', 'Önizleme ve CSS')}
        icon={Film}
        actions={<CopyButton value={exportCss} showLabel={false} variant="ghost" size="sm" />}
      >
        <style>{css}</style>
        <div className="flex min-h-[190px] items-center justify-center rounded-xl border border-line bg-surface/40">
          <div key={replay} className={`flex h-20 w-20 items-center justify-center rounded-2xl bg-accent/80 text-[11px] font-semibold text-white animate-preview`}>
            {name || 'anim'}
          </div>
        </div>
        <pre className="mt-2 max-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-surface/50 p-3 font-mono text-[11px] leading-relaxed text-ink">
          {exportCss}
        </pre>
      </Pane>
    </div>
  )
}

function SelectRowInline({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return (
    <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
      {label}
      <Select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 h-8 w-full font-mono text-[11px] normal-case tracking-normal">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </Select>
    </label>
  )
}

export function GradientLibraryTool() {
  const { language } = useI18n()
  const [preset, setPreset] = useState(0)
  const [angle, setAngle] = useState(GRADIENT_PRESETS[0].angle)
  const [stops, setStops] = useState<GradientStop[]>(GRADIENT_PRESETS[0].stops)
  const [type, setType] = useState<'linear' | 'radial'>('linear')
  const gradient = buildGradientCss(type, angle, stops)
  const css = `background: ${gradient};`

  const applyPreset = (index: number) => {
    setPreset(index)
    setAngle(GRADIENT_PRESETS[index].angle)
    setStops(GRADIENT_PRESETS[index].stops)
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Presets', 'Hazır gradyaplar')} icon={Palette}>
        <div className="grid grid-cols-2 gap-2">
          {GRADIENT_PRESETS.map((item, index) => (
            <button
              key={item.name}
              type="button"
              onClick={() => applyPreset(index)}
              className={index === preset ? 'rounded-lg border-2 border-accent p-1' : 'rounded-lg border border-line p-1'}
            >
              <span className="flex h-10 w-full items-center justify-center rounded text-[9px] text-white/90" style={{ background: buildGradientCss('linear', item.angle, item.stops) }}>
                {item.name}
              </span>
            </button>
          ))}
        </div>
      </Pane>
      <Pane title={bi(language, 'Builder', 'Kurucu')} icon={Palette} actions={<CopyButton value={css} showLabel={false} variant="ghost" size="sm" />}>
        <div className="h-36 rounded-xl border border-line" style={{ background: gradient }} />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <ChoiceChips
            ariaLabel="type"
            value={type}
            onChange={setType}
            options={[
              { value: 'linear', label: 'linear' },
              { value: 'radial', label: 'radial' }
            ]}
          />
          <Slider label={bi(language, 'Angle', 'Açı')} value={angle} min={0} max={360} onChange={setAngle} unit="°" />
        </div>
        <div className="mt-2 space-y-2">
          {stops.map((stop, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="color"
                value={stop.color}
                onChange={(event) => {
                  const next = [...stops]
                  next[index] = { ...stop, color: event.target.value }
                  setStops(next)
                }}
                className="h-8 w-10 cursor-pointer rounded border border-line bg-surface"
                aria-label={bi(language, 'Stop color', 'Durak rengi')}
              />
              <Input value={stop.color} onChange={(event) => {
                const next = [...stops]
                next[index] = { ...stop, color: event.target.value }
                setStops(next)
              }} className="h-8 w-[100px] font-mono text-[11px]" />
              <input type="range" min={0} max={100} value={stop.position} onChange={(event) => {
                const next = [...stops]
                next[index] = { ...stop, position: Number(event.target.value) }
                setStops(next)
              }} className="h-1.5 flex-1 accent-[var(--dp-accent)]" />
              <span className="w-9 text-right font-mono text-[10px] text-muted">{stop.position}%</span>
              <Button variant="ghost" size="sm" onClick={() => setStops(stops.filter((_, position) => position !== index))} disabled={stops.length <= 2}>
                ×
              </Button>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setStops([...stops, { color: '#ffffff', position: 100 }])}>
            + {bi(language, 'Add stop', 'Durak ekle')}
          </Button>
        </div>
        <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[11px] text-ink">{css}</pre>
      </Pane>
    </div>
  )
}

export function FlexboxPlaygroundTool() {
  const { language } = useI18n()
  const [direction, setDirection] = useState('row')
  const [justify, setJustify] = useState('flex-start')
  const [align, setAlign] = useState('stretch')
  const [wrap, setWrap] = useState('nowrap')
  const [gap, setGap] = useState(12)
  const [itemCount, setItemCount] = useState(4)
  const css = buildFlexCss({ direction, justify, align, wrap, gap, itemCount })

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Flex settings', 'Flex ayarları')} icon={LayoutGrid}>
        <div className="space-y-2">
          <SelectRowInline label="flex-direction" value={direction} onChange={setDirection} options={['row', 'row-reverse', 'column', 'column-reverse']} />
          <SelectRowInline label="justify-content" value={justify} onChange={setJustify} options={['flex-start', 'flex-end', 'center', 'space-between', 'space-around', 'space-evenly']} />
          <SelectRowInline label="align-items" value={align} onChange={setAlign} options={['stretch', 'flex-start', 'flex-end', 'center', 'baseline']} />
          <SelectRowInline label="flex-wrap" value={wrap} onChange={setWrap} options={['nowrap', 'wrap', 'wrap-reverse']} />
          <Slider label="gap" value={gap} min={0} max={40} onChange={setGap} unit="px" />
          <Slider label={bi(language, 'Items', 'Öğeler')} value={itemCount} min={1} max={10} onChange={setItemCount} />
        </div>
      </Pane>
      <Pane title={bi(language, 'Preview', 'Önizleme')} icon={LayoutGrid} actions={<CopyButton value={css} showLabel={false} variant="ghost" size="sm" />}>
        <div
          className="min-h-[260px] rounded-xl border border-line bg-surface/40 p-3"
          style={{ display: 'flex', flexDirection: direction as 'row', justifyContent: justify, alignItems: align, flexWrap: wrap as 'nowrap', gap }}
        >
          {Array.from({ length: itemCount }, (_, index) => (
            <div key={index} className="flex h-14 min-w-[64px] flex-1 items-center justify-center rounded-lg bg-accent/20 font-mono text-[11px] text-accent-strong ring-1 ring-accent/25">
              {index + 1}
            </div>
          ))}
        </div>
        <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[11px] text-ink">{css}</pre>
      </Pane>
    </div>
  )
}

export function GridGeneratorTool() {
  const { language } = useI18n()
  const [columns, setColumns] = useState(3)
  const [rows, setRows] = useState(2)
  const [columnGap, setColumnGap] = useState(12)
  const [rowGap, setRowGap] = useState(12)
  const [autoFlow, setAutoFlow] = useState('row')
  const items = columns * rows
  const css = buildGridCss({ columns, rows, columnGap, rowGap, autoFlow, items })

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Grid settings', 'Grid ayarları')} icon={Layers}>
        <div className="space-y-2">
          <Slider label={bi(language, 'Columns', 'Sütunlar')} value={columns} min={1} max={8} onChange={setColumns} />
          <Slider label={bi(language, 'Rows', 'Satırlar')} value={rows} min={1} max={8} onChange={setRows} />
          <Slider label="column-gap" value={columnGap} min={0} max={40} onChange={setColumnGap} unit="px" />
          <Slider label="row-gap" value={rowGap} min={0} max={40} onChange={setRowGap} unit="px" />
          <SelectRowInline label="grid-auto-flow" value={autoFlow} onChange={setAutoFlow} options={['row', 'column', 'dense']} />
        </div>
      </Pane>
      <Pane title={bi(language, 'Preview', 'Önizleme')} icon={Layers} actions={<CopyButton value={css} showLabel={false} variant="ghost" size="sm" />}>
        <div
          className="min-h-[260px] rounded-xl border border-line bg-surface/40 p-3"
          style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(56px, auto))`, columnGap, rowGap, gridAutoFlow: autoFlow as 'row' }}
        >
          {Array.from({ length: items }, (_, index) => (
            <div key={index} className="flex items-center justify-center rounded-lg bg-teal/15 font-mono text-[11px] text-teal ring-1 ring-teal/25">
              {index + 1}
            </div>
          ))}
        </div>
        <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[11px] text-ink">{css}</pre>
      </Pane>
    </div>
  )
}

export function TransformGeneratorTool() {
  const { language } = useI18n()
  const [translateX, setTranslateX] = useState(0)
  const [translateY, setTranslateY] = useState(0)
  const [rotate, setRotate] = useState(0)
  const [scale, setScale] = useState(1)
  const [skewX, setSkewX] = useState(0)
  const [skewY, setSkewY] = useState(0)
  const css = buildTransformCss({ translateX, translateY, rotate, scale, skewX, skewY })
  const transform = `translate(${translateX}px, ${translateY}px) rotate(${rotate}deg) scale(${scale}) skew(${skewX}deg, ${skewY}deg)`

  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Pane title={bi(language, 'Transform settings', 'Transform ayarları')} icon={Move3d}>
        <div className="space-y-2">
          <Slider label="translateX" value={translateX} min={-120} max={120} onChange={setTranslateX} unit="px" />
          <Slider label="translateY" value={translateY} min={-120} max={120} onChange={setTranslateY} unit="px" />
          <Slider label="rotate" value={rotate} min={-180} max={180} onChange={setRotate} unit="°" />
          <Slider label="scale" value={scale} min={0.2} max={2.5} step={0.05} onChange={setScale} unit="×" />
          <Slider label="skewX" value={skewX} min={-45} max={45} onChange={setSkewX} unit="°" />
          <Slider label="skewY" value={skewY} min={-45} max={45} onChange={setSkewY} unit="°" />
        </div>
      </Pane>
      <Pane title={bi(language, 'Preview', 'Önizleme')} icon={Move3d} actions={<CopyButton value={css} showLabel={false} variant="ghost" size="sm" />}>
        <div className="dot-grid flex min-h-[260px] items-center justify-center overflow-hidden rounded-xl border border-line bg-surface/40">
          <div className="flex h-24 w-40 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-teal text-[11px] font-semibold text-white" style={{ transform }}>
            DevPocket
          </div>
        </div>
        <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-surface/50 p-2.5 font-mono text-[11px] text-ink">{css}</pre>
      </Pane>
    </div>
  )
}
