import { describe, expect, it } from 'vitest'
import { displayFolder, displayName, findFolderPages } from './folder-pages'

const pagesOf = (...paths: string[]) => findFolderPages(paths.map((path) => ({ path, content: '' })))

describe('findFolderPages', () => {
  it('acha a página dentro da pasta: index.md ou o nome da pasta', () => {
    const pages = pagesOf('Viagens/index.md', 'Viagens/Lisboa.md', 'Notas/notas.md', 'Notas/Outra.md', 'Vazia/a.md')
    expect(pages.pageOf.get('Viagens')).toBe('Viagens/index.md')
    expect(pages.pageOf.get('Notas')).toBe('Notas/notas.md')
    expect(pages.pageOf.get('Vazia')).toBeNull()
    expect(pages.folderOf.get('Viagens/index.md')).toBe('Viagens')
  })

  it('a página ao lado da pasta vale mais, e continua na lista', () => {
    const pages = pagesOf('Dia 2.md', 'Dia 2/index.md')
    expect(pages.pageOf.get('Dia 2')).toBe('Dia 2.md')
    expect(pages.folderOf.size).toBe(0)
  })

  it('a página leva o nome e o lugar da pasta', () => {
    const pages = pagesOf('Viagens/Roteiro/index.md', 'Viagens/Lisboa.md')
    expect(displayName(pages, 'Viagens/Roteiro/index.md')).toBe('Roteiro')
    expect(displayFolder(pages, 'Viagens/Roteiro/index.md')).toBe('Viagens')
    expect(displayName(pages, 'Viagens/Lisboa.md')).toBe('Lisboa')
    expect(displayFolder(pages, 'Viagens/Lisboa.md')).toBe('Viagens')
  })
})
