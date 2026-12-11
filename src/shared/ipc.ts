export type HashAlgorithm = 'sha256' | 'sha384' | 'sha512'

export interface AppInfo {
  version: string
  electronVersion: string
  platform: string
  arch: string
  isPackaged: boolean
  appLocale: string
}

export interface PickedFile {
  token: string
  name: string
  size: number
}

export interface FileFilter {
  name: string
  extensions: string[]
}

export interface SaveFileRequest {
  defaultName: string
  content: string
  encoding: 'utf8' | 'base64'
  filters?: FileFilter[]
}

export interface SaveFileResult {
  canceled: boolean
  fileName?: string
}

export type TitleBarTheme = 'dark' | 'light'

export interface HttpRequestPayload {
  method: string
  url: string
  headers: { name: string; value: string }[]
  body?: string
}

export interface HttpResponseData {
  status: number
  statusText: string
  headers: { name: string; value: string }[]
  body: string
  timeMs: number
  size: number
  contentType: string
}

export interface DevPocketApi {
  getAppInfo: () => Promise<AppInfo>
  pickFile: () => Promise<PickedFile | null>
  hashFile: (token: string, algorithm: HashAlgorithm) => Promise<string>
  saveFile: (request: SaveFileRequest) => Promise<SaveFileResult>
  writeClipboard: (text: string) => Promise<boolean>
  writeClipboardImage: (dataUrl: string) => Promise<boolean>
  setTitleBarTheme: (theme: TitleBarTheme) => Promise<boolean>
  httpRequest: (payload: HttpRequestPayload) => Promise<HttpResponseData>
  checkForUpdates: () => Promise<boolean>
  downloadUpdate: () => Promise<boolean>
  quitAndInstall: () => Promise<boolean>
  onUpdateStatus: (callback: (payload: Record<string, unknown>) => void) => () => void
}
