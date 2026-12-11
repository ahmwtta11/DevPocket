import { UAParser } from 'ua-parser-js'
import type { Language } from '@/i18n/translations'

export interface LocalizedText {
  en: string
  tr: string
}

export function localized(text: LocalizedText, language: Language): string {
  return text[language]
}

export type RegexCategory = 'validation' | 'web' | 'data' | 'code'

export interface RegexEntry {
  id: string
  category: RegexCategory
  name: LocalizedText
  description: LocalizedText
  pattern: string
  flags: string
  example: string
}

export const REGEX_CATEGORIES: Array<{ id: RegexCategory; label: LocalizedText }> = [
  { id: 'validation', label: { en: 'Validation', tr: 'Doğrulama' } },
  { id: 'web', label: { en: 'Web', tr: 'Web' } },
  { id: 'data', label: { en: 'Data', tr: 'Veri' } },
  { id: 'code', label: { en: 'Code', tr: 'Kod' } }
]

export const REGEX_LIBRARY: RegexEntry[] = [
  {
    id: 'email',
    category: 'validation',
    name: { en: 'Email address', tr: 'E-posta adresi' },
    description: {
      en: 'Matches a common email address. It does not prove the address exists.',
      tr: 'Yaygın bir e-posta adresiyle eşleşir. Adresin var olduğunu kanıtlamaz.'
    },
    pattern: '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$',
    flags: '',
    example: 'hello@devpocket.app'
  },
  {
    id: 'url',
    category: 'web',
    name: { en: 'HTTP(S) URL', tr: 'HTTP(S) URL' },
    description: {
      en: 'Matches an http or https URL with an optional path, query and fragment.',
      tr: 'İsteğe bağlı yol, sorgu ve parça içeren http veya https URL ile eşleşir.'
    },
    pattern: '^https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\\.[a-zA-Z0-9()]{1,24}\\b(?:[-a-zA-Z0-9()@:%_+.~#?&\\/=]*)$',
    flags: 'i',
    example: 'https://devpocket.app/tools?q=regex'
  },
  {
    id: 'ipv4',
    category: 'data',
    name: { en: 'IPv4 address', tr: 'IPv4 adresi' },
    description: {
      en: 'Validates four decimal octets from 0 to 255.',
      tr: '0 ile 255 arasındaki dört ondalık okteti doğrular.'
    },
    pattern: '^(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)$',
    flags: '',
    example: '192.168.1.10'
  },
  {
    id: 'ipv6',
    category: 'data',
    name: { en: 'IPv6 address', tr: 'IPv6 adresi' },
    description: {
      en: 'Matches common full and compressed IPv6 forms.',
      tr: 'Yaygın tam ve kısaltılmış IPv6 biçimleriyle eşleşir.'
    },
    pattern: '^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\\.){3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\\.){3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$',
    flags: '',
    example: '2001:db8::1'
  },
  {
    id: 'uuid',
    category: 'data',
    name: { en: 'UUID v1–v8', tr: 'UUID v1–v8' },
    description: {
      en: 'Matches a canonical UUID with a version and variant nibble.',
      tr: 'Sürüm ve varyant niblesi içeren standart bir UUID ile eşleşir.'
    },
    pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
    flags: 'i',
    example: '550e8400-e29b-41d4-a716-446655440000'
  },
  {
    id: 'iso-date',
    category: 'validation',
    name: { en: 'ISO date', tr: 'ISO tarihi' },
    description: {
      en: 'Matches YYYY-MM-DD with basic month and day ranges.',
      tr: 'Temel ay ve gün aralıklarıyla YYYY-MM-DD ile eşleşir.'
    },
    pattern: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$',
    flags: '',
    example: '2026-12-11'
  },
  {
    id: 'time-24',
    category: 'validation',
    name: { en: '24-hour time', tr: '24 saat biçimi' },
    description: {
      en: 'Matches HH:MM with optional seconds from 00:00 to 23:59.',
      tr: '00:00 ile 23:59 arasında isteğe bağlı saniyeli SS:DD ile eşleşir.'
    },
    pattern: '^(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?$',
    flags: '',
    example: '23:45:10'
  },
  {
    id: 'hex-color',
    category: 'web',
    name: { en: 'Hex color', tr: 'Hex renk' },
    description: {
      en: 'Matches 3, 4, 6 or 8 digit hexadecimal colors.',
      tr: '3, 4, 6 veya 8 haneli onaltılık renklerle eşleşir.'
    },
    pattern: '^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$',
    flags: 'i',
    example: '#8B7CFF'
  },
  {
    id: 'semver',
    category: 'code',
    name: { en: 'Semantic version', tr: 'Anlamsal sürüm' },
    description: {
      en: 'Matches SemVer 2.0.0 including prerelease and build metadata.',
      tr: 'Ön sürüm ve derleme bilgisi dahil SemVer 2.0.0 ile eşleşir.'
    },
    pattern: '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[\\da-z-]+(?:\\.[\\da-z-]+)*)?(?:\\+[\\da-z-]+(?:\\.[\\da-z-]+)*)?$',
    flags: 'i',
    example: '2.4.1-beta.1+win64'
  },
  {
    id: 'integer',
    category: 'validation',
    name: { en: 'Integer', tr: 'Tam sayı' },
    description: {
      en: 'Matches an optional sign followed by digits without leading zeros.',
      tr: 'İsteğe bağlı işaret ve başında sıfır olmayan rakamlarla eşleşir.'
    },
    pattern: '^-?(?:0|[1-9]\\d*)$',
    flags: '',
    example: '-42'
  },
  {
    id: 'decimal',
    category: 'validation',
    name: { en: 'Decimal number', tr: 'Ondalık sayı' },
    description: {
      en: 'Matches signed integers and decimal fractions such as 3.14 or .5.',
      tr: '3,14 veya ,5 gibi işaretli tam sayı ve ondalık kesirlerle eşleşir.'
    },
    pattern: '^-?(?:\\d+\\.?\\d*|\\.\\d+)$',
    flags: '',
    example: '-3.14'
  },
  {
    id: 'username',
    category: 'validation',
    name: { en: 'Username', tr: 'Kullanıcı adı' },
    description: {
      en: 'Allows letters, numbers and underscores, 3 to 32 characters.',
      tr: 'Harf, rakam ve alt çizgiye izin verir; 3 ile 32 karakter.'
    },
    pattern: '^[a-zA-Z0-9_]{3,32}$',
    flags: '',
    example: 'dev_pocket'
  },
  {
    id: 'strong-password',
    category: 'validation',
    name: { en: 'Strong password', tr: 'Güçlü parola' },
    description: {
      en: 'Requires upper, lower, number and symbol with at least 12 characters.',
      tr: 'En az 12 karakterle büyük, küçük harf, rakam ve sembol ister.'
    },
    pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s]).{12,}$',
    flags: '',
    example: 'DevPocket!2026'
  },
  {
    id: 'slug',
    category: 'web',
    name: { en: 'URL slug', tr: 'URL kısa adı' },
    description: {
      en: 'Matches lowercase words joined with single hyphens.',
      tr: 'Tek tire ile birleştirilmiş küçük harfli kelimelerle eşleşir.'
    },
    pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
    flags: '',
    example: 'devpocket-offline-tools'
  },
  {
    id: 'mac',
    category: 'data',
    name: { en: 'MAC address', tr: 'MAC adresi' },
    description: {
      en: 'Matches six hexadecimal octets separated by colons or hyphens.',
      tr: 'İki nokta veya tire ile ayrılmış altı onaltılık oktetle eşleşir.'
    },
    pattern: '^(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$',
    flags: '',
    example: '00:1A:2B:3C:4D:5E'
  },
  {
    id: 'phone',
    category: 'validation',
    name: { en: 'International phone', tr: 'Uluslararası telefon' },
    description: {
      en: 'Matches an optional plus sign and 8 to 15 digits.',
      tr: 'İsteğe bağlı artı işareti ve 8 ile 15 rakamla eşleşir.'
    },
    pattern: '^\\+?[1-9]\\d{7,14}$',
    flags: '',
    example: '+905551234567'
  },
  {
    id: 'iban',
    category: 'validation',
    name: { en: 'IBAN', tr: 'IBAN' },
    description: {
      en: 'Matches the basic IBAN shape. Country-specific checksums need validation.',
      tr: 'Temel IBAN biçimiyle eşleşir. Ülkeye özel sağlama toplamı ayrıca doğrulanmalıdır.'
    },
    pattern: '^[A-Z]{2}\\d{2}[A-Z0-9]{11,30}$',
    flags: 'i',
    example: 'TR330006100519786457841326'
  },
  {
    id: 'credit-card',
    category: 'validation',
    name: { en: 'Credit card', tr: 'Kredi kartı' },
    description: {
      en: 'Matches common Visa, Mastercard and American Express number lengths.',
      tr: 'Yaygın Visa, Mastercard ve American Express numara uzunluklarıyla eşleşir.'
    },
    pattern: '^(?:4\\d{12}(?:\\d{3})?|5[1-5]\\d{14}|6(?:011|5\\d{2})\\d{12}|3[47]\\d{13})$',
    flags: '',
    example: '4242424242424242'
  },
  {
    id: 'html-tag',
    category: 'code',
    name: { en: 'HTML element', tr: 'HTML öğesi' },
    description: {
      en: 'Captures an opening tag, its content and the matching closing tag.',
      tr: 'Bir açılış etiketini, içeriğini ve eşleşen kapanış etiketini yakalar.'
    },
    pattern: '<([a-z][\\w-]*)(\\s[^>]*)?>(.*?)<\\/\\1>',
    flags: 'gis',
    example: '<strong>Hello</strong>'
  },
  {
    id: 'whitespace',
    category: 'code',
    name: { en: 'Whitespace runs', tr: 'Boşluk dizileri' },
    description: {
      en: 'Finds one or more spaces, tabs or line breaks for collapsing.',
      tr: 'Daraltmak için bir veya daha fazla boşluk, sekme veya satır sonu bulur.'
    },
    pattern: '\\s+',
    flags: 'g',
    example: 'Hello   world'
  },
  {
    id: 'markdown-heading',
    category: 'code',
    name: { en: 'Markdown heading', tr: 'Markdown başlığı' },
    description: {
      en: 'Captures the level and text of an ATX Markdown heading.',
      tr: 'Bir ATX Markdown başlığının seviyesini ve metnini yakalar.'
    },
    pattern: '^(#{1,6})\\s+(.+)$',
    flags: 'gm',
    example: '## Installation'
  },
  {
    id: 'base64',
    category: 'data',
    name: { en: 'Base64 text', tr: 'Base64 metni' },
    description: {
      en: 'Matches well-formed Base64, including optional padding.',
      tr: 'İsteğe bağlı dolgu dahil düzgün biçimli Base64 ile eşleşir.'
    },
    pattern: '^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$',
    flags: '',
    example: 'RGV2UG9ja2V0'
  },
  {
    id: 'json-number',
    category: 'data',
    name: { en: 'JSON number', tr: 'JSON sayısı' },
    description: {
      en: 'Matches the JSON number grammar, including exponents.',
      tr: 'Üsleri dahil JSON sayı dilbilgisiyle eşleşir.'
    },
    pattern: '^-?(?:0|[1-9]\\d*)(?:\\.\\d+)?(?:[eE][+-]?\\d+)?$',
    flags: '',
    example: '-12.5e3'
  }
]

export interface HttpStatus {
  code: number
  name: string
  description: LocalizedText
}

const status = (code: number, name: string, en: string, tr: string): HttpStatus => ({
  code,
  name,
  description: { en, tr }
})

export const HTTP_STATUSES: HttpStatus[] = [
  status(100, 'Continue', 'The server received the request headers; send the body.', 'Sunucu istek başlıklarını aldı; gövdeyi gönderin.'),
  status(101, 'Switching Protocols', 'The server is switching protocols as requested.', 'Sunucu istendiği gibi protokol değiştiriyor.'),
  status(102, 'Processing', 'The server is processing the request (WebDAV).', 'Sunucu isteği işliyor (WebDAV).'),
  status(103, 'Early Hints', 'The server sends preliminary headers before the final response.', 'Sunucu son yanıttan önce ön başlıklar gönderir.'),
  status(200, 'OK', 'The request succeeded and the response contains the result.', 'İstek başarılı oldu ve yanıt sonucu içeriyor.'),
  status(201, 'Created', 'A resource was created successfully.', 'Bir kaynak başarıyla oluşturuldu.'),
  status(202, 'Accepted', 'The request was accepted but processing is not complete.', 'İstek kabul edildi ancak işleme tamamlanmadı.'),
  status(203, 'Non-Authoritative Information', 'The response was modified by a proxy or gateway.', 'Yanıt bir vekil sunucu veya geçit tarafından değiştirildi.'),
  status(204, 'No Content', 'The request succeeded and there is no response body.', 'İstek başarılı oldu ve yanıt gövdesi yok.'),
  status(205, 'Reset Content', 'The client should reset the document view.', 'İstemci belge görünümünü sıfırlamalıdır.'),
  status(206, 'Partial Content', 'The server returned part of the requested resource.', 'Sunucu istenen kaynağın bir bölümünü döndürdü.'),
  status(207, 'Multi-Status', 'The response contains multiple independent statuses (WebDAV).', 'Yanıt birden çok bağımsız durum içeriyor (WebDAV).'),
  status(208, 'Already Reported', 'The resource was already reported in this response (WebDAV).', 'Kaynak bu yanıtta zaten bildirildi (WebDAV).'),
  status(226, 'IM Used', 'The server applied instance manipulations to the resource.', 'Sunucu kaynağa örnek işlemleri uyguladı.'),
  status(300, 'Multiple Choices', 'Multiple representations are available for the resource.', 'Kaynak için birden çok gösterim mevcut.'),
  status(301, 'Moved Permanently', 'The resource has moved permanently to a new URL.', 'Kaynak kalıcı olarak yeni bir URL adresine taşındı.'),
  status(302, 'Found', 'The resource is temporarily at another URL.', 'Kaynak geçici olarak başka bir URL adresinde.'),
  status(303, 'See Other', 'The client should fetch another URL with GET.', 'İstemci başka bir URL adresini GET ile almalıdır.'),
  status(304, 'Not Modified', 'The cached copy is still fresh and can be reused.', 'Önbellekteki kopya hâlâ güncel ve yeniden kullanılabilir.'),
  status(307, 'Temporary Redirect', 'Repeat the request at another URL without changing the method.', 'İsteği yöntemi değiştirmeden başka bir URL adresinde yineleyin.'),
  status(308, 'Permanent Redirect', 'The resource permanently moved; repeat the request at the new URL.', 'Kaynak kalıcı olarak taşındı; isteği yeni URL adresinde yineleyin.'),
  status(400, 'Bad Request', 'The request is malformed or fails validation.', 'İstek hatalı biçimde veya doğrulamadan geçmiyor.'),
  status(401, 'Unauthorized', 'Authentication is required or the credentials are invalid.', 'Kimlik doğrulama gerekli veya kimlik bilgileri geçersiz.'),
  status(402, 'Payment Required', 'Payment is required to access the resource.', 'Kaynağa erişmek için ödeme gerekli.'),
  status(403, 'Forbidden', 'The server understood the request but refuses to authorize it.', 'Sunucu isteği anladı ancak yetkilendirmeyi reddediyor.'),
  status(404, 'Not Found', 'The requested resource does not exist.', 'İstenen kaynak mevcut değil.'),
  status(405, 'Method Not Allowed', 'The HTTP method is not supported for this resource.', 'HTTP yöntemi bu kaynak için desteklenmiyor.'),
  status(406, 'Not Acceptable', 'No representation matches the requested content negotiation.', 'İstenen içerik anlaşmasıyla eşleşen gösterim yok.'),
  status(407, 'Proxy Authentication Required', 'Authenticate with the proxy before accessing the resource.', 'Kaynağa erişmeden önce vekil sunucuda kimlik doğrulayın.'),
  status(408, 'Request Timeout', 'The server timed out waiting for the complete request.', 'Sunucu tam isteği beklerken zaman aşımına uğradı.'),
  status(409, 'Conflict', 'The request conflicts with the current state of the resource.', 'İstek kaynağın mevcut durumuyla çakışıyor.'),
  status(410, 'Gone', 'The resource is permanently gone and no forwarding address exists.', 'Kaynak kalıcı olarak kaldırıldı ve yönlendirme adresi yok.'),
  status(411, 'Length Required', 'The request must include a Content-Length header.', 'İstek bir Content-Length başlığı içermelidir.'),
  status(412, 'Precondition Failed', 'A conditional request header evaluated to false.', 'Koşullu istek başlığı yanlış sonuç verdi.'),
  status(413, 'Content Too Large', 'The request body exceeds the server limit.', 'İstek gövdesi sunucu sınırını aşıyor.'),
  status(414, 'URI Too Long', 'The request URI is longer than the server accepts.', 'İstek URI adresi sunucunun kabul ettiğinden uzun.'),
  status(415, 'Unsupported Media Type', 'The request body format is not supported.', 'İstek gövdesi biçimi desteklenmiyor.'),
  status(416, 'Range Not Satisfiable', 'The requested byte range cannot be satisfied.', 'İstenen bayt aralığı karşılanamıyor.'),
  status(417, 'Expectation Failed', 'The Expect request header cannot be met.', 'Expect istek başlığı karşılanamıyor.'),
  status(418, 'I’m a Teapot', 'An April Fools status defined in RFC 2324.', 'RFC 2324 ile tanımlanmış 1 Nisan şakası durumu.'),
  status(421, 'Misdirected Request', 'The request was sent to a server that cannot answer it.', 'İstek yanıtlayamayacak bir sunucuya gönderildi.'),
  status(422, 'Unprocessable Content', 'The request is well-formed but semantically invalid.', 'İstek düzgün biçimli ancak anlamsal olarak geçersiz.'),
  status(423, 'Locked', 'The target resource is locked (WebDAV).', 'Hedef kaynak kilitli (WebDAV).'),
  status(424, 'Failed Dependency', 'The request failed because a dependent request failed (WebDAV).', 'Bağımlı bir istek başarısız olduğu için istek başarısız (WebDAV).'),
  status(425, 'Too Early', 'The server refuses to process a replayable request too early.', 'Sunucu yeniden oynatılabilir isteği çok erken işlemeyi reddediyor.'),
  status(426, 'Upgrade Required', 'The client must switch to a different protocol.', 'İstemci farklı bir protokole geçmelidir.'),
  status(428, 'Precondition Required', 'The origin server requires a conditional request.', 'Kaynak sunucu koşullu bir istek gerektiriyor.'),
  status(429, 'Too Many Requests', 'The client exceeded a rate limit.', 'İstemci hız sınırını aştı.'),
  status(431, 'Request Header Fields Too Large', 'The request headers are too large for the server.', 'İstek başlıkları sunucu için çok büyük.'),
  status(451, 'Unavailable For Legal Reasons', 'The resource is unavailable due to legal requirements.', 'Kaynak yasal gereklilikler nedeniyle kullanılamıyor.'),
  status(500, 'Internal Server Error', 'The server hit an unexpected condition.', 'Sunucu beklenmeyen bir durumla karşılaştı.'),
  status(501, 'Not Implemented', 'The server does not support the requested functionality.', 'Sunucu istenen işlevi desteklemiyor.'),
  status(502, 'Bad Gateway', 'An upstream server returned an invalid response.', 'Üst akış sunucusu geçersiz bir yanıt döndürdü.'),
  status(503, 'Service Unavailable', 'The server is temporarily overloaded or under maintenance.', 'Sunucu geçici olarak aşırı yüklü veya bakımda.'),
  status(504, 'Gateway Timeout', 'An upstream server did not respond in time.', 'Üst akış sunucusu zamanında yanıt vermedi.'),
  status(505, 'HTTP Version Not Supported', 'The server does not support the request HTTP version.', 'Sunucu istek HTTP sürümünü desteklemiyor.'),
  status(506, 'Variant Also Negotiates', 'Content negotiation resulted in a circular reference.', 'İçerik anlaşması döngüsel bir başvuru oluşturdu.'),
  status(507, 'Insufficient Storage', 'The server cannot store the representation (WebDAV).', 'Sunucu gösterimi depolayamıyor (WebDAV).'),
  status(508, 'Loop Detected', 'The server detected an infinite loop (WebDAV).', 'Sunucu sonsuz bir döngü algıladı (WebDAV).'),
  status(510, 'Not Extended', 'Further extensions to the request are required.', 'İstek için daha fazla uzantı gerekli.'),
  status(511, 'Network Authentication Required', 'The client must authenticate to gain network access.', 'İstemci ağ erişimi için kimlik doğrulamalıdır.')
]

export type MimeKind = 'text' | 'image' | 'audio' | 'video' | 'application' | 'font' | 'archive'

export interface MimeEntry {
  mime: string
  extensions: string[]
  kind: MimeKind
}

export const MIME_TYPES: MimeEntry[] = [
  { mime: 'text/plain', extensions: ['txt', 'text', 'log'], kind: 'text' },
  { mime: 'text/html', extensions: ['html', 'htm'], kind: 'text' },
  { mime: 'text/css', extensions: ['css'], kind: 'text' },
  { mime: 'text/csv', extensions: ['csv'], kind: 'text' },
  { mime: 'text/markdown', extensions: ['md', 'markdown'], kind: 'text' },
  { mime: 'text/javascript', extensions: ['js', 'mjs', 'cjs'], kind: 'text' },
  { mime: 'text/xml', extensions: ['xml'], kind: 'text' },
  { mime: 'text/calendar', extensions: ['ics'], kind: 'text' },
  { mime: 'text/vcard', extensions: ['vcf'], kind: 'text' },
  { mime: 'application/json', extensions: ['json', 'map'], kind: 'application' },
  { mime: 'application/ld+json', extensions: ['jsonld'], kind: 'application' },
  { mime: 'application/xml', extensions: ['xml', 'xsl', 'xsd'], kind: 'application' },
  { mime: 'application/javascript', extensions: ['js'], kind: 'application' },
  { mime: 'application/typescript', extensions: ['ts', 'tsx'], kind: 'application' },
  { mime: 'application/pdf', extensions: ['pdf'], kind: 'application' },
  { mime: 'application/zip', extensions: ['zip'], kind: 'archive' },
  { mime: 'application/gzip', extensions: ['gz', 'tgz'], kind: 'archive' },
  { mime: 'application/x-tar', extensions: ['tar'], kind: 'archive' },
  { mime: 'application/x-7z-compressed', extensions: ['7z'], kind: 'archive' },
  { mime: 'application/x-rar-compressed', extensions: ['rar'], kind: 'archive' },
  { mime: 'application/vnd.rar', extensions: ['rar'], kind: 'archive' },
  { mime: 'application/msword', extensions: ['doc'], kind: 'application' },
  { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', extensions: ['docx'], kind: 'application' },
  { mime: 'application/vnd.ms-excel', extensions: ['xls'], kind: 'application' },
  { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', extensions: ['xlsx'], kind: 'application' },
  { mime: 'application/vnd.ms-powerpoint', extensions: ['ppt'], kind: 'application' },
  { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', extensions: ['pptx'], kind: 'application' },
  { mime: 'application/wasm', extensions: ['wasm'], kind: 'application' },
  { mime: 'application/octet-stream', extensions: ['bin', 'exe', 'dll', 'iso', 'dat'], kind: 'application' },
  { mime: 'application/x-httpd-php', extensions: ['php'], kind: 'application' },
  { mime: 'application/x-sh', extensions: ['sh'], kind: 'application' },
  { mime: 'application/x-msdownload', extensions: ['exe', 'dll'], kind: 'application' },
  { mime: 'application/epub+zip', extensions: ['epub'], kind: 'archive' },
  { mime: 'application/rtf', extensions: ['rtf'], kind: 'application' },
  { mime: 'application/sql', extensions: ['sql'], kind: 'application' },
  { mime: 'application/graphql', extensions: ['graphql', 'gql'], kind: 'application' },
  { mime: 'application/toml', extensions: ['toml'], kind: 'application' },
  { mime: 'application/yaml', extensions: ['yaml', 'yml'], kind: 'application' },
  { mime: 'image/png', extensions: ['png'], kind: 'image' },
  { mime: 'image/jpeg', extensions: ['jpg', 'jpeg', 'jpe'], kind: 'image' },
  { mime: 'image/gif', extensions: ['gif'], kind: 'image' },
  { mime: 'image/webp', extensions: ['webp'], kind: 'image' },
  { mime: 'image/avif', extensions: ['avif'], kind: 'image' },
  { mime: 'image/svg+xml', extensions: ['svg'], kind: 'image' },
  { mime: 'image/x-icon', extensions: ['ico'], kind: 'image' },
  { mime: 'image/bmp', extensions: ['bmp'], kind: 'image' },
  { mime: 'image/tiff', extensions: ['tif', 'tiff'], kind: 'image' },
  { mime: 'image/heic', extensions: ['heic'], kind: 'image' },
  { mime: 'audio/mpeg', extensions: ['mp3'], kind: 'audio' },
  { mime: 'audio/wav', extensions: ['wav'], kind: 'audio' },
  { mime: 'audio/ogg', extensions: ['ogg', 'oga'], kind: 'audio' },
  { mime: 'audio/flac', extensions: ['flac'], kind: 'audio' },
  { mime: 'audio/aac', extensions: ['aac'], kind: 'audio' },
  { mime: 'audio/webm', extensions: ['weba'], kind: 'audio' },
  { mime: 'video/mp4', extensions: ['mp4', 'm4v'], kind: 'video' },
  { mime: 'video/webm', extensions: ['webm'], kind: 'video' },
  { mime: 'video/ogg', extensions: ['ogv'], kind: 'video' },
  { mime: 'video/quicktime', extensions: ['mov'], kind: 'video' },
  { mime: 'video/x-msvideo', extensions: ['avi'], kind: 'video' },
  { mime: 'video/mpeg', extensions: ['mpeg', 'mpg'], kind: 'video' },
  { mime: 'font/woff', extensions: ['woff'], kind: 'font' },
  { mime: 'font/woff2', extensions: ['woff2'], kind: 'font' },
  { mime: 'font/ttf', extensions: ['ttf'], kind: 'font' },
  { mime: 'font/otf', extensions: ['otf'], kind: 'font' },
  { mime: 'application/vnd.ms-fontobject', extensions: ['eot'], kind: 'font' }
]

export function searchMime(entries: MimeEntry[], query: string): MimeEntry[] {
  const value = query.trim().toLowerCase().replace(/^\./, '')
  if (!value) return entries
  return entries.filter(
    (entry) =>
      entry.mime.toLowerCase().includes(value) ||
      entry.extensions.some((extension) => extension.includes(value))
  )
}

export interface ParsedUserAgent {
  browser: string
  browserVersion: string
  engine: string
  engineVersion: string
  os: string
  osVersion: string
  deviceType: string
  deviceVendor: string
  deviceModel: string
  cpu: string
  raw: unknown
}

function joinName(name?: string, version?: string): string {
  if (!name) return 'Unknown'
  return version ? `${name} ${version}` : name
}

export function parseUserAgent(input: string): ParsedUserAgent {
  if (!input.trim()) throw new Error('Paste a User-Agent string first.')
  const result = new UAParser(input).getResult()
  return {
    browser: joinName(result.browser.name, result.browser.version),
    browserVersion: result.browser.version ?? '',
    engine: joinName(result.engine.name, result.engine.version),
    engineVersion: result.engine.version ?? '',
    os: joinName(result.os.name, result.os.version),
    osVersion: result.os.version ?? '',
    deviceType: result.device.type ?? 'desktop',
    deviceVendor: result.device.vendor ?? 'Unknown',
    deviceModel: result.device.model ?? 'Unknown',
    cpu: result.cpu.architecture ?? 'Unknown',
    raw: result
  }
}
