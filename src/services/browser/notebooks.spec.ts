// @vitest-environment node
// O que nunca pode dar errado: o que entrou num ZIP sai no outro, com o que a pessoa escreveu.
import { IDBFactory } from 'fake-indexeddb'
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readZip, writeZip } from './zip'

type Commands = typeof import('./commands')
type Notebooks = typeof import('./notebooks')
let run: Commands['run']
let notebooks: Notebooks

const toBytes = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer

const zipOf = (files: Record<string, string | null>, prefix = '') =>
  writeZip(
    prefix,
    Object.keys(files).map((path) => ({ path, modifiedAt: Date.UTC(2024, 0, 1) })),
    async ({ path }) => (files[path] === null ? null : toBytes(files[path])),
  )

async function contentsOf(zip: Blob) {
  const { prefix, items } = await readZip(zip)
  const texts = items.map(({ path, bytes }) => [path, bytes && new TextDecoder().decode(bytes)])
  return { prefix, files: Object.fromEntries(texts) }
}

async function download(name: string) {
  const { zip, confirm } = await notebooks.exportZip(name)
  await confirm()
  return contentsOf(zip)
}

interface Opened {
  raiz: string
  sel: string | null
  docs: { p: string; m: string; mt: string; ro: boolean }[]
  imagens: string[]
  vazias: string[]
}
const open = (caminho: string, novo = false) => run('abrir', { caminho, novo }) as Promise<Opened>
const save = (base: string, p: string, m: string, visto: string | null) => run('gravar', { base, p, m, visto })

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.resetModules()
  notebooks = await import('./notebooks')
  run = (await import('./commands')).run
})

describe('abrir um ZIP', () => {
  it('mostra documentos, imagens e pastas vazias, e esconde o resto', async () => {
    const zip = await zipOf(
      {
        'a.md': 'um',
        'b/c.MARKDOWN': 'dois',
        'b/i.PNG': 'x',
        '.git/z.md': '',
        'node_modules/q.md': '',
        'n.txt': 't',
        'vazia/dentro': null,
      },
      'raiz/',
    )
    const opened = await open(await notebooks.importZip('Notas.zip', zip))
    expect(opened.raiz).toBe('Notas')
    expect(opened.docs.map(({ p }) => p)).toEqual(['a.md', 'b/c.MARKDOWN'])
    expect(opened.imagens).toEqual(['b/i.PNG'])
    const { imageUrl } = await import('./images')
    const address = imageUrl('Notas/b/i.PNG')
    expect(address).toMatch(/^blob:/)
    await run('listar')
    expect(imageUrl('Notas/b/i.PNG')).toBe(address)
    expect(opened.vazias.sort()).toEqual(['vazia', 'vazia/dentro'])
    expect(await notebooks.listNotebooks()).toEqual([{ name: 'Notas', documentCount: 2, hasChanges: false }])
  })

  it('fora do UTF-8, abre só para leitura', async () => {
    const latin = new Uint8Array([0x61, 0xe7, 0x61]).buffer
    const zip = await writeZip('', [{ path: 'l1.md', modifiedAt: 0 }], async () => latin)
    const { docs } = await open(await notebooks.importZip('x.zip', zip))
    expect(docs[0]).toMatchObject({ m: 'aça', ro: true })
  })

  it('o nome não junta o número que o navegador põe', () => {
    expect(notebooks.notebookNameFrom('notas (2).zip')).toBe('notas')
    expect(notebooks.notebookNameFrom('a\\b.ZIP')).toBe('a-b')
    expect(notebooks.notebookNameFrom('.zip')).toBe('ZIP')
  })

  it('de novo, troca o que já foi baixado e nunca o que tem mudanças', async () => {
    await notebooks.importZip('n.zip', await zipOf({ 'a.md': '1', 'velho.md': '' }))
    expect(await notebooks.importZip('n (1).zip', await zipOf({ 'a.md': '2' }))).toBe('n')
    const { docs } = await open('n')
    expect(docs.map(({ p, m }) => [p, m])).toEqual([['a.md', '2']])

    await save('n', 'a.md', 'meu', docs[0].mt)
    expect(await notebooks.importZip('n.zip', await zipOf({ 'a.md': '3' }))).toBe('n 2')
    expect((await open('n')).docs[0].m).toBe('meu')
  })
})

describe('editar e baixar', () => {
  it('o ZIP leva as mudanças e tudo o que já estava nele', async () => {
    const before = { 'a.md': 'um\r\n', 'n.txt': 'intacto', '.git/config': 'y', vazia: null }
    const { raiz, docs } = await open(await notebooks.importZip('n.zip', await zipOf(before, 'raiz/')))
    await save(raiz, 'a.md', 'dois\r\n', docs[0].mt)
    await save(raiz, 'nova/b.md', '# b\n', null)
    await run('gravar_imagem', { p: 'imagens/i.png', dados: [1, 2] })
    await run('criar_pasta', { p: 'Projetos' })
    expect((await notebooks.listNotebooks())[0]).toMatchObject({ documentCount: 2, hasChanges: true })

    expect(await download(raiz)).toEqual({
      prefix: 'raiz/',
      files: { ...before, 'a.md': 'dois\r\n', 'nova/b.md': '# b\n', 'imagens/i.png': '\x01\x02', Projetos: null },
    })
    expect((await notebooks.listNotebooks())[0].hasChanges).toBe(false)
  })

  it('o que foi escrito durante o download continua por baixar', async () => {
    const { docs } = await open(await notebooks.importZip('n.zip', await zipOf({ 'a.md': '1' })))
    const { confirm } = await notebooks.exportZip('n')
    await save('n', 'a.md', '2', docs[0].mt)
    await confirm()
    expect((await notebooks.listNotebooks())[0].hasChanges).toBe(true)
  })

  it('não grava por cima do que outra aba mudou', async () => {
    const { docs } = await open(await notebooks.importZip('n.zip', await zipOf({ 'a.md': '1' })))
    const seen = docs[0].mt
    await save('n', 'a.md', 'da outra aba', seen)
    await expect(save('n', 'a.md', 'minha', seen)).rejects.toBe('mudou')
    await expect(save('n', 'a.md', 'minha', null)).rejects.toBe('existe')
    expect(await run('ler', { p: 'a.md' })).toMatchObject({ m: 'da outra aba' })
  })
})

describe('mover e apagar', () => {
  const move = (de: string, para: string) => run('mover', { base: 'n', de, para })
  const remove = (p: string) => run('apagar', { base: 'n', p, deVez: false })
  const files = { 'a.md': '1', 'Notas/b.md': '2', 'Notas/dados.xlsx': 'x', 'Notas/.oculto': 'y', 'Notas 2/c.md': '3' }

  beforeEach(async () => {
    await open(await notebooks.importZip('n.zip', await zipOf(files)))
  })

  it('leva a pasta com tudo o que há nela, até o que não aparece, e a de antes fica vazia', async () => {
    await move('Notas', 'Viagens/Notas')
    await move('Notas 2/c.md', 'Viagens/c.md')
    expect((await notebooks.listNotebooks())[0]).toMatchObject({ documentCount: 3, hasChanges: true })
    expect((await download('n')).files).toEqual({
      'a.md': '1',
      'Viagens/Notas/b.md': '2',
      'Viagens/Notas/dados.xlsx': 'x',
      'Viagens/Notas/.oculto': 'y',
      'Notas 2': null,
      'Viagens/c.md': '3',
    })
  })

  it('nunca passa por cima de outro', async () => {
    await expect(move('a.md', 'Notas/b.md')).rejects.toBe('existe')
    await expect(move('Notas', 'Notas 2')).rejects.toBe('existe')
    await expect(move('nada.md', 'x.md')).rejects.toBe('sumiu')
    await expect(move('Notas', 'Notas/dentro')).rejects.toMatch(/dentro dela mesma/)
    expect((await download('n')).files).toEqual(files)
  })

  it('apaga só o que foi pedido', async () => {
    await remove('Notas')
    await remove('Notas')
    expect((await notebooks.listNotebooks())[0].documentCount).toBe(2)
    expect((await download('n')).files).toEqual({ 'a.md': '1', 'Notas 2/c.md': '3' })
  })
})

describe('cadernos', () => {
  it('um novo começa com um documento', async () => {
    const name = await notebooks.createNotebook('Meu caderno')
    const { docs, sel } = await open(name + '/Início.md', true)
    expect(docs[0]).toMatchObject({ p: 'Início.md', m: '# Início\n' })
    expect(sel).toBe('Início.md')
    expect(await notebooks.createNotebook('Meu caderno')).toBe('Meu caderno 2')
    expect(await download(name)).toEqual({ prefix: '', files: { 'Início.md': '# Início\n' } })
  })

  it('apagado, some com os arquivos e não aceita mais nada', async () => {
    await notebooks.importZip('n.zip', await zipOf({ 'a.md': '1' }))
    await notebooks.importZip('n2.zip', await zipOf({ 'b.md': '2' }))
    await open('n')
    await notebooks.removeNotebook('n')
    expect((await notebooks.listNotebooks()).map(({ name }) => name)).toEqual(['n2'])
    await expect(open('n')).rejects.toBe('sumiu')
    await expect(save('n', 'a.md', 'x', null)).rejects.toMatch(/foi apagado/)
    expect((await open('n2')).docs).toHaveLength(1)
  })
})
