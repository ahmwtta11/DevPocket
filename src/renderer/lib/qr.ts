import QRCode from 'qrcode'
import type { QRCodeErrorCorrectionLevel } from 'qrcode'

export const QR_SIZE_MIN = 128
export const QR_SIZE_MAX = 1024
export const QR_ERROR_LEVELS: QRCodeErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H']

export async function generateQrDataUrl(
  text: string,
  size: number,
  errorCorrectionLevel: QRCodeErrorCorrectionLevel
): Promise<string> {
  if (!text.trim()) throw new Error('QR content is empty.')
  const safeSize = Math.min(QR_SIZE_MAX, Math.max(QR_SIZE_MIN, Math.round(size)))

  return QRCode.toDataURL(text, {
    width: safeSize,
    margin: 2,
    errorCorrectionLevel,
    color: {
      dark: '#0B0D12',
      light: '#FFFFFF'
    }
  })
}
