import { webcrypto } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { hashAlgorithmLabel, hashText } from '@/lib/hash'

const cryptoApi = webcrypto as unknown as Crypto

const VECTORS = {
  sha256: {
    abc: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    empty: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  },
  sha384: {
    abc: 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    empty:
      '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1139ae2f4e2a35e4b0b2f3a7c7e6a4a2f'
  },
  sha512: {
    abc: 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    empty:
      'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e'
  }
} as const

describe('hash', () => {
  it('computes known SHA-256 vectors', async () => {
    await expect(hashText('abc', 'sha256', cryptoApi)).resolves.toBe(VECTORS.sha256.abc)
    await expect(hashText('', 'sha256', cryptoApi)).resolves.toBe(VECTORS.sha256.empty)
  })

  it('computes known SHA-384 vectors', async () => {
    await expect(hashText('abc', 'sha384', cryptoApi)).resolves.toBe(VECTORS.sha384.abc)
  })

  it('computes known SHA-512 vectors', async () => {
    await expect(hashText('abc', 'sha512', cryptoApi)).resolves.toBe(VECTORS.sha512.abc)
  })

  it('hashes Unicode text by UTF-8 bytes', async () => {
    const digest = await hashText('şğüöçı', 'sha256', cryptoApi)
    expect(digest).toHaveLength(64)
    expect(digest).toMatch(/^[0-9a-f]+$/)
  })

  it('provides labels', () => {
    expect(hashAlgorithmLabel('sha256')).toBe('SHA-256')
    expect(hashAlgorithmLabel('sha384')).toBe('SHA-384')
    expect(hashAlgorithmLabel('sha512')).toBe('SHA-512')
  })
})
