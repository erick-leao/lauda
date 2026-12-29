// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { cleanPath, commonFolder, decodeName, readZip, writeZip, type ZipItem } from './zip'

const toBytes = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer
const toText = (bytes: ArrayBuffer | null) => bytes && new TextDecoder().decode(bytes)
const zipOf = (prefix: string, items: ZipItem[]) => writeZip(prefix, items, async ({ bytes }) => bytes)
const file = (path: string, text = path, more: Partial<ZipItem> = {}): ZipItem => ({
  path,
  bytes: toBytes(text),
  modifiedAt: Date.UTC(2024, 1, 29, 12, 30, 10),
  ...more,
})
const folder = (path: string): ZipItem => ({ path, bytes: null, modifiedAt: 0 })
const refusal = (zip: Blob) =>
  readZip(zip).then(
    () => null,
    (error) => error.message,
  )

describe('nomes', () => {
  it('lê os três jeitos de escrever acentos', () => {
    expect(decodeName(new TextEncoder().encode('Início.md'))).toBe('Início.md')
    // "Início, ação e São.md" na tabela do DOS, como o Windows grava
    const dos = [73, 110, 0xa1, 99, 105, 111, 44, 32, 97, 0x87, 0xc6, 111, 32, 101, 32, 83, 0xc6, 111, 46, 109, 100]
    expect(decodeName(new Uint8Array(dos))).toBe('Início, ação e São.md')
    expect(decodeName(new Uint8Array([0xe4, 0xe5, 0xff]))).toBe('õÕ\u00a0')
  })

  it('não deixam nada sair da pasta', () => {
    expect(cleanPath('../../etc/x.md')).toBe('etc/x.md')
    expect(cleanPath('/a/./b//c.md')).toBe('a/b/c.md')
    expect(cleanPath('Notas\\dia 1.md')).toBe('Notas/dia 1.md')
    expect(cleanPath('../')).toBe('')
  })

  it('com acento separado, como no Mac, viram um só', () => {
    expect(cleanPath('Ini\u0301cio.md')).toBe('Início.md')
  })
})

describe('a pasta que envolve tudo', () => {
  it('só existe quando nada fica fora dela', () => {
    expect(commonFolder([folder('n'), file('n/a.md'), file('n/b/c.md')])).toBe('n/')
    expect(commonFolder([file('n/a.md'), file('b.md')])).toBe('')
    expect(commonFolder([file('a.md')])).toBe('')
    expect(commonFolder([])).toBe('')
  })
})

describe('ida e volta', () => {
  it('devolve tudo igual: conteúdo, datas, permissões e pastas vazias', async () => {
    const script = { external: (0o100755 << 16) >>> 0, madeBy: (3 << 8) | 20 }
    const items = [
      folder('Vazia'),
      file('Início.md', '# Olá\r\n'),
      file('.git/config', 'x'),
      file('foto.png', '\x89PNG'),
      file('rodar.sh', '#!/bin/sh', { attributes: script }),
    ]
    const { prefix, items: back } = await readZip(await zipOf('notas/', items))
    expect(prefix).toBe('notas/')
    expect(back.map(({ path }) => path)).toEqual(items.map(({ path }) => path))
    for (const [i, item] of back.entries()) {
      expect(toText(item.bytes)).toBe(toText(items[i].bytes))
      if (item.bytes) expect(item.modifiedAt).toBe(items[i].modifiedAt)
    }
    expect(back[0].bytes).toBeNull()
    expect(back[4].attributes).toEqual(script)
  })

  it('deixa de fora só o que o Mac põe para si mesmo', async () => {
    const zip = await zipOf('', [file('n/a.md'), file('__MACOSX/n/._a.md'), file('n/.DS_Store')])
    const { prefix, items } = await readZip(zip)
    expect(prefix).toBe('n/')
    expect(items.map(({ path }) => path)).toEqual(['a.md', '.DS_Store'])
  })
})

describe('um ZIP que tenta escrever fora da pasta', () => {
  it('abre, com tudo dentro dela', async () => {
    const { items } = await readZip(await zipOf('', [file('../../fora.md'), file('a.md')]))
    expect(items.map(({ path }) => path)).toEqual(['fora.md', 'a.md'])
  })
})

describe('o que não dá para abrir', () => {
  it('diz o motivo', async () => {
    expect(await refusal(new Blob(['# não sou um zip']))).toMatch(/não é um arquivo ZIP/)
    const bytes = new Uint8Array(await (await zipOf('', [file('a.md', 'conteúdo '.repeat(50))])).arrayBuffer())
    bytes.fill(0, 40, 60)
    expect(await refusal(new Blob([bytes]))).toMatch(/danificado/)
  })
})
