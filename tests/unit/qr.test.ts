import { describe, expect, it, vi } from 'vitest'

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn(async () => 'data:image/png;base64,qr')
  }
}))

import QRCode from 'qrcode'
import {
  QR_SIZE_MAX,
  QR_SIZE_MIN,
  generateQrDataUrl
} from '@/lib/qr'

describe('qr wrapper', () => {
  it('rejects empty content', async () => {
    await expect(generateQrDataUrl('   ', 320, 'M')).rejects.toThrow('empty')
    expect(QRCode.toDataURL).not.toHaveBeenCalled()
  })

  it('generates data URLs with supported options', async () => {
    const result = await generateQrDataUrl('https://devpocket.app', 320, 'H')
    expect(result).toBe('data:image/png;base64,qr')
    expect(QRCode.toDataURL).toHaveBeenCalledWith(
      'https://devpocket.app',
      expect.objectContaining({
        width: 320,
        errorCorrectionLevel: 'H',
        margin: 2
      })
    )
  })

  it('clamps sizes to the supported range', async () => {
    await generateQrDataUrl('test', 32, 'L')
    expect(QRCode.toDataURL).toHaveBeenLastCalledWith(
      'test',
      expect.objectContaining({ width: QR_SIZE_MIN })
    )
    await generateQrDataUrl('test', 5000, 'L')
    expect(QRCode.toDataURL).toHaveBeenLastCalledWith(
      'test',
      expect.objectContaining({ width: QR_SIZE_MAX })
    )
  })
})
