import type { LucideIcon } from 'lucide-react'
import {
  Binary,
  BookOpen,
  Boxes,
  Braces,
  CaseSensitive,
  Clock3,
  Code2,
  Container,
  Crop,
  Database,
  Dices,
  Eraser,
  FileArchive,
  FileCode2,
  FileJson,
  FileText,
  Film,
  FingerprintPattern,
  FolderTree,
  GitBranch,
  GitCompareArrows,
  Globe,
  Hash,
  Image,
  KeyRound,
  Keyboard,
  Layers,
  LayoutGrid,
  Link,
  Link2,
  ListFilter,
  ListOrdered,
  LockKeyhole,
  Mail,
  Monitor,
  Move3d,
  Network,
  NotebookPen,
  Package,
  Paintbrush,
  Palette,
  Pilcrow,
  Pipette,
  QrCode,
  Regex,
  Repeat2,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Table,
  Tag,
  Terminal,
  Type,
  Webhook,
  WholeWord,
  Wrench,
  Zap
} from 'lucide-react'
import type { Translate } from '@/types'

export type ToolCategory =
  | 'data'
  | 'text'
  | 'generators'
  | 'security'
  | 'design'
  | 'time'
  | 'api'
  | 'dev'
  | 'database'
  | 'files'
  | 'productivity'

export type ToolAccent = 'violet' | 'teal' | 'blue' | 'amber' | 'rose' | 'cyan'

export interface ToolDefinition {
  id: string
  path: string
  category: ToolCategory
  icon: LucideIcon
  accent: ToolAccent
  nameKey: string
  descriptionKey: string
  keywords: string[]
  shortcut?: string
}

export interface ToolCategoryDefinition {
  id: ToolCategory
  icon: LucideIcon
  nameKey: string
  descriptionKey: string
}

export const tools: ToolDefinition[] = [
  {
    id: 'json',
    path: '/tools/json',
    category: 'data',
    icon: Braces,
    accent: 'violet',
    nameKey: 'tool.json.name',
    descriptionKey: 'tool.json.desc',
    shortcut: 'Ctrl+Shift+J',
    keywords: ['json',
      'format',
      'formatter',
      'beautify',
      'pretty',
      'minify',
      'compact',
      'validate',
      'validator',
      'syntax',
      'tree',
      'viewer',
      'developer',
      'biçimlendir',
      'biçimlendirici',
      'güzelleştir',
      'küçült',
      'doğrula',
      'ağaç',
      'görüntüleyici']
  },
  {
    id: 'base64',
    path: '/tools/base64',
    category: 'data',
    icon: Binary,
    accent: 'blue',
    nameKey: 'tool.base64.name',
    descriptionKey: 'tool.base64.desc',
    shortcut: 'Ctrl+Shift+B',
    keywords: ['base64',
      'encode',
      'decode',
      'unicode',
      'text',
      'string',
      'binary',
      'kodla',
      'çöz',
      'metin',
      'kodlama',
      'çözme']
  },
  {
    id: 'uuid',
    path: '/tools/uuid',
    category: 'generators',
    icon: FingerprintPattern,
    accent: 'teal',
    nameKey: 'tool.uuid.name',
    descriptionKey: 'tool.uuid.desc',
    shortcut: 'Ctrl+Shift+U',
    keywords: ['uuid',
      'guid',
      'v4',
      'identifier',
      'random',
      'secure',
      'generate',
      'kimlik',
      'rastgele',
      'oluştur',
      'üret']
  },
  {
    id: 'hash',
    path: '/tools/hash',
    category: 'security',
    icon: Hash,
    accent: 'amber',
    nameKey: 'tool.hash.name',
    descriptionKey: 'tool.hash.desc',
    keywords: ['hash',
      'sha',
      'sha256',
      'sha384',
      'sha512',
      'checksum',
      'digest',
      'file',
      'security',
      'özet',
      'dosya',
      'güvenlik',
      'doğrulama']
  },
  {
    id: 'diff',
    path: '/tools/diff',
    category: 'text',
    icon: GitCompareArrows,
    accent: 'rose',
    nameKey: 'tool.diff.name',
    descriptionKey: 'tool.diff.desc',
    keywords: ['diff',
      'compare',
      'comparison',
      'text',
      'changes',
      'side by side',
      'unified',
      'patch',
      'karşılaştır',
      'fark',
      'metin',
      'değişiklik',
      'yan yana']
  },
  {
    id: 'regex',
    path: '/tools/regex',
    category: 'text',
    icon: Regex,
    accent: 'cyan',
    nameKey: 'tool.regex.name',
    descriptionKey: 'tool.regex.desc',
    keywords: ['regex',
      'regexp',
      'regular expression',
      'pattern',
      'match',
      'capture',
      'test',
      'desen',
      'eşleşme',
      'yakalama',
      'düzenli ifade']
  },
  {
    id: 'color',
    path: '/tools/color',
    category: 'design',
    icon: Palette,
    accent: 'violet',
    nameKey: 'tool.color.name',
    descriptionKey: 'tool.color.desc',
    shortcut: 'Ctrl+Shift+C',
    keywords: ['color',
      'colour',
      'hex',
      'rgb',
      'rgba',
      'hsl',
      'hsla',
      'converter',
      'picker',
      'palette',
      'renk',
      'dönüştürücü',
      'seçici']
  },
  {
    id: 'timestamp',
    path: '/tools/timestamp',
    category: 'time',
    icon: Clock3,
    accent: 'blue',
    nameKey: 'tool.timestamp.name',
    descriptionKey: 'tool.timestamp.desc',
    keywords: ['timestamp',
      'unix',
      'epoch',
      'date',
      'time',
      'utc',
      'timezone',
      'convert',
      'zaman',
      'tarih',
      'saat',
      'dönüştür',
      'zaman damgası']
  },
  {
    id: 'qr',
    path: '/tools/qr',
    category: 'generators',
    icon: QrCode,
    accent: 'teal',
    nameKey: 'tool.qr.name',
    descriptionKey: 'tool.qr.desc',
    keywords: ['qr',
      'qr code',
      'barcode',
      'url',
      'link',
      'image',
      'png',
      'generate',
      'kod',
      'oluştur',
      'görsel',
      'bağlantı']
  },
  {
    id: 'url-encoder',
    path: '/tools/url-encoder',
    category: 'data',
    icon: Link2,
    accent: 'violet',
    nameKey: 'tool.url-encoder.name',
    descriptionKey: 'tool.url-encoder.desc',
    keywords: ['url-encoder']
  },
  {
    id: 'html-entities',
    path: '/tools/html-entities',
    category: 'data',
    icon: Code2,
    accent: 'violet',
    nameKey: 'tool.html-entities.name',
    descriptionKey: 'tool.html-entities.desc',
    keywords: ['html-entities']
  },
  {
    id: 'cron',
    path: '/tools/cron',
    category: 'time',
    icon: Clock3,
    accent: 'violet',
    nameKey: 'tool.cron.name',
    descriptionKey: 'tool.cron.desc',
    keywords: ['cron']
  },
  {
    id: 'regex-library',
    path: '/tools/regex-library',
    category: 'data',
    icon: BookOpen,
    accent: 'violet',
    nameKey: 'tool.regex-library.name',
    descriptionKey: 'tool.regex-library.desc',
    keywords: ['regex-library']
  },
  {
    id: 'http-status',
    path: '/tools/http-status',
    category: 'data',
    icon: Globe,
    accent: 'violet',
    nameKey: 'tool.http-status.name',
    descriptionKey: 'tool.http-status.desc',
    keywords: ['http-status']
  },
  {
    id: 'mime',
    path: '/tools/mime',
    category: 'data',
    icon: FileText,
    accent: 'violet',
    nameKey: 'tool.mime.name',
    descriptionKey: 'tool.mime.desc',
    keywords: ['mime']
  },
  {
    id: 'user-agent',
    path: '/tools/user-agent',
    category: 'data',
    icon: Monitor,
    accent: 'violet',
    nameKey: 'tool.user-agent.name',
    descriptionKey: 'tool.user-agent.desc',
    keywords: ['user-agent']
  },
  {
    id: 'markdown-table',
    path: '/tools/markdown-table',
    category: 'data',
    icon: Table,
    accent: 'violet',
    nameKey: 'tool.markdown-table.name',
    descriptionKey: 'tool.markdown-table.desc',
    keywords: ['markdown-table']
  },
  {
    id: 'unix-permissions',
    path: '/tools/unix-permissions',
    category: 'data',
    icon: ShieldCheck,
    accent: 'violet',
    nameKey: 'tool.unix-permissions.name',
    descriptionKey: 'tool.unix-permissions.desc',
    keywords: ['unix-permissions']
  },
  {
    id: 'xml',
    path: '/tools/xml',
    category: 'data',
    icon: FileCode2,
    accent: 'violet',
    nameKey: 'tool.xml.name',
    descriptionKey: 'tool.xml.desc',
    keywords: ['xml']
  },
  {
    id: 'html',
    path: '/tools/html',
    category: 'data',
    icon: Code2,
    accent: 'violet',
    nameKey: 'tool.html.name',
    descriptionKey: 'tool.html.desc',
    keywords: ['html']
  },
  {
    id: 'css',
    path: '/tools/css',
    category: 'data',
    icon: Paintbrush,
    accent: 'violet',
    nameKey: 'tool.css.name',
    descriptionKey: 'tool.css.desc',
    keywords: ['css']
  },
  {
    id: 'javascript',
    path: '/tools/javascript',
    category: 'data',
    icon: Braces,
    accent: 'violet',
    nameKey: 'tool.javascript.name',
    descriptionKey: 'tool.javascript.desc',
    keywords: ['javascript']
  },
  {
    id: 'sql',
    path: '/tools/sql',
    category: 'data',
    icon: Database,
    accent: 'violet',
    nameKey: 'tool.sql.name',
    descriptionKey: 'tool.sql.desc',
    keywords: ['sql']
  },
  {
    id: 'yaml',
    path: '/tools/yaml',
    category: 'data',
    icon: FileText,
    accent: 'violet',
    nameKey: 'tool.yaml.name',
    descriptionKey: 'tool.yaml.desc',
    keywords: ['yaml']
  },
  {
    id: 'toml',
    path: '/tools/toml',
    category: 'data',
    icon: FileText,
    accent: 'violet',
    nameKey: 'tool.toml.name',
    descriptionKey: 'tool.toml.desc',
    keywords: ['toml']
  },
  {
    id: 'csv-json',
    path: '/tools/csv-json',
    category: 'data',
    icon: Table,
    accent: 'violet',
    nameKey: 'tool.csv-json.name',
    descriptionKey: 'tool.csv-json.desc',
    keywords: ['csv-json']
  },
  {
    id: 'markdown-preview',
    path: '/tools/markdown-preview',
    category: 'data',
    icon: NotebookPen,
    accent: 'violet',
    nameKey: 'tool.markdown-preview.name',
    descriptionKey: 'tool.markdown-preview.desc',
    keywords: ['markdown-preview']
  },
  {
    id: 'jwt',
    path: '/tools/jwt',
    category: 'data',
    icon: KeyRound,
    accent: 'violet',
    nameKey: 'tool.jwt.name',
    descriptionKey: 'tool.jwt.desc',
    keywords: ['jwt']
  },
  {
    id: 'password',
    path: '/tools/password',
    category: 'security',
    icon: KeyRound,
    accent: 'violet',
    nameKey: 'tool.password.name',
    descriptionKey: 'tool.password.desc',
    keywords: ['password']
  },
  {
    id: 'secure-random',
    path: '/tools/secure-random',
    category: 'security',
    icon: Dices,
    accent: 'violet',
    nameKey: 'tool.secure-random.name',
    descriptionKey: 'tool.secure-random.desc',
    keywords: ['secure-random']
  },
  {
    id: 'hmac',
    path: '/tools/hmac',
    category: 'security',
    icon: ShieldCheck,
    accent: 'violet',
    nameKey: 'tool.hmac.name',
    descriptionKey: 'tool.hmac.desc',
    keywords: ['hmac']
  },
  {
    id: 'rsa',
    path: '/tools/rsa',
    category: 'security',
    icon: LockKeyhole,
    accent: 'violet',
    nameKey: 'tool.rsa.name',
    descriptionKey: 'tool.rsa.desc',
    keywords: ['rsa']
  },
  {
    id: 'bcrypt',
    path: '/tools/bcrypt',
    category: 'security',
    icon: LockKeyhole,
    accent: 'violet',
    nameKey: 'tool.bcrypt.name',
    descriptionKey: 'tool.bcrypt.desc',
    keywords: ['bcrypt']
  },
  {
    id: 'api-key',
    path: '/tools/api-key',
    category: 'security',
    icon: KeyRound,
    accent: 'violet',
    nameKey: 'tool.api-key.name',
    descriptionKey: 'tool.api-key.desc',
    keywords: ['api-key']
  },
  {
    id: 'nanoid',
    path: '/tools/nanoid',
    category: 'security',
    icon: FingerprintPattern,
    accent: 'violet',
    nameKey: 'tool.nanoid.name',
    descriptionKey: 'tool.nanoid.desc',
    keywords: ['nanoid']
  },
  {
    id: 'ulid',
    path: '/tools/ulid',
    category: 'security',
    icon: FingerprintPattern,
    accent: 'violet',
    nameKey: 'tool.ulid.name',
    descriptionKey: 'tool.ulid.desc',
    keywords: ['ulid']
  },
  {
    id: 'word-counter',
    path: '/tools/word-counter',
    category: 'text',
    icon: WholeWord,
    accent: 'violet',
    nameKey: 'tool.word-counter.name',
    descriptionKey: 'tool.word-counter.desc',
    keywords: ['word-counter']
  },
  {
    id: 'character-counter',
    path: '/tools/character-counter',
    category: 'text',
    icon: CaseSensitive,
    accent: 'violet',
    nameKey: 'tool.character-counter.name',
    descriptionKey: 'tool.character-counter.desc',
    keywords: ['character-counter']
  },
  {
    id: 'line-counter',
    path: '/tools/line-counter',
    category: 'text',
    icon: ListOrdered,
    accent: 'violet',
    nameKey: 'tool.line-counter.name',
    descriptionKey: 'tool.line-counter.desc',
    keywords: ['line-counter']
  },
  {
    id: 'text-case',
    path: '/tools/text-case',
    category: 'text',
    icon: Type,
    accent: 'violet',
    nameKey: 'tool.text-case.name',
    descriptionKey: 'tool.text-case.desc',
    keywords: ['text-case']
  },
  {
    id: 'remove-duplicates',
    path: '/tools/remove-duplicates',
    category: 'text',
    icon: Eraser,
    accent: 'violet',
    nameKey: 'tool.remove-duplicates.name',
    descriptionKey: 'tool.remove-duplicates.desc',
    keywords: ['remove-duplicates']
  },
  {
    id: 'sort-lines',
    path: '/tools/sort-lines',
    category: 'text',
    icon: ListOrdered,
    accent: 'violet',
    nameKey: 'tool.sort-lines.name',
    descriptionKey: 'tool.sort-lines.desc',
    keywords: ['sort-lines']
  },
  {
    id: 'reverse-text',
    path: '/tools/reverse-text',
    category: 'text',
    icon: Repeat2,
    accent: 'violet',
    nameKey: 'tool.reverse-text.name',
    descriptionKey: 'tool.reverse-text.desc',
    keywords: ['reverse-text']
  },
  {
    id: 'slug',
    path: '/tools/slug',
    category: 'text',
    icon: Link,
    accent: 'violet',
    nameKey: 'tool.slug.name',
    descriptionKey: 'tool.slug.desc',
    keywords: ['slug']
  },
  {
    id: 'lorem-ipsum',
    path: '/tools/lorem-ipsum',
    category: 'text',
    icon: Pilcrow,
    accent: 'violet',
    nameKey: 'tool.lorem-ipsum.name',
    descriptionKey: 'tool.lorem-ipsum.desc',
    keywords: ['lorem-ipsum']
  },
  {
    id: 'escape',
    path: '/tools/escape',
    category: 'text',
    icon: Code2,
    accent: 'violet',
    nameKey: 'tool.escape.name',
    descriptionKey: 'tool.escape.desc',
    keywords: ['escape']
  },
  {
    id: 'http-request',
    path: '/tools/http-request',
    category: 'api',
    icon: Globe,
    accent: 'violet',
    nameKey: 'tool.http-request.name',
    descriptionKey: 'tool.http-request.desc',
    keywords: ['http', 'request', 'rest', 'api', 'fetch', 'post', 'get', 'istek']
  },
  {
    id: 'api-response',
    path: '/tools/api-response',
    category: 'api',
    icon: Braces,
    accent: 'blue',
    nameKey: 'tool.api-response.name',
    descriptionKey: 'tool.api-response.desc',
    keywords: ['response', 'api', 'json', 'status', 'headers', 'yanıt']
  },
  {
    id: 'webhook-payload',
    path: '/tools/webhook-payload',
    category: 'api',
    icon: Webhook,
    accent: 'teal',
    nameKey: 'tool.webhook-payload.name',
    descriptionKey: 'tool.webhook-payload.desc',
    keywords: ['webhook', 'payload', 'github', 'stripe', 'event', 'yük']
  },
  {
    id: 'og-preview',
    path: '/tools/og-preview',
    category: 'api',
    icon: Image,
    accent: 'rose',
    nameKey: 'tool.og-preview.name',
    descriptionKey: 'tool.og-preview.desc',
    keywords: ['open graph', 'og', 'meta', 'social', 'card', 'preview', 'önizleme']
  },
  {
    id: 'url-parser',
    path: '/tools/url-parser',
    category: 'api',
    icon: Link,
    accent: 'cyan',
    nameKey: 'tool.url-parser.name',
    descriptionKey: 'tool.url-parser.desc',
    keywords: ['url', 'uri', 'parse', 'query', 'host', 'ayrıştır']
  },
  {
    id: 'http-headers',
    path: '/tools/http-headers',
    category: 'api',
    icon: ListFilter,
    accent: 'amber',
    nameKey: 'tool.http-headers.name',
    descriptionKey: 'tool.http-headers.desc',
    keywords: ['header', 'http', 'authorization', 'cookie', 'content-type', 'başlık']
  },
  {
    id: 'robots-txt',
    path: '/tools/robots-txt',
    category: 'api',
    icon: FileText,
    accent: 'teal',
    nameKey: 'tool.robots-txt.name',
    descriptionKey: 'tool.robots-txt.desc',
    keywords: ['robots', 'seo', 'crawler', 'sitemap', 'disallow', 'tarayıcı']
  },
  {
    id: 'openapi-viewer',
    path: '/tools/openapi-viewer',
    category: 'api',
    icon: FileJson,
    accent: 'violet',
    nameKey: 'tool.openapi-viewer.name',
    descriptionKey: 'tool.openapi-viewer.desc',
    keywords: ['openapi', 'swagger', 'spec', 'endpoint', 'rest', 'api']
  },
  {
    id: 'query-string',
    path: '/tools/query-string',
    category: 'api',
    icon: Link,
    accent: 'blue',
    nameKey: 'tool.query-string.name',
    descriptionKey: 'tool.query-string.desc',
    keywords: ['query', 'string', 'url', 'params', 'encode', 'sorgu']
  },
  {
    id: 'curl-converter',
    path: '/tools/curl-converter',
    category: 'api',
    icon: Terminal,
    accent: 'rose',
    nameKey: 'tool.curl-converter.name',
    descriptionKey: 'tool.curl-converter.desc',
    keywords: ['curl', 'fetch', 'python', 'go', 'terminal', 'convert', 'dönüştür']
  },
  {
    id: 'snippet-manager',
    path: '/tools/snippet-manager',
    category: 'dev',
    icon: Code2,
    accent: 'violet',
    nameKey: 'tool.snippet-manager.name',
    descriptionKey: 'tool.snippet-manager.desc',
    keywords: ['snippet', 'code', 'save', 'search', 'kod', 'parça']
  },
  {
    id: 'gitignore-generator',
    path: '/tools/gitignore-generator',
    category: 'dev',
    icon: FileText,
    accent: 'amber',
    nameKey: 'tool.gitignore-generator.name',
    descriptionKey: 'tool.gitignore-generator.desc',
    keywords: ['gitignore', 'git', 'ignore', 'template', 'node', 'python']
  },
  {
    id: 'changelog-generator',
    path: '/tools/changelog-generator',
    category: 'dev',
    icon: NotebookPen,
    accent: 'teal',
    nameKey: 'tool.changelog-generator.name',
    descriptionKey: 'tool.changelog-generator.desc',
    keywords: ['changelog', 'release', 'commit', 'keep a changelog', 'sürüm']
  },
  {
    id: 'docker-compose-formatter',
    path: '/tools/docker-compose-formatter',
    category: 'dev',
    icon: Container,
    accent: 'blue',
    nameKey: 'tool.docker-compose-formatter.name',
    descriptionKey: 'tool.docker-compose-formatter.desc',
    keywords: ['docker', 'compose', 'yaml', 'format', 'container']
  },
  {
    id: 'env-editor',
    path: '/tools/env-editor',
    category: 'dev',
    icon: SlidersHorizontal,
    accent: 'rose',
    nameKey: 'tool.env-editor.name',
    descriptionKey: 'tool.env-editor.desc',
    keywords: ['env', 'environment', 'dotenv', 'secret', 'ortam']
  },
  {
    id: 'git-command-generator',
    path: '/tools/git-command-generator',
    category: 'dev',
    icon: GitBranch,
    accent: 'cyan',
    nameKey: 'tool.git-command-generator.name',
    descriptionKey: 'tool.git-command-generator.desc',
    keywords: ['git', 'command', 'commit', 'branch', 'rebase', 'komut']
  },
  {
    id: 'package-json-generator',
    path: '/tools/package-json-generator',
    category: 'dev',
    icon: Package,
    accent: 'violet',
    nameKey: 'tool.package-json-generator.name',
    descriptionKey: 'tool.package-json-generator.desc',
    keywords: ['package.json', 'npm', 'node', 'scripts', 'dependencies']
  },
  {
    id: 'semver-calculator',
    path: '/tools/semver-calculator',
    category: 'dev',
    icon: Tag,
    accent: 'teal',
    nameKey: 'tool.semver-calculator.name',
    descriptionKey: 'tool.semver-calculator.desc',
    keywords: ['semver', 'version', 'major', 'minor', 'patch', 'sürüm']
  },
  {
    id: 'license-generator',
    path: '/tools/license-generator',
    category: 'dev',
    icon: Scale,
    accent: 'amber',
    nameKey: 'tool.license-generator.name',
    descriptionKey: 'tool.license-generator.desc',
    keywords: ['license', 'mit', 'apache', 'gpl', 'bsd', 'lisans']
  },
  {
    id: 'html-email-preview',
    path: '/tools/html-email-preview',
    category: 'dev',
    icon: Mail,
    accent: 'rose',
    nameKey: 'tool.html-email-preview.name',
    descriptionKey: 'tool.html-email-preview.desc',
    keywords: ['email', 'html', 'preview', 'newsletter', 'e-posta']
  },
  {
    id: 'svg-viewer',
    path: '/tools/svg-viewer',
    category: 'design',
    icon: Image,
    accent: 'violet',
    nameKey: 'tool.svg-viewer.name',
    descriptionKey: 'tool.svg-viewer.desc',
    keywords: ['svg', 'vector', 'view', 'render', 'görsel']
  },
  {
    id: 'svg-optimizer',
    path: '/tools/svg-optimizer',
    category: 'design',
    icon: Zap,
    accent: 'teal',
    nameKey: 'tool.svg-optimizer.name',
    descriptionKey: 'tool.svg-optimizer.desc',
    keywords: ['svg', 'optimize', 'minify', 'compress', 'küçült']
  },
  {
    id: 'image-to-base64',
    path: '/tools/image-to-base64',
    category: 'design',
    icon: Binary,
    accent: 'blue',
    nameKey: 'tool.image-to-base64.name',
    descriptionKey: 'tool.image-to-base64.desc',
    keywords: ['image', 'base64', 'data uri', 'encode', 'görsel']
  },
  {
    id: 'image-metadata',
    path: '/tools/image-metadata',
    category: 'design',
    icon: Image,
    accent: 'cyan',
    nameKey: 'tool.image-metadata.name',
    descriptionKey: 'tool.image-metadata.desc',
    keywords: ['image', 'metadata', 'dimensions', 'size', 'exif', 'görsel']
  },
  {
    id: 'favicon-generator',
    path: '/tools/favicon-generator',
    category: 'design',
    icon: Sparkles,
    accent: 'amber',
    nameKey: 'tool.favicon-generator.name',
    descriptionKey: 'tool.favicon-generator.desc',
    keywords: ['favicon', 'icon', 'png', 'site', 'simge']
  },
  {
    id: 'css-animation',
    path: '/tools/css-animation',
    category: 'design',
    icon: Film,
    accent: 'rose',
    nameKey: 'tool.css-animation.name',
    descriptionKey: 'tool.css-animation.desc',
    keywords: ['css', 'animation', 'keyframes', 'animasyon']
  },
  {
    id: 'gradient-library',
    path: '/tools/gradient-library',
    category: 'design',
    icon: Palette,
    accent: 'violet',
    nameKey: 'tool.gradient-library.name',
    descriptionKey: 'tool.gradient-library.desc',
    keywords: ['gradient', 'css', 'linear', 'radial', 'renk', 'gradyan']
  },
  {
    id: 'flexbox-playground',
    path: '/tools/flexbox-playground',
    category: 'design',
    icon: LayoutGrid,
    accent: 'teal',
    nameKey: 'tool.flexbox-playground.name',
    descriptionKey: 'tool.flexbox-playground.desc',
    keywords: ['flex', 'flexbox', 'css', 'layout', 'justify', 'align']
  },
  {
    id: 'grid-generator',
    path: '/tools/grid-generator',
    category: 'design',
    icon: Layers,
    accent: 'blue',
    nameKey: 'tool.grid-generator.name',
    descriptionKey: 'tool.grid-generator.desc',
    keywords: ['grid', 'css', 'layout', 'columns', 'rows', 'ızgara']
  },
  {
    id: 'transform-generator',
    path: '/tools/transform-generator',
    category: 'design',
    icon: Move3d,
    accent: 'cyan',
    nameKey: 'tool.transform-generator.name',
    descriptionKey: 'tool.transform-generator.desc',
    keywords: ['transform', 'css', 'rotate', 'scale', 'translate', 'skew']
  },
  {
    id: 'sql-schema-generator',
    path: '/tools/sql-schema-generator',
    category: 'database',
    icon: Database,
    accent: 'violet',
    nameKey: 'tool.sql-schema-generator.name',
    descriptionKey: 'tool.sql-schema-generator.desc',
    keywords: ['sql', 'schema', 'create table', 'database', 'şema']
  },
  {
    id: 'sql-insert-generator',
    path: '/tools/sql-insert-generator',
    category: 'database',
    icon: Table,
    accent: 'teal',
    nameKey: 'tool.sql-insert-generator.name',
    descriptionKey: 'tool.sql-insert-generator.desc',
    keywords: ['sql', 'insert', 'values', 'rows', 'ekle']
  },
  {
    id: 'sqlite-viewer',
    path: '/tools/sqlite-viewer',
    category: 'database',
    icon: Database,
    accent: 'blue',
    nameKey: 'tool.sqlite-viewer.name',
    descriptionKey: 'tool.sqlite-viewer.desc',
    keywords: ['sqlite', 'database', 'db', 'select', 'veritabanı']
  },
  {
    id: 'csv-explorer',
    path: '/tools/csv-explorer',
    category: 'database',
    icon: Table,
    accent: 'cyan',
    nameKey: 'tool.csv-explorer.name',
    descriptionKey: 'tool.csv-explorer.desc',
    keywords: ['csv', 'table', 'data', 'filter', 'sort', 'tablo']
  },
  {
    id: 'connection-string',
    path: '/tools/connection-string',
    category: 'database',
    icon: Link,
    accent: 'amber',
    nameKey: 'tool.connection-string.name',
    descriptionKey: 'tool.connection-string.desc',
    keywords: ['connection', 'string', 'postgres', 'mysql', 'mongo', 'bağlantı']
  },
  {
    id: 'db-diagram',
    path: '/tools/db-diagram',
    category: 'database',
    icon: Network,
    accent: 'rose',
    nameKey: 'tool.db-diagram.name',
    descriptionKey: 'tool.db-diagram.desc',
    keywords: ['diagram', 'schema', 'erd', 'relation', 'diyagram']
  },
  {
    id: 'sql-query-builder',
    path: '/tools/sql-query-builder',
    category: 'database',
    icon: Wrench,
    accent: 'violet',
    nameKey: 'tool.sql-query-builder.name',
    descriptionKey: 'tool.sql-query-builder.desc',
    keywords: ['sql', 'query', 'select', 'builder', 'sorgu']
  },
  {
    id: 'sql-validator',
    path: '/tools/sql-validator',
    category: 'database',
    icon: ShieldCheck,
    accent: 'teal',
    nameKey: 'tool.sql-validator.name',
    descriptionKey: 'tool.sql-validator.desc',
    keywords: ['sql', 'validate', 'lint', 'syntax', 'doğrula']
  },
  {
    id: 'sample-data',
    path: '/tools/sample-data',
    category: 'database',
    icon: Boxes,
    accent: 'blue',
    nameKey: 'tool.sample-data.name',
    descriptionKey: 'tool.sample-data.desc',
    keywords: ['sample', 'data', 'fake', 'test', 'seed', 'örnek']
  },
  {
    id: 'db-type-converter',
    path: '/tools/db-type-converter',
    category: 'database',
    icon: GitCompareArrows,
    accent: 'cyan',
    nameKey: 'tool.db-type-converter.name',
    descriptionKey: 'tool.db-type-converter.desc',
    keywords: ['type', 'convert', 'mysql', 'postgres', 'sqlite', 'tür']
  },
  {
    id: 'image-resizer',
    path: '/tools/image-resizer',
    category: 'files',
    icon: Crop,
    accent: 'violet',
    nameKey: 'tool.image-resizer.name',
    descriptionKey: 'tool.image-resizer.desc',
    keywords: ['image', 'resize', 'width', 'height', 'boyut']
  },
  {
    id: 'image-format-converter',
    path: '/tools/image-format-converter',
    category: 'files',
    icon: Image,
    accent: 'teal',
    nameKey: 'tool.image-format-converter.name',
    descriptionKey: 'tool.image-format-converter.desc',
    keywords: ['image', 'convert', 'png', 'jpeg', 'webp', 'format']
  },
  {
    id: 'image-color-picker',
    path: '/tools/image-color-picker',
    category: 'files',
    icon: Pipette,
    accent: 'blue',
    nameKey: 'tool.image-color-picker.name',
    descriptionKey: 'tool.image-color-picker.desc',
    keywords: ['image', 'color', 'picker', 'pixel', 'eyedropper', 'renk']
  },
  {
    id: 'file-metadata',
    path: '/tools/file-metadata',
    category: 'files',
    icon: FileText,
    accent: 'cyan',
    nameKey: 'tool.file-metadata.name',
    descriptionKey: 'tool.file-metadata.desc',
    keywords: ['file', 'metadata', 'size', 'type', 'dosya']
  },
  {
    id: 'file-hash-checker',
    path: '/tools/file-hash-checker',
    category: 'files',
    icon: FingerprintPattern,
    accent: 'amber',
    nameKey: 'tool.file-hash-checker.name',
    descriptionKey: 'tool.file-hash-checker.desc',
    keywords: ['file', 'hash', 'sha256', 'checksum', 'verify', 'doğrula']
  },
  {
    id: 'data-uri-generator',
    path: '/tools/data-uri-generator',
    category: 'files',
    icon: Binary,
    accent: 'rose',
    nameKey: 'tool.data-uri-generator.name',
    descriptionKey: 'tool.data-uri-generator.desc',
    keywords: ['data uri', 'base64', 'css', 'html', 'embed']
  },
  {
    id: 'pdf-metadata',
    path: '/tools/pdf-metadata',
    category: 'files',
    icon: FileText,
    accent: 'violet',
    nameKey: 'tool.pdf-metadata.name',
    descriptionKey: 'tool.pdf-metadata.desc',
    keywords: ['pdf', 'metadata', 'pages', 'author', 'üst veri']
  },
  {
    id: 'pdf-merger',
    path: '/tools/pdf-merger',
    category: 'files',
    icon: FileArchive,
    accent: 'teal',
    nameKey: 'tool.pdf-merger.name',
    descriptionKey: 'tool.pdf-merger.desc',
    keywords: ['pdf', 'merge', 'combine', 'birleştir']
  },
  {
    id: 'pdf-splitter',
    path: '/tools/pdf-splitter',
    category: 'files',
    icon: FileArchive,
    accent: 'blue',
    nameKey: 'tool.pdf-splitter.name',
    descriptionKey: 'tool.pdf-splitter.desc',
    keywords: ['pdf', 'split', 'pages', 'range', 'ayır']
  },
  {
    id: 'zip-inspector',
    path: '/tools/zip-inspector',
    category: 'files',
    icon: FileArchive,
    accent: 'cyan',
    nameKey: 'tool.zip-inspector.name',
    descriptionKey: 'tool.zip-inspector.desc',
    keywords: ['zip', 'archive', 'inspect', 'entries', 'arşiv']
  },
  {
    id: 'folder-zip',
    path: '/tools/folder-zip',
    category: 'files',
    icon: FileArchive,
    accent: 'teal',
    nameKey: 'tool.folder-zip.name',
    descriptionKey: 'tool.folder-zip.desc',
    keywords: ['zip', 'folder', 'archive', 'compress', 'klasör', 'arşiv']
  },
  {
    id: 'file-cipher',
    path: '/tools/file-cipher',
    category: 'security',
    icon: LockKeyhole,
    accent: 'amber',
    nameKey: 'tool.file-cipher.name',
    descriptionKey: 'tool.file-cipher.desc',
    keywords: ['encrypt', 'decrypt', 'cipher', 'aes', 'password', 'şifre', 'şifrele']
  },
  {
    id: 'keyboard-shortcuts',
    path: '/tools/keyboard-shortcuts',
    category: 'productivity',
    icon: Keyboard,
    accent: 'violet',
    nameKey: 'tool.keyboard-shortcuts.name',
    descriptionKey: 'tool.keyboard-shortcuts.desc',
    keywords: ['keyboard', 'shortcut', 'hotkey', 'vscode', 'chrome', 'kısayol']
  },
  {
    id: 'markdown-editor',
    path: '/tools/markdown-editor',
    category: 'productivity',
    icon: NotebookPen,
    accent: 'teal',
    nameKey: 'tool.markdown-editor.name',
    descriptionKey: 'tool.markdown-editor.desc',
    keywords: ['markdown', 'editor', 'preview', 'md', 'yaz']
  },
  {
    id: 'json-schema-generator',
    path: '/tools/json-schema-generator',
    category: 'productivity',
    icon: Braces,
    accent: 'blue',
    nameKey: 'tool.json-schema-generator.name',
    descriptionKey: 'tool.json-schema-generator.desc',
    keywords: ['json', 'schema', 'infer', 'draft', 'şema']
  },
  {
    id: 'developer-notes',
    path: '/tools/developer-notes',
    category: 'productivity',
    icon: NotebookPen,
    accent: 'amber',
    nameKey: 'tool.developer-notes.name',
    descriptionKey: 'tool.developer-notes.desc',
    keywords: ['notes', 'markdown', 'notes app', 'not', 'notlar']
  },
  {
    id: 'project-structure',
    path: '/tools/project-structure',
    category: 'productivity',
    icon: FolderTree,
    accent: 'rose',
    nameKey: 'tool.project-structure.name',
    descriptionKey: 'tool.project-structure.desc',
    keywords: ['structure', 'tree', 'folder', 'mkdir', 'yapı', 'klasör']
  }
]

export const categories: ToolCategoryDefinition[] = [
  { id: 'data', icon: Database, nameKey: 'category.data', descriptionKey: 'category.data.desc' },
  { id: 'text', icon: Type, nameKey: 'category.text', descriptionKey: 'category.text.desc' },
  { id: 'generators', icon: Sparkles, nameKey: 'category.generators', descriptionKey: 'category.generators.desc' },
  { id: 'security', icon: ShieldCheck, nameKey: 'category.security', descriptionKey: 'category.security.desc' },
  { id: 'design', icon: Palette, nameKey: 'category.design', descriptionKey: 'category.design.desc' },
  { id: 'time', icon: Clock3, nameKey: 'category.time', descriptionKey: 'category.time.desc' },
  { id: 'api', icon: Globe, nameKey: 'category.api', descriptionKey: 'category.api.desc' },
  { id: 'dev', icon: Code2, nameKey: 'category.dev', descriptionKey: 'category.dev.desc' },
  { id: 'database', icon: Database, nameKey: 'category.database', descriptionKey: 'category.database.desc' },
  { id: 'files', icon: FileArchive, nameKey: 'category.files', descriptionKey: 'category.files.desc' },
  { id: 'productivity', icon: Keyboard, nameKey: 'category.productivity', descriptionKey: 'category.productivity.desc' }
]

export function getToolById(id: string | undefined): ToolDefinition | undefined {
  return tools.find((tool) => tool.id === id)
}

export function getToolsByCategory(category: ToolCategory): ToolDefinition[] {
  return tools.filter((tool) => tool.category === category)
}

export function getToolSearchFields(tool: ToolDefinition, t: Translate): string[] {
  const category = categories.find((item) => item.id === tool.category)
  return [
    t(tool.nameKey),
    t(tool.descriptionKey),
    category ? t(category.nameKey) : '',
    category ? t(category.descriptionKey) : '',
    ...tool.keywords
  ]
}
