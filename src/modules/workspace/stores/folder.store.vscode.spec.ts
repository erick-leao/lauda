// No VS Code o texto também muda do lado de lá: nada do que foi escrito num dos dois se perde.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDocumentsStore } from './documents.store'
import { useFolderStore } from './folder.store'

/** a extensão, de mentira: um documento com versões e a história dele */
const host = vi.hoisted(() => ({
  text: '',
  version: 1,
  past: [] as string[],
  asked: [] as string[],
  fails: '' as string,
}))

vi.mock('@/services/vscode/client', () => {
  const document = () => ({ p: 'a.md', m: host.text, mt: String(host.version), ro: false })
  const commands: Record<string, (args: Record<string, string>) => unknown> = {
    abrir: () => ({
      raiz: 'https://pasta',
      nome: 'Notas',
      sel: 'a.md',
      docs: [document()],
      vazias: [],
      imagens: [],
      cortado: false,
    }),
    listar: () => ({
      docs: [
        { p: 'a.md', mt: 'outra' },
        { p: 'b.md', mt: '1' },
      ],
      vazias: [],
      imagens: ['imagens/um dois.png'],
      cortado: false,
    }),
    ler: ({ p }) => (p === 'a.md' ? document() : { p, m: 'dois', mt: '1', ro: true }),
    gravar: ({ m, visto }) => {
      if (visto !== String(host.version)) throw 'mudou'
      host.past.push(host.text)
      host.text = m
      return String(++host.version)
    },
    desfazer: () => {
      host.text = host.past.pop() ?? host.text
      host.version++
      return document()
    },
  }
  return {
    isVsCode: true,
    setup: { language: 'pt-br', preferences: {}, path: 'a.md', root: 'https://pasta' },
    onHostEvent: vi.fn(),
    request: async (name: string, args = {}) => {
      host.asked.push(name)
      if (host.fails === name) throw 'falhou'
      return commands[name]?.(args)
    },
  }
})

/** alguém mudou o documento no VS Code, sem passar pelo Lauda */
function changeInHost(text: string) {
  host.past.push(host.text)
  host.text = text
  host.version++
}

const deliveries = () => host.asked.filter((name) => name === 'gravar').length

async function openDocument(text: string) {
  host.text = text
  const folder = useFolderStore()
  await folder.open('a.md', { select: 'a.md' })
  return { folder, documents: useDocumentsStore() }
}

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  Object.assign(host, { text: '', version: 1, past: [], asked: [], fails: '' })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('o que se escreve no Lauda', () => {
  it('marca o arquivo na primeira letra e entrega o resto junto', async () => {
    const { folder } = await openDocument('um')
    folder.edit('a.md', 'um d')
    await vi.advanceTimersByTimeAsync(10)
    expect(host.text).toBe('um d')
    folder.edit('a.md', 'um do')
    await vi.advanceTimersByTimeAsync(100)
    folder.edit('a.md', 'um dois')
    await vi.advanceTimersByTimeAsync(499)
    expect(host.text).toBe('um d')
    await vi.advanceTimersByTimeAsync(1)
    expect(host.text).toBe('um dois')
    expect(deliveries()).toBe(2)
    expect(folder.saveState).toBe('unsaved')
  })

  it('é entregue inteiro quando o VS Code vai salvar', async () => {
    const { folder } = await openDocument('um')
    folder.edit('a.md', 'um dois')
    await folder.deliver()
    expect(host.text).toBe('um dois')
    expect(folder.hasUnsaved()).toBe(false)
  })
})

describe('o documento mudou dos dois lados', () => {
  it('ficam as duas mudanças', async () => {
    const { folder, documents } = await openDocument('um\n\ndois\n\ntrês')
    changeInHost('UM\n\ndois\n\ntrês')
    folder.edit('a.md', 'um\n\ndois\n\nTRÊS')
    await folder.deliver()
    expect(host.text).toBe('UM\n\ndois\n\nTRÊS')
    expect(documents.content).toBe(host.text)
  })

  it('no mesmo trecho vale o que foi escrito no Lauda, e o outro continua no desfazer', async () => {
    const { folder } = await openDocument('um\n\ndois')
    changeInHost('um\n\ndois de lá')
    folder.edit('a.md', 'um\n\ndois daqui')
    await folder.deliver()
    expect(host.text).toBe('um\n\ndois daqui')
    expect(host.past).toContain('um\n\ndois de lá')
  })

  it('o que chega enquanto falta entregar não apaga o que está sendo escrito', async () => {
    const { folder, documents } = await openDocument('um\n\ndois')
    folder.edit('a.md', 'um\n\ndois!')
    changeInHost('UM\n\ndois')
    folder.takeFromHost({ document: { path: 'a.md', content: host.text }, info: { modifiedAt: '2', lineEnding: '\n' } })
    expect(documents.content).toBe('um\n\ndois!')
    await folder.deliver()
    expect(documents.content).toBe('UM\n\ndois!')
  })

  it('se não der para ler o de lá, o daqui fica guardado e é entregue depois', async () => {
    const { folder, documents } = await openDocument('um')
    changeInHost('um\n\nde lá')
    host.fails = 'ler'
    folder.edit('a.md', 'UM')
    await folder.deliver()
    expect(documents.content).toBe('UM')
    expect(folder.hasUnsaved()).toBe(true)
    host.fails = ''
    await vi.advanceTimersByTimeAsync(5010)
    expect(host.text).toBe('UM\n\nde lá')
  })
})

describe('desfazer', () => {
  it('entrega antes o que falta e pede o passo ao VS Code', async () => {
    const { folder, documents } = await openDocument('um')
    folder.edit('a.md', 'um dois')
    await folder.travel('undo')
    expect(host.asked.slice(-2)).toEqual(['gravar', 'desfazer'])
    expect(documents.content).toBe('um')
  })

  it('não para na primeira letra de uma frase', async () => {
    const { folder, documents } = await openDocument('um')
    folder.edit('a.md', 'um d')
    await vi.advanceTimersByTimeAsync(10)
    folder.edit('a.md', 'um dois')
    await folder.travel('undo')
    expect(documents.content).toBe('um')
  })
})

it('os outros documentos da pasta chegam sem mexer no que está aberto', async () => {
  const { folder, documents } = await openDocument('um')
  folder.edit('a.md', 'um dois')
  await folder.refresh()
  expect(documents.documents).toEqual([
    { path: 'a.md', content: 'um dois' },
    { path: 'b.md', content: 'dois' },
  ])
  expect(documents.imageAddress('imagens/um dois.png')).toBe('https://pasta/imagens/um%20dois.png')
})
