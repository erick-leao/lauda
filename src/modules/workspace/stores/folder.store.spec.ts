// O que nunca pode dar errado: nada do que a pessoa escreveu se perde.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '@/stores/app.store'
import type { NativeDocument } from '../services/workspace.mapper'
import { useDocumentsStore } from './documents.store'
import { useFolderStore } from './folder.store'

/** o programa em Rust, de mentira: um disco na memória com as mesmas recusas */
const program = vi.hoisted(() => ({
  files: new Map<string, { text: string; date: string; isReadOnly?: boolean }>(),
  clock: 0,
  failure: null as string | null,
  writes: [] as string[],
  /** um arquivo aberto em outro programa, que não pode mudar de lugar */
  locked: '',
  hasTrash: true,
}))

vi.mock('@/services/native/client', () => {
  const { files } = program
  const read = (path: string): NativeDocument => {
    const { text, date, isReadOnly = false } = files.get(path)!
    return { p: path, m: text, mt: date, ro: isReadOnly }
  }
  const inside = (path: string) => [...files.keys()].filter((key) => key === path || key.startsWith(path + '/'))
  const commands: Record<string, (args: Record<string, string | null>) => unknown> = {
    abrir: ({ caminho }) => {
      if (caminho === '/sumiu') throw 'sumiu'
      const docs = [...files.keys()].map(read)
      return { raiz: caminho, nome: 'Notas', sel: null, docs, vazias: [], imagens: [], cortado: false }
    },
    listar: () => ({
      docs: [...files].map(([p, { date }]) => ({ p, mt: date })),
      vazias: [],
      imagens: [],
      cortado: false,
    }),
    ler: ({ p }) => read(p!),
    gravar: ({ p, m, visto }) => {
      if (program.failure) throw program.failure
      const current = files.get(p!)
      if (visto === null && current) throw 'existe'
      if (visto !== null && current?.date !== visto) throw 'mudou'
      const date = String(++program.clock)
      files.set(p!, { text: m!, date })
      program.writes.push(p!)
      return date
    },
    mover: ({ de, para }) => {
      if (!inside(de!).length) throw 'sumiu'
      if (inside(de!).includes(program.locked)) throw 'acesso negado'
      if (inside(para!).length) throw 'existe'
      for (const path of inside(de!)) {
        files.set(para! + path.slice(de!.length), files.get(path)!)
        files.delete(path)
      }
    },
    apagar: ({ p, deVez }) => {
      if (!program.hasTrash && !deVez) throw 'sem lixeira'
      inside(p!).forEach((path) => files.delete(path))
    },
  }
  return {
    isDesktop: true,
    fileUrl: (path: string) => path,
    onNativeEvent: vi.fn(),
    invoke: async (name: string, args = {}) => commands[name](args),
  }
})

function putOnDisk(path: string, text: string, isReadOnly = false) {
  program.files.set(path, { text, date: String(++program.clock), isReadOnly })
}

const onDisk = (path: string) => program.files.get(path)?.text

async function openFolder() {
  const folder = useFolderStore()
  await folder.open('/d/Notas')
  return { folder, documents: useDocumentsStore(), app: useAppStore() }
}

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  program.files.clear()
  Object.assign(program, { clock: 0, failure: null, writes: [], locked: '', hasTrash: true })
  putOnDisk('a.md', 'um')
  putOnDisk('b.md', 'dois\r\n')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('salvar sozinho', () => {
  it('grava uma vez, meio segundo depois da última mudança', async () => {
    const { folder } = await openFolder()
    folder.edit('a.md', 'um!')
    await vi.advanceTimersByTimeAsync(300)
    folder.edit('a.md', 'um!!')
    expect(folder.saveState).toBe('saving')
    expect(folder.hasUnsaved()).toBe(true)
    await vi.advanceTimersByTimeAsync(499)
    expect(program.writes).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(program.writes).toEqual(['a.md'])
    expect(onDisk('a.md')).toBe('um!!')
    expect(folder.saveState).toBe('saved')
    expect(folder.hasUnsaved()).toBe(false)
  })

  it('mantém as quebras de linha do Windows', async () => {
    const { folder, documents } = await openFolder()
    documents.open('b.md')
    expect(documents.content).toBe('dois\n')
    folder.edit('b.md', 'dois\ntrês\n')
    await folder.flush()
    expect(onDisk('b.md')).toBe('dois\r\ntrês\r\n')
  })

  it('tenta de novo sozinho quando não consegue, com o texto mais novo', async () => {
    const { folder, app } = await openFolder()
    program.failure = 'disco cheio'
    folder.edit('a.md', 'um!')
    await folder.flush()
    expect(folder.saveState).toBe('error')
    expect(app.notice).toContain('disco cheio')
    program.failure = null
    await vi.advanceTimersByTimeAsync(5000)
    expect(onDisk('a.md')).toBe('um!')
    expect(folder.saveState).toBe('saved')
  })

  it('não troca de pasta com algo por salvar', async () => {
    const { folder, documents } = await openFolder()
    program.failure = 'disco cheio'
    folder.edit('a.md', 'um!')
    await folder.open('/d/Outra')
    expect(folder.root).toBe('/d/Notas')
    expect(documents.content).toBe('um!')
  })

  it('não muda um arquivo que só pode ser lido', async () => {
    putOnDisk('c.md', 'velho', true)
    const { folder, app } = await openFolder()
    expect(folder.edit('c.md', 'novo')).toBe(false)
    await folder.flush()
    expect(onDisk('c.md')).toBe('velho')
    expect(app.notice).toBeTruthy()
  })
})

describe('o arquivo mudou fora do Lauda', () => {
  it('guarda as duas versões', async () => {
    const { folder, documents, app } = await openFolder()
    folder.edit('a.md', 'daqui')
    putOnDisk('a.md', 'de fora')
    await folder.flush()
    expect(onDisk('a.md')).toBe('de fora')
    expect(onDisk('a (minha versão).md')).toBe('daqui')
    expect(documents.documents.map(({ path, content }) => [path, content])).toEqual([
      ['a (minha versão).md', 'daqui'],
      ['a.md', 'de fora'],
      ['b.md', 'dois\n'],
    ])
    expect(app.notice).toContain('a (minha versão)')
  })

  it('não escreve por cima de uma cópia de antes', async () => {
    putOnDisk('a (minha versão).md', 'antiga')
    const { folder } = await openFolder()
    folder.edit('a.md', 'daqui')
    putOnDisk('a.md', 'de fora')
    await folder.flush()
    expect(onDisk('a (minha versão).md')).toBe('antiga')
    expect(onDisk('a (minha versão 2).md')).toBe('daqui')
  })

  it('ao voltar para a janela, traz o que mudou, entrou e saiu', async () => {
    const { folder, documents, app } = await openFolder()
    putOnDisk('a.md', 'de fora')
    putOnDisk('c.md', 'novo')
    program.files.delete('b.md')
    documents.open('b.md')
    await folder.refresh()
    expect(documents.documents.map(({ path, content }) => [path, content])).toEqual([
      ['a.md', 'de fora'],
      ['c.md', 'novo'],
    ])
    expect(app.notice).toContain('b')
  })

  it('não troca o texto enquanto há algo por salvar', async () => {
    const { folder, documents } = await openFolder()
    folder.edit('a.md', 'daqui')
    putOnDisk('a.md', 'de fora')
    await folder.refresh()
    expect(documents.content).toBe('daqui')
  })

  it('se tudo sumiu de uma vez, como um pen drive tirado, fica o que estava aberto', async () => {
    const { folder, documents } = await openFolder()
    program.files.clear()
    await folder.refresh()
    expect(documents.documents).toHaveLength(2)
  })
})

describe('renomear e mover', () => {
  const paths = () => [...program.files.keys()].sort()

  it('muda no disco, acerta os links e mantém o documento aberto', async () => {
    putOnDisk('c.md', '[b](b.md)\r\n[[b]]\r\n')
    const { folder, documents } = await openFolder()
    documents.open('b.md')
    const result = await folder.relocate([{ from: 'b.md', to: 'Notas/novo.md' }])
    expect(result).toMatchObject({ outdated: 0 })
    expect([...result!.relinked.keys()]).toEqual(['c.md'])
    expect(documents.path).toBe('Notas/novo.md')
    expect(documents.title).toBe('novo')
    await folder.flush()
    expect(onDisk('c.md')).toBe('[b](Notas/novo.md)\r\n[[novo]]\r\n')
    expect(onDisk('Notas/novo.md')).toBe('dois\r\n')
    expect(paths()).toEqual(['Notas/novo.md', 'a.md', 'c.md'])
  })

  it('o que se escreve durante a mudança vai para o lugar novo', async () => {
    const { folder } = await openFolder()
    folder.edit('a.md', 'antes')
    const moving = folder.relocate([{ from: 'a.md', to: 'c.md' }])
    folder.edit('a.md', 'durante')
    await moving
    folder.edit('c.md', 'depois')
    await folder.flush()
    expect(paths()).toEqual(['b.md', 'c.md'])
    expect(onDisk('c.md')).toBe('depois')
  })

  it('o texto escrito durante a mudança não se perde', async () => {
    const { folder } = await openFolder()
    const moving = folder.relocate([{ from: 'a.md', to: 'c.md' }])
    folder.edit('a.md', 'durante')
    await moving
    await folder.flush()
    expect(paths()).toEqual(['b.md', 'c.md'])
    expect(onDisk('c.md')).toBe('durante')
  })

  it('desfazer devolve os textos como estavam, menos o que mudou depois', async () => {
    putOnDisk('c.md', '[b](./b.md)')
    putOnDisk('d.md', '[b](./b.md)')
    const { folder } = await openFolder()
    const { relinked } = (await folder.relocate([{ from: 'b.md', to: 'Notas/b.md' }]))!
    folder.edit('d.md', '[b](Notas/b.md) e mais')
    await folder.relocate([{ from: 'Notas/b.md', to: 'b.md' }], relinked)
    await folder.flush()
    expect(onDisk('c.md')).toBe('[b](./b.md)')
    expect(onDisk('d.md')).toBe('[b](b.md) e mais')
  })

  it('se uma parte falha, a outra volta', async () => {
    putOnDisk('a/dentro.md', 'x')
    const { folder, documents } = await openFolder()
    const before = paths()
    program.locked = 'a/dentro.md'
    const moves = [
      { from: 'a.md', to: 'z.md' },
      { from: 'a', to: 'z' },
    ]
    await expect(folder.relocate(moves)).rejects.toBe('acesso negado')
    expect(paths()).toEqual(before)
    expect(documents.has('a.md')).toBe(true)
    folder.edit('a.md', 'segue')
    await folder.flush()
    expect(onDisk('a.md')).toBe('segue')
  })

  it('o que ainda não deu para salvar vai junto', async () => {
    const { folder } = await openFolder()
    program.failure = 'disco cheio'
    folder.edit('a.md', 'um!')
    await folder.relocate([{ from: 'a.md', to: 'c.md' }])
    program.failure = null
    await folder.flush()
    expect(paths()).toEqual(['b.md', 'c.md'])
    expect(onDisk('c.md')).toBe('um!')
  })

  it('um arquivo só para leitura muda de lugar, mas não ganha o link novo', async () => {
    putOnDisk('velho.md', '[b](b.md)', true)
    const { folder } = await openFolder()
    expect(await folder.relocate([{ from: 'b.md', to: 'c.md' }])).toMatchObject({ outdated: 1 })
    await folder.relocate([{ from: 'velho.md', to: 'mais velho.md' }])
    await folder.flush()
    expect(onDisk('mais velho.md')).toBe('[b](b.md)')
  })
})

describe('apagar', () => {
  it('tira da lista e volta ao documento de antes', async () => {
    const { folder, documents } = await openFolder()
    documents.open('b.md')
    expect(await folder.remove(['b.md'])).toBe(true)
    expect(program.files.has('b.md')).toBe(false)
    expect(documents.path).toBe('a.md')
    expect(documents.canGoBack).toBe(false)
  })

  it('sem Lixeira, só apaga de vez se a pessoa confirmar', async () => {
    program.hasTrash = false
    const { folder, documents } = await openFolder()
    await expect(folder.remove(['b.md'])).rejects.toBe('sem lixeira')
    expect(documents.has('b.md')).toBe(true)
    await folder.remove(['b.md'], { isForever: true })
    expect(program.files.has('b.md')).toBe(false)
  })

  it('sem mais documentos, a pasta fica à espera do primeiro', async () => {
    const { folder, app } = await openFolder()
    await folder.remove(['a.md', 'b.md'])
    expect(folder.isOnDisk).toBe(false)
    expect(folder.emptyRoot).toEqual({ root: '/d/Notas', name: 'Notas' })
    expect(app.isHomeOpen).toBe(true)
  })
})

describe('trocar de idioma', () => {
  /** a página carrega de novo: os stores começam do zero, e o que foi lembrado fica */
  const reload = async () => {
    setActivePinia(createPinia())
    const folder = useFolderStore()
    await folder.restoreAfterReload()
    return { folder, documents: useDocumentsStore(), app: useAppStore() }
  }

  it.each([
    ['no documento', false],
    ['na tela inicial', true],
  ])('quem estava %s volta para lá', async (_, isHomeOpen) => {
    const { folder, documents, app } = await openFolder()
    documents.open('b.md')
    app.isHomeOpen = isHomeOpen
    expect(await folder.prepareReload()).toBe(true)
    const after = await reload()
    expect(after.documents.path).toBe('b.md')
    expect(after.app.isHomeOpen).toBe(isHomeOpen)
  })
})

describe('abrir', () => {
  it('avisa e tira dos recentes a pasta que não está mais lá', async () => {
    const { folder, app } = await openFolder()
    await folder.open('/sumiu')
    expect(app.isHomeOpen).toBe(true)
    expect(app.homeError).toContain('sumiu')
    expect(folder.root).toBe('/d/Notas')
  })

  it('numa pasta sem documentos, espera o primeiro', async () => {
    program.files.clear()
    const { folder, app } = await openFolder()
    expect(folder.isOnDisk).toBe(false)
    expect(folder.emptyRoot).toMatchObject({ root: '/d/Notas' })
    expect(app.homeError).toContain('Notas')
  })

  it('um documento novo nasce com o título e vai para o disco', async () => {
    const { folder, documents } = await openFolder()
    folder.createDocument('Viagens/Porto.md')
    expect(documents.path).toBe('Viagens/Porto.md')
    await folder.flush()
    expect(onDisk('Viagens/Porto.md')).toBe('# Porto\n')
  })
})
