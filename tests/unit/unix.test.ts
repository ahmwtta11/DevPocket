import { describe, expect, it } from 'vitest'
import { buildPermissions, parseUnixPermissions } from '@/lib/unix'

describe('unix permissions', () => {
  it('converts octal modes to symbolic and chmod', () => {
    expect(parseUnixPermissions('755').symbolic).toBe('-rwxr-xr-x')
    expect(parseUnixPermissions('0755').symbolic).toBe('-rwxr-xr-x')
    expect(parseUnixPermissions('755').octal).toBe('755')
    expect(parseUnixPermissions('755').chmod).toBe('chmod 755 file')
    expect(parseUnixPermissions('644').symbolic).toBe('-rw-r--r--')
  })

  it('handles special bits', () => {
    const suid = parseUnixPermissions('4755')
    expect(suid.symbolic).toBe('-rwsr-xr-x')
    expect(suid.special).toBe(4)
    expect(parseUnixPermissions('1777').symbolic).toBe('-rwxrwxrwt')
    expect(parseUnixPermissions('2755').symbolic).toBe('-rwxr-sr-x')
  })

  it('parses symbolic modes back to octal', () => {
    const parsed = parseUnixPermissions('rwxr-xr-x')
    expect(parsed.octal).toBe('755')
    expect(parsed.owner).toBe(7)
    expect(parsed.group).toBe(5)
    expect(parseUnixPermissions('drwxr-xr-x').type).toBe('directory')
    expect(parseUnixPermissions('rwsr-xr-x').octal).toBe('4755')
  })

  it('builds permissions from bits and rejects invalid input', () => {
    expect(buildPermissions(0, 6, 4, 4).octal).toBe('644')
    expect(() => parseUnixPermissions('999')).toThrow()
    expect(() => parseUnixPermissions('rwx')).toThrow()
    expect(() => parseUnixPermissions('rwzr-xr-x')).toThrow()
  })
})
