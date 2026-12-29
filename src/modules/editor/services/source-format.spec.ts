import { describe, expect, it } from 'vitest'
import type { MoreOption, TextFormat } from '../types/editor.types'
import { formatSource, insertSourceBlock, insertSourceLink, insertSourceOption } from './source-format'

/** um campo com o texto; "[" e "]" marcam o que está selecionado, "|" só o cursor */
function fieldWith(marked: string) {
  const field = document.createElement('textarea')
  document.body.replaceChildren(field)
  const start = marked.search(/[[|]/)
  field.value = marked.replace(/[[\]|]/g, '')
  const end = marked.includes('|') ? start : marked.indexOf(']') - 1
  field.setSelectionRange(start, end)
  return field
}

const selected = (field: HTMLTextAreaElement) => field.value.slice(field.selectionStart, field.selectionEnd)

describe('formatSource', () => {
  it.each<[TextFormat, string, string]>([
    ['bold', 'um [dois] três', 'um **dois** três'],
    ['code', 'um [dois]', 'um `dois`'],
    ['h2', '# tí|tulo', '## título'],
    ['h2', '## tí|tulo', 'título'],
    ['tasks', '[- um\n- dois]', '- [ ] um\n- [ ] dois'],
    ['numbers', 'um|', '1. um'],
    ['quote', '> um|', 'um'],
  ])('%s: %j vira %j', (format, before, after) => {
    const field = fieldWith(before)
    formatSource(field, format)
    expect(field.value).toBe(after)
  })

  it('sem nada selecionado, deixa o cursor entre as marcas', () => {
    const field = fieldWith('|')
    formatSource(field, 'bold')
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(['****', 2, 2])
  })
})

describe('insertSourceBlock', () => {
  it.each([
    ['depois da linha do cursor', 'um|\ndois', 'um\n\nX\n\ndois'],
    ['numa linha em branco', 'um\n\n|\n\ndois', 'um\n\nX\n\ndois'],
    ['no fim', 'um|', 'um\n\nX\n'],
  ])('%s, com as linhas em branco em volta', (_, before, after) => {
    const field = fieldWith(before)
    insertSourceBlock(field, 'X')
    expect(field.value).toBe(after)
  })
})

describe('insertSourceOption', () => {
  it.each<[MoreOption, string, string, string]>([
    ['mark', 'um [dois]', 'um <mark>dois</mark>', 'dois'],
    ['u', '[a]', '<ins>a</ins>', 'a'],
    ['comment', '[nota]', '<!-- nota -->\n', 'nota'],
    ['TIP', '[a\nb]', '> [!TIP]\n> a\n> b\n', 'a\n> b'],
    ['divider', 'a|', 'a\n\n---\n', ''],
    ['footnote', 'a| b', 'a[^1] b\n\n[^1]: \n', ''],
  ])('%s', (option, before, after, stillSelected) => {
    const field = fieldWith(before)
    insertSourceOption(field, option)
    expect(field.value).toBe(after)
    expect(selected(field)).toBe(stillSelected)
  })
})

describe('insertSourceLink', () => {
  it('usa o texto selecionado ou o nome do documento', () => {
    const withText = fieldWith('ver [isto]')
    insertSourceLink(withText, 'Dia%202.md')
    expect(withText.value).toBe('ver [isto](Dia%202.md)')
    const withoutText = fieldWith('ver |')
    insertSourceLink(withoutText, 'Roteiro/Dia%202.md')
    expect(withoutText.value).toBe('ver [Dia 2](Roteiro/Dia%202.md)')
  })
})
