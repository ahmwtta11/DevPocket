export interface UnixPermissions {
  octal: string
  special: number
  owner: number
  group: number
  other: number
  symbolic: string
  type: 'file' | 'directory' | 'symlink'
  chmod: string
}

const TYPE_CHARACTERS: Record<string, 'file' | 'directory' | 'symlink'> = {
  '-': 'file',
  d: 'directory',
  l: 'symlink'
}

function digitToRwx(digit: number): string {
  return `${digit & 4 ? 'r' : '-'}${digit & 2 ? 'w' : '-'}${digit & 1 ? 'x' : '-'}`
}

function rwxToDigit(rwx: string): number {
  const read = rwx[0] === 'r'
  const write = rwx[1] === 'w'
  const execute = rwx[2] === 'x' || rwx[2] === 's' || rwx[2] === 't'
  return (read ? 4 : 0) | (write ? 2 : 0) | (execute ? 1 : 0)
}

function octalToSymbolic(special: number, owner: number, group: number, other: number, type = 'file'): string {
  const ownerRwx = digitToRwx(owner)
  const groupRwx = digitToRwx(group)
  const otherRwx = digitToRwx(other)
  const ownerSpecial = special & 4
  const groupSpecial = special & 2
  const otherSpecial = special & 1

  const ownerSymbol = ownerSpecial ? (ownerRwx[2] === 'x' ? 's' : 'S') : ownerRwx[2]
  const groupSymbol = groupSpecial ? (groupRwx[2] === 'x' ? 's' : 'S') : groupRwx[2]
  const otherSymbol = otherSpecial ? (otherRwx[2] === 'x' ? 't' : 'T') : otherRwx[2]

  const prefix = type === 'directory' ? 'd' : type === 'symlink' ? 'l' : '-'
  return `${prefix}${ownerRwx.slice(0, 2)}${ownerSymbol}${groupRwx.slice(0, 2)}${groupSymbol}${otherRwx.slice(0, 2)}${otherSymbol}`
}

export function buildPermissions(
  special: number,
  owner: number,
  group: number,
  other: number,
  type: 'file' | 'directory' | 'symlink' = 'file'
): UnixPermissions {
  const s = Math.max(0, Math.min(7, Math.round(special)))
  const o = Math.max(0, Math.min(7, Math.round(owner)))
  const g = Math.max(0, Math.min(7, Math.round(group)))
  const r = Math.max(0, Math.min(7, Math.round(other)))
  const octal = `${s > 0 ? s : ''}${o}${g}${r}`
  return {
    octal,
    special: s,
    owner: o,
    group: g,
    other: r,
    symbolic: octalToSymbolic(s, o, g, r, type),
    type,
    chmod: `chmod ${s > 0 ? s : ''}${o}${g}${r} file`
  }
}

export function parseUnixPermissions(input: string): UnixPermissions {
  const value = input.trim()
  if (!value) throw new Error('Enter an octal mode such as 755 or a symbolic mode such as rwxr-xr-x.')

  if (/^[0-7]{3,4}$/.test(value)) {
    const padded = value.padStart(4, '0')
    const special = Number.parseInt(padded[0]!, 8)
    const owner = Number.parseInt(padded[1]!, 8)
    const group = Number.parseInt(padded[2]!, 8)
    const other = Number.parseInt(padded[3]!, 8)
    return buildPermissions(special, owner, group, other)
  }

  const match = value.match(/^([-dl])?([rwxStTs-]{9})$/)
  if (!match) {
    throw new Error('Use three or four octal digits (755, 0755) or a symbolic mode (rwxr-xr-x).')
  }
  const type = TYPE_CHARACTERS[match[1] ?? '-'] ?? 'file'
  const symbolic = match[2]!
  const ownerPart = symbolic.slice(0, 3)
  const groupPart = symbolic.slice(3, 6)
  const otherPart = symbolic.slice(6, 9)
  const special =
    (ownerPart[2] === 's' || ownerPart[2] === 'S' ? 4 : 0) |
    (groupPart[2] === 's' || groupPart[2] === 'S' ? 2 : 0) |
    (otherPart[2] === 't' || otherPart[2] === 'T' ? 1 : 0)
  const owner = rwxToDigit(ownerPart)
  const group = rwxToDigit(groupPart)
  const other = rwxToDigit(otherPart)
  return buildPermissions(special, owner, group, other, type)
}

export function permissionTypeLabel(type: 'file' | 'directory' | 'symlink'): string {
  if (type === 'directory') return 'Directory'
  if (type === 'symlink') return 'Symlink'
  return 'File'
}
