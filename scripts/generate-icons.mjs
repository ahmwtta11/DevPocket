import { mkdir, copyFile, writeFile, access } from 'node:fs/promises'
import { constants } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '..')
const source = resolve(root, 'brand/app-icon-source.png')
const sizes = [16, 24, 32, 48, 64, 128, 256, 512, 1024]

function logoSvg(iconBase64, { textColor, accentColor }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="324" height="80" viewBox="0 0 324 80" fill="none">
  <defs>
    <clipPath id="mark-clip">
      <rect x="8" y="8" width="64" height="64" rx="15"/>
    </clipPath>
  </defs>
  <image x="8" y="8" width="64" height="64" href="data:image/png;base64,${iconBase64}" clip-path="url(#mark-clip)" preserveAspectRatio="xMidYMid slice"/>
  <rect x="8.75" y="8.75" width="62.5" height="62.5" rx="14.25" stroke="#FFFFFF" stroke-opacity=".08" stroke-width="1.5"/>
  <text x="88" y="50" fill="${textColor}" font-family="Inter, 'Segoe UI', Arial, sans-serif" font-size="29" font-weight="650" letter-spacing="-1.1">Dev<tspan fill="${accentColor}">Pocket</tspan></text>
</svg>
`
}

function iconSvg(iconBase64) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" fill="none">
  <image width="512" height="512" href="data:image/png;base64,${iconBase64}" preserveAspectRatio="xMidYMid slice"/>
</svg>
`
}

function faviconSvg(iconBase64) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" fill="none">
  <defs>
    <clipPath id="favicon-clip">
      <rect width="64" height="64" rx="15"/>
    </clipPath>
  </defs>
  <image width="64" height="64" href="data:image/png;base64,${iconBase64}" clip-path="url(#favicon-clip)" preserveAspectRatio="xMidYMid slice"/>
</svg>
`
}

async function main() {
  await access(source, constants.R_OK)
  await mkdir(resolve(root, 'build'), { recursive: true })
  await mkdir(resolve(root, 'public'), { recursive: true })
  await mkdir(resolve(root, 'src/renderer/assets'), { recursive: true })

  const pngBuffers = new Map()
  for (const size of sizes) {
    const png = await sharp(source)
      .resize(size, size, { fit: 'cover' })
      .png({ compressionLevel: 9 })
      .toBuffer()
    pngBuffers.set(size, png)
  }

  await writeFile(resolve(root, 'brand/app-icon.png'), pngBuffers.get(1024))
  await writeFile(resolve(root, 'build/icon.png'), pngBuffers.get(512))
  await writeFile(resolve(root, 'src/renderer/assets/brand-mark.png'), pngBuffers.get(256))
  await writeFile(resolve(root, 'public/brand-mark.png'), pngBuffers.get(256))

  const icoSizes = [16, 24, 32, 48, 64, 128, 256]
  const images = icoSizes.map((size) => ({ size, data: pngBuffers.get(size) }))
  const headerSize = 6
  const directorySize = 16 * images.length
  let offset = headerSize + directorySize
  const header = Buffer.alloc(headerSize)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  const directoryEntries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt8(0, 2)
    entry.writeUInt8(0, 3)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(data.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += data.length
    return entry
  })

  const ico = Buffer.concat([header, ...directoryEntries, ...images.map((image) => image.data)])
  await writeFile(resolve(root, 'brand/app-icon.ico'), ico)
  await writeFile(resolve(root, 'build/icon.ico'), ico)

  const logoIcon = pngBuffers.get(128).toString('base64')
  await writeFile(
    resolve(root, 'brand/logo.svg'),
    logoSvg(logoIcon, { textColor: '#FFFFFF', accentColor: '#A3A3A3' })
  )
  await writeFile(
    resolve(root, 'brand/logo-dark.svg'),
    logoSvg(logoIcon, { textColor: '#FFFFFF', accentColor: '#A3A3A3' })
  )
  await writeFile(
    resolve(root, 'brand/logo-light.svg'),
    logoSvg(logoIcon, { textColor: '#0A0A0A', accentColor: '#525252' })
  )
  await writeFile(resolve(root, 'brand/favicon.svg'), faviconSvg(pngBuffers.get(64).toString('base64')))
  await writeFile(resolve(root, 'brand/app-icon.svg'), iconSvg(pngBuffers.get(512).toString('base64')))

  await copyFile(resolve(root, 'brand/favicon.svg'), resolve(root, 'public/favicon.svg'))
  await copyFile(resolve(root, 'brand/app-icon.svg'), resolve(root, 'public/app-icon.svg'))

  console.log(
    `Generated monochrome chrome icon PNG (${sizes.join(', ')}), ICO (${icoSizes.join(', ')}), logos, favicon and brand mark.`
  )
}

main().catch((error) => {
  console.error('Icon generation failed:', error)
  process.exitCode = 1
})
