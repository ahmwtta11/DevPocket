export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false
  try {
    if (window.devpocket?.writeClipboard) {
      await window.devpocket.writeClipboard(text)
      return true
    }
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export async function copyImageToClipboard(dataUrl: string): Promise<boolean> {
  try {
    if (window.devpocket?.writeClipboardImage) {
      await window.devpocket.writeClipboardImage(dataUrl)
      return true
    }
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false
    const response = await fetch(dataUrl)
    const blob = await response.blob()
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}
