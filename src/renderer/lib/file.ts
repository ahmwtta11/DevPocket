import type { SaveFileRequest, SaveFileResult } from '@shared/ipc'

export async function saveFile(request: SaveFileRequest): Promise<SaveFileResult> {
  if (!window.devpocket?.saveFile) {
    throw new Error('Local file saving requires the DevPocket desktop app.')
  }
  return window.devpocket.saveFile(request)
}
