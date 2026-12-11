import type { SaveFileRequest, SaveFileResult } from '@shared/ipc'

export async function saveFile(request: SaveFileRequest): Promise<SaveFileResult> {
  if (window.devpocket?.saveFile) {
    return window.devpocket.saveFile(request)
  }

  let blob: Blob
  if (request.encoding === 'base64') {
    const binary = atob(request.content)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    blob = new Blob([bytes])
  } else {
    blob = new Blob([request.content], { type: 'text/plain;charset=utf-8' })
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = request.defaultName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { canceled: false, fileName: request.defaultName }
}
