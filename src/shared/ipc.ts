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

export interface StudioEntry {
  name: string
  path: string
  isDir: boolean
}

export interface StudioFileContent {
  text?: string
  binary?: boolean
  size: number
}

export interface StudioTerminalStart {
  cwd?: string
  shell?: 'powershell' | 'cmd' | 'bash'
}

export interface StudioTerminalInfo {
  id: number
  cwd: string
  shell: string
}

export interface StudioRunRequest {
  filePath: string
  cwd?: string
  pythonPath?: string
}

export interface StudioRunResult {
  id?: number
  command?: string
  error?: string
}

export interface StudioGitChange {
  code: string
  path: string
  staged: boolean
}

export interface StudioGitCommit {
  hash: string
  subject: string
}

export interface StudioGitStatus {
  repo: boolean
  branch: string
  changes: StudioGitChange[]
  commits: StudioGitCommit[]
  error?: string
}

export interface StudioAiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface StudioAiRequest {
  messages: StudioAiMessage[]
  apiKey: string
  baseUrl: string
  model: string
  provider?: 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom'
}

export interface StudioAiReply {
  text?: string
  error?: string
  message?: string
}

export interface StudioStreamPayload {
  id: number
  data?: string
  code?: number
}

export interface DevPocketApi {
  getAppInfo: () => Promise<AppInfo>
  pickFile: () => Promise<PickedFile | null>
  hashFile: (token: string, algorithm: HashAlgorithm) => Promise<string>
  saveFile: (request: SaveFileRequest) => Promise<SaveFileResult>
  writeClipboard: (text: string) => Promise<boolean>
  writeClipboardImage: (dataUrl: string) => Promise<boolean>
  setTitleBarTheme: (theme: TitleBarTheme) => Promise<boolean>
  window: {
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<void>
    close: () => Promise<void>
    isMaximized: () => Promise<boolean>
    onMaximizedChange: (callback: (value: boolean) => void) => () => void
  }
  httpRequest: (payload: HttpRequestPayload) => Promise<HttpResponseData>
  checkForUpdates: () => Promise<boolean>
  downloadUpdate: () => Promise<boolean>
  quitAndInstall: () => Promise<boolean>
  onUpdateStatus: (callback: (payload: Record<string, unknown>) => void) => () => void

  studio: {
    openFolder: () => Promise<string | null>
    readDir: (path: string) => Promise<StudioEntry[]>
    readFile: (path: string) => Promise<StudioFileContent>
    writeFile: (path: string, content: string) => Promise<boolean>
    createEntry: (path: string, isDir: boolean) => Promise<boolean>
    renameEntry: (from: string, to: string) => Promise<boolean>
    removeEntry: (path: string) => Promise<boolean>
    openPreview: (path: string) => Promise<boolean>
    terminalStart: (options: StudioTerminalStart) => Promise<StudioTerminalInfo>
    terminalInput: (id: number, data: string) => Promise<boolean>
    terminalCwd: (id: number) => Promise<string | null>
    terminalKill: (id: number) => Promise<boolean>
    onTerminalData: (callback: (payload: StudioStreamPayload) => void) => () => void
    onTerminalExit: (callback: (payload: StudioStreamPayload) => void) => () => void
    runFile: (request: StudioRunRequest) => Promise<StudioRunResult>
    runStop: (id: number) => Promise<boolean>
    onRunData: (callback: (payload: StudioStreamPayload) => void) => () => void
    onRunDone: (callback: (payload: StudioStreamPayload) => void) => () => void
    gitStatus: (cwd: string) => Promise<StudioGitStatus>
    gitInit: (cwd: string) => Promise<boolean>
    gitStage: (cwd: string, files: string[]) => Promise<boolean>
    gitUnstage: (cwd: string, files: string[]) => Promise<boolean>
    gitCommit: (cwd: string, message: string) => Promise<{ ok: boolean; message: string }>
    aiChat: (request: StudioAiRequest) => Promise<StudioAiReply>
  }
}
