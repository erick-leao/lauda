// A barra de formatação no modo Código: escreve as marcas do Markdown no campo de texto.
import { t } from '@/config/i18n'
import { PAGE_BREAK_MARKDOWN, type CalloutKind } from '@/modules/markdown'
import { nameOf } from '@/utils/path'
import { decodeUrl } from '@/utils/url'
import type { InlineTag, MoreInsert, MoreOption, TextFormat } from '../types/editor.types'

const WRAPPERS: Partial<Record<TextFormat, string>> = { bold: '**', italic: '*', strike: '~~', code: '`' }

const PREFIXES: Partial<Record<TextFormat, string>> = {
  h1: '# ',
  h2: '## ',
  h3: '### ',
  h4: '#### ',
  h5: '##### ',
  h6: '###### ',
  bullets: '- ',
  numbers: '1. ',
  tasks: '- [ ] ',
  quote: '> ',
}
const ANY_PREFIX = /^(#{1,6}\s|>\s?|[-*+]\s\[[ xX]\]\s|[-*+]\s|\d+\.\s)/

const TAG_NAMES: Record<InlineTag, string> = { mark: 'mark', u: 'ins', sup: 'sup', sub: 'sub', kbd: 'kbd' }

const selectedText = ({ value, selectionStart, selectionEnd }: HTMLTextAreaElement) =>
  value.slice(selectionStart, selectionEnd)

function toggleWrapper(field: HTMLTextAreaElement, mark: string) {
  const { selectionStart: start, selectionEnd: end } = field
  const text = selectedText(field)
  field.setRangeText(mark + text + mark, start, end, 'end')
  if (!text) field.selectionStart = field.selectionEnd = start + mark.length
}

/** liga ou desliga a marca no começo de cada linha selecionada */
function togglePrefix(field: HTMLTextAreaElement, prefix: string) {
  const { value, selectionStart, selectionEnd } = field
  const start = value.lastIndexOf('\n', selectionStart - 1) + 1
  const lineEnd = value.indexOf('\n', selectionEnd)
  const end = lineEnd < 0 ? value.length : lineEnd
  const lines = value
    .slice(start, end)
    .split('\n')
    .map((line) => {
      const bare = line.replace(ANY_PREFIX, '')
      return line === prefix + bare ? bare : prefix + bare
    })
  field.setRangeText(lines.join('\n'), start, end, 'end')
}

export function formatSource(field: HTMLTextAreaElement, format: TextFormat) {
  const wrapper = WRAPPERS[format]
  if (wrapper) toggleWrapper(field, wrapper)
  else togglePrefix(field, PREFIXES[format]!)
  field.focus()
}

export function insertSourceLink(field: HTMLTextAreaElement, url: string) {
  const text = selectedText(field) || nameOf(decodeUrl(url))
  field.setRangeText(`[${text}](${url})`, field.selectionStart, field.selectionEnd, 'end')
  field.focus()
}

/** insere um bloco depois da linha do cursor, com as linhas em branco que o Markdown pede em volta */
export function insertSourceBlock(field: HTMLTextAreaElement, block: string) {
  const { value } = field
  const lineEnd = value.indexOf('\n', field.selectionEnd)
  const at = lineEnd < 0 ? value.length : lineEnd
  const lineStart = value.lastIndexOf('\n', at - 1) + 1
  const isBlankLine = !value.slice(lineStart, at).trim()
  const needsBreak = lineStart > 1 && value[lineStart - 2] !== '\n'
  const before = isBlankLine ? (needsBreak ? '\n' : '') : '\n\n'
  const after = (value[at + 1] && value[at + 1] !== '\n' ? '\n' : '') + (at === value.length ? '\n' : '')
  field.setRangeText(before + block + after, at, at, 'end')
  field.focus()
}

/** escreve as marcas em volta do que está selecionado, que continua selecionado */
function surround(field: HTMLTextAreaElement, before: string, after: string) {
  const { selectionStart: start, selectionEnd: end } = field
  const text = selectedText(field)
  field.setRangeText(before + text + after, start, end, 'end')
  field.focus()
  field.setSelectionRange(start + before.length, start + before.length + text.length)
}

function insertFootnote(field: HTMLTextAreaElement) {
  const { value, selectionEnd: at } = field
  let number = 1
  while (value.includes(`[^${number}]`)) number++
  const reference = `[^${number}]`
  const text = value.slice(0, at) + reference + value.slice(at).replace(/\s*$/, '')
  const endsWithNote = /\n\[\^[^\]\n]+\]:[^\n]*$/.test(text)
  const complete = text + (endsWithNote ? '\n' : '\n\n') + reference + ': '
  field.value = complete + '\n'
  field.focus()
  field.setSelectionRange(complete.length, complete.length)
}

/** o que vem antes, o texto que fica selecionado e o que vem depois */
type Parts = [before: string, body: string, after: string]

function partsOf(option: Exclude<MoreInsert, 'footnote'> | CalloutKind, body: string): Parts {
  switch (option) {
    case 'divider':
      return ['---', '', '']
    case 'page-break':
      return [PAGE_BREAK_MARKDOWN, '', '']
    case 'code-block':
      return ['```\n', body, '\n```']
    case 'formula':
      return ['$$\n', body, '\n$$']
    case 'comment':
      return ['<!-- ', body, ' -->']
    case 'fold':
      return ['<details>\n<summary>', t('Título da seção'), `</summary>\n\n${body || t('Texto')}\n\n</details>`]
    default:
      return [`> [!${option}]\n> `, body.replace(/\n/g, '\n> '), '']
  }
}

function insertParts(field: HTMLTextAreaElement, option: Parameters<typeof partsOf>[0]) {
  const body = selectedText(field).replace(/^\n+|\n+$/g, '')
  const isJustLine = option === 'divider' || option === 'page-break'
  if (body && !isJustLine) field.setRangeText('', field.selectionStart, field.selectionEnd, 'start')
  const parts = partsOf(option, body)
  const block = parts.join('')
  insertSourceBlock(field, block)
  const at = field.value.lastIndexOf(block, field.selectionEnd)
  if (at < 0 || isJustLine) return
  const start = at + parts[0].length
  field.setSelectionRange(start, start + parts[1].length)
}

const isInlineTag = (option: MoreOption): option is InlineTag => option in TAG_NAMES

export function insertSourceOption(field: HTMLTextAreaElement, option: MoreOption) {
  if (option === 'h4' || option === 'h5' || option === 'h6') formatSource(field, option)
  else if (isInlineTag(option)) surround(field, `<${TAG_NAMES[option]}>`, `</${TAG_NAMES[option]}>`)
  else if (option === 'inline-formula') surround(field, '$', '$')
  else if (option === 'footnote') insertFootnote(field)
  else insertParts(field, option)
}
