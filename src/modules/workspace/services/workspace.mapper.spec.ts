import { describe, expect, it } from 'vitest'
import { toFileText, toLoadedFile, toOpenedFolder } from './workspace.mapper'

describe('toLoadedFile e toFileText', () => {
  it.each([
    ['quebras do Windows', 'a\r\nb\r\n'],
    ['quebras do Linux e do Mac', 'a\nb\n'],
    ['a marca do começo que alguns editores gravam', '\ufeffa\r\nb'],
  ])('devolvem o arquivo igual: %s', (_, text) => {
    const { document, info } = toLoadedFile({ p: 'a.md', m: text, mt: '1', ro: false })
    expect(document.content).not.toMatch(/[\r\ufeff]/)
    expect(toFileText(document.content, info)).toBe(text)
  })
})

describe('toOpenedFolder', () => {
  it('passa os nomes do programa para os da interface', () => {
    const folder = toOpenedFolder({
      raiz: '/d/Notas',
      nome: 'Notas',
      sel: 'a.md',
      docs: [{ p: 'a.md', m: 'A', mt: '7', ro: true }],
      vazias: ['Vazia'],
      imagens: ['i.png'],
      cortado: true,
    })
    expect(folder).toMatchObject({
      root: '/d/Notas',
      name: 'Notas',
      selected: 'a.md',
      emptyFolders: ['Vazia'],
      images: ['i.png'],
      isTruncated: true,
      files: [{ document: { path: 'a.md', content: 'A' }, info: { modifiedAt: '7', isReadOnly: true } }],
    })
  })
})
