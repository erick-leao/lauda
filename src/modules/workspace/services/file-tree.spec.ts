import { describe, expect, it } from 'vitest'
import { buildRows, type TreeSource } from './file-tree'
import { findFolderPages } from './folder-pages'

function rowsOf(paths: string[], options: Partial<TreeSource> = {}) {
  const documents = paths.map((path) => ({ path, content: '' }))
  const rows = buildRows({
    documents,
    pages: findFolderPages(documents),
    emptyFolders: [],
    closedFolders: {},
    currentPath: '',
    creating: null,
    ...options,
  })
  // uma linha por item: o recuo, a seta (+ fechada, - aberta) e o nome
  return rows.map((row) => {
    if (row.type === 'input') return '  '.repeat(row.depth) + `[${row.kind}]`
    const arrow = row.isCollapsible ? (row.isCollapsed ? '+' : '-') : ' '
    return '  '.repeat(row.depth) + arrow + row.name + (row.isCurrent ? '*' : '')
  })
}

describe('buildRows', () => {
  it('mostra os documentos da pasta e depois as pastas', () => {
    expect(rowsOf(['Início.md', 'Viagens/Lisboa.md'], { currentPath: 'Viagens/Lisboa.md' })).toEqual([
      ' Início',
      '-Viagens',
      '   Lisboa*',
    ])
  })

  it('um documento e a pasta com o mesmo nome são uma linha só', () => {
    expect(rowsOf(['Dia 2.md', 'Dia 2/Almoço.md'])).toEqual(['-Dia 2', '   Almoço'])
  })

  it('a página de dentro some da lista, e a pasta fica marcada quando ela está aberta', () => {
    expect(rowsOf(['Viagens/index.md', 'Viagens/Lisboa.md'], { currentPath: 'Viagens/index.md' })).toEqual([
      '-Viagens*',
      '   Lisboa',
    ])
  })

  it('uma pasta que só tem a própria página parece um documento', () => {
    expect(rowsOf(['Viagens/index.md'])).toEqual([' Viagens'])
  })

  it('esconde o que está numa pasta recolhida', () => {
    expect(rowsOf(['Viagens/Lisboa.md'], { closedFolders: { Viagens: true } })).toEqual(['+Viagens'])
  })

  it('mostra as pastas vazias e o campo do item que está sendo criado', () => {
    const creating = { kind: 'document' as const, folder: 'Nova' }
    expect(rowsOf(['a.md'], { emptyFolders: ['Nova'], creating })).toEqual([' a', '-Nova', '  [document]'])
  })
})
