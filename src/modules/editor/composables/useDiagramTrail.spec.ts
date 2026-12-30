// De um diagrama a outro pelos links: nada se perde no caminho, e sempre dá para voltar.
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, type EffectScope } from 'vue'
import { useDocumentsStore, useFolderStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { useEditorStore } from '../stores/editor.store'
import { useDiagramTrail } from './useDiagramTrail'

const native = vi.hoisted(() => ({ openExternal: vi.fn(async () => {}) }))
vi.mock('@/services/native/client', () => ({
  isDesktop: false,
  fileUrl: (path: string) => path,
  onNativeEvent: vi.fn(),
  invoke: vi.fn(async () => '1'),
  ...native,
}))

const figure = (source: string) => '```mermaid\n' + source + '\n```\n'
const CONTEXT = 'C4Context\n  System(banco, "Banco", $link="Banco.md")'
const BANK = '# Banco\n\n' + figure('C4Container\n  Container(site, "Site")') + '\n## Site\n\n' + figure('C4Component')

let scope: EffectScope | undefined

function setUp() {
  setActivePinia(createPinia())
  const documents = useDocumentsStore()
  const notes = [
    { path: 'Início.md', content: '# Início\n\n' + figure(CONTEXT) },
    { path: 'Banco.md', content: BANK },
    { path: 'Sem desenho.md', content: '# Nada' },
  ]
  documents.load('Notas', notes, { emptyFolders: [] })
  documents.open('Início.md')
  const editor = useEditorStore()
  scope?.stop()
  scope = effectScope()
  const trail = scope.run(useDiagramTrail)!
  editor.openDiagram(0)
  return { app: useAppStore(), documents, editor, ...trail }
}

beforeEach(() => {
  native.openExternal.mockClear()
})

describe('seguir um link', () => {
  it('vai ao diagrama do outro documento e guarda por onde passou', async () => {
    const { diagram, documents, followLink } = setUp()
    expect(diagram.value).toMatchObject({ name: 'Início', trail: [], canEdit: false })
    followLink('Banco.md', false)
    expect(documents.path).toBe('Banco.md')
    expect(diagram.value).toMatchObject({ name: 'Banco', trail: ['Início'] })
    followLink('#site', true)
    expect(diagram.value).toMatchObject({ name: 'Site', source: 'C4Component', canEdit: true })
    expect(diagram.value!.trail).toEqual(['Início', 'Banco'])
    await nextTick()
    expect(diagram.value).not.toBeNull()
  })

  it('um link de volta a um diagrama do caminho não o faz crescer', () => {
    const { diagram, followLink } = setUp()
    followLink('Banco.md', false)
    followLink('In%C3%ADcio.md', false)
    expect(diagram.value).toMatchObject({ name: 'Início', trail: [] })
  })

  it('para um documento sem diagrama, o desenho sai da frente; um site não o fecha', () => {
    const { diagram, documents, followLink } = setUp()
    followLink('https://exemplo.com', false)
    expect(native.openExternal).toHaveBeenCalledWith('https://exemplo.com')
    expect(diagram.value).not.toBeNull()
    followLink('Sem%20desenho.md', false)
    expect(diagram.value).toBeNull()
    expect(documents.path).toBe('Sem desenho.md')
  })
})

describe('voltar', () => {
  it('leva a qualquer passo do caminho, no documento dele', async () => {
    const { diagram, documents, followLink, goBack } = setUp()
    followLink('Banco.md', false)
    followLink('#site', false)
    goBack(0, true)
    expect(documents.path).toBe('Início.md')
    expect(diagram.value).toMatchObject({ name: 'Início', trail: [], canEdit: true })
    await nextTick()
    expect(diagram.value).not.toBeNull()
  })
})

describe('criar o detalhe de um objeto', () => {
  const detail = {
    title: 'Banco',
    source: 'C4Container',
    linkedBy: (url: string) => CONTEXT.replace('Banco.md', url),
  }

  it('o diagrama novo e o link até ele se desfazem juntos', async () => {
    const { addDetail, diagram, documents, editor } = setUp()
    const before = documents.content
    addDetail(detail)
    expect(documents.content).toContain('$link="#banco"')
    expect(documents.content).toContain('## Banco\n\n' + figure('C4Container'))
    expect(diagram.value).toMatchObject({ name: 'Banco', trail: ['Início'], canEdit: true })
    await editor.travel('undo')
    expect(documents.content).toBe(before)
  })

  it('num arquivo só para leitura, nada muda e a pessoa continua onde estava', () => {
    const { addDetail, diagram, documents } = setUp()
    vi.spyOn(useFolderStore(), 'edit').mockReturnValue(false)
    const before = documents.content
    addDetail(detail)
    expect(documents.content).toBe(before)
    expect(diagram.value).toMatchObject({ trail: [] })
  })
})

describe('o documento muda de lugar com o diagrama aberto', () => {
  it('as mudanças continuam indo para ele, e o editor continua o mesmo', async () => {
    const { diagram, documents, editor } = setUp()
    const { key } = diagram.value!
    documents.relocate(
      documents.documents.map((document) =>
        document.path === 'Início.md' ? { ...document, path: 'Capa.md' } : document,
      ),
      [],
      { pathOf: (path) => (path === 'Início.md' ? 'Capa.md' : path), relink: (_, content) => content },
    )
    await nextTick()
    expect(diagram.value).toMatchObject({ key, name: 'Capa' })
    editor.changeDiagram('C4Context')
    expect(documents.content).toContain(figure('C4Context'))
  })

  it('se ele deixa de existir, o diagrama fecha em vez de mudar outro documento', async () => {
    const { diagram, documents, editor } = setUp()
    documents.replace(documents.documents.filter(({ path }) => path !== 'Início.md'))
    editor.changeDiagram('flowchart LR')
    expect(documents.documents.map(({ content }) => content).join()).not.toContain('flowchart')
    await nextTick()
    expect(diagram.value).toBeNull()
  })
})
