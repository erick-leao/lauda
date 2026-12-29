import { describe, expect, it } from 'vitest'
import { pathForNewItem } from './new-item'

const documents = [{ path: 'Viagens/Lisboa.md', content: '' }]
const documentIn = (folder: string, name: string) =>
  pathForNewItem({ kind: 'document', folder }, name, documents, ['Vazia'])
const folderIn = (folder: string, name: string) =>
  pathForNewItem({ kind: 'folder', folder }, name, documents, ['Vazia'])

describe('pathForNewItem', () => {
  it('põe o item na pasta, com .md no documento', () => {
    expect(documentIn('Viagens', 'Porto')).toBe('Viagens/Porto.md')
    expect(documentIn('', 'Porto.md')).toBe('Porto.md')
    expect(folderIn('Viagens', 'Roteiro')).toBe('Viagens/Roteiro')
  })

  it('tira o que os sistemas não aceitam em nomes', () => {
    expect(documentIn('', ' a/b: "c"? ')).toBe('a b c.md')
    expect(documentIn('', '..')).toBe('Sem título.md')
    expect(folderIn('', '')).toBe('Nova pasta')
  })

  it('dá um número ao nome que já existe, mesmo com outras maiúsculas', () => {
    expect(documentIn('Viagens', 'lisboa')).toBe('Viagens/lisboa 2.md')
    expect(folderIn('', 'Viagens')).toBe('Viagens 2')
    expect(folderIn('', 'vazia')).toBe('vazia 2')
  })
})
