// De Markdown para o HTML do modo Visual. serialize.ts faz o caminho de volta.
import { t } from '@/config/i18n'
import { escapeHtml } from '@/utils/text'
import { calloutAttributes, calloutKind } from './callouts'
import { diagramFigure, formulaFigure, imageFigure } from './fragments'
import { highlightCode, languageNameOf } from './highlight'
import { inlineToHtml } from './inline'
import {
  CALLOUT,
  FOOTNOTE,
  HEADING,
  IMAGE,
  LIST_ITEM,
  PAGE_BREAK,
  PAGE_BREAK_MARKDOWN,
  RULE,
  TABLE_SEPARATOR,
} from './patterns'

/** o que um leitor de bloco devolve: o HTML e a linha em que a leitura continua */
interface Block {
  html: string
  next: number
}

/** devolve o bloco que começa na linha, ou nada se a linha é de outro tipo */
type BlockReader = (lines: string[], start: number, notes: string[]) => Block | undefined

const EMPTY = '<br>'

const readFence: BlockReader = (lines, start) => {
  if (!/^```/.test(lines[start])) return
  const language = lines[start].slice(3).trim()
  let next = start + 1
  while (next < lines.length && !/^```/.test(lines[next])) next++
  const code = lines.slice(start + 1, next).join('\n')
  next++
  if (language === 'mermaid') return { html: diagramFigure(code), next }
  if (language === 'math') return { html: formulaFigure(code, 'math'), next }
  const name = language ? ` data-lang="${escapeHtml(language)}" data-n="${escapeHtml(languageNameOf(language))}"` : ''
  return { html: `<pre${name}><code>${highlightCode(code, language)}\n</code></pre>`, next }
}

const readImage: BlockReader = (lines, start) => {
  const match = lines[start].match(IMAGE)
  return match ? { html: imageFigure(match[1], match[2]), next: start + 1 } : undefined
}

const readHeading: BlockReader = (lines, start) => {
  const match = lines[start].match(HEADING)
  if (!match) return
  const tag = `h${match[1].length}`
  return { html: `<${tag}>${inlineToHtml(match[2])}</${tag}>`, next: start + 1 }
}

const readPageBreak: BlockReader = (lines, start) => {
  const line = lines[start]
  if (!PAGE_BREAK.test(line)) return
  const source = line.trim() === PAGE_BREAK_MARKDOWN ? '' : ` data-src="${escapeHtml(line.trim())}"`
  return { html: `<hr class="pb"${source}>`, next: start + 1 }
}

const readRule: BlockReader = (lines, start) => {
  const line = lines[start]
  if (!RULE.test(line)) return
  return { html: `<hr${line === '---' ? '' : ` data-src="${escapeHtml(line)}"`}>`, next: start + 1 }
}

const readFormula: BlockReader = (lines, start) => {
  const line = lines[start]
  const single = line.match(/^\$\$(.+)\$\$\s*$/)
  if (single) return { html: formulaFigure(single[1].trim(), 'one'), next: start + 1 }
  if (!/^\$\$/.test(line)) return
  let end = start + 1
  while (end < lines.length && !/\$\$\s*$/.test(lines[end])) end++
  if (end === lines.length) return
  const source = [line.slice(2), ...lines.slice(start + 1, end), lines[end].replace(/\$\$\s*$/, '')]
  return { html: formulaFigure(source.join('\n').replace(/^\n|\n$/g, '')), next: end + 1 }
}

const readComment: BlockReader = (lines, start) => {
  if (!/^<!--/.test(lines[start])) return
  let end = start
  while (end < lines.length && !/-->/.test(lines[end])) end++
  if (end === lines.length || !/-->\s*$/.test(lines[end])) return
  const text = lines
    .slice(start, end + 1)
    .join('\n')
    .replace(/^<!--/, '')
    .replace(/-->\s*$/, '')
    .trim()
  return { html: `<div class="cm">${text.split('\n').map(escapeHtml).join('<br>') || EMPTY}</div>`, next: end + 1 }
}

const countOf = (text: string, pattern: RegExp) => (text.match(pattern) || []).length

const readFold: BlockReader = (lines, start, notes) => {
  if (!/^<details[\s>]/i.test(lines[start])) return
  let end = start
  for (let depth = 0; end < lines.length; end++) {
    depth += countOf(lines[end], /<details[\s>]/gi) - countOf(lines[end], /<\/details>/gi)
    if (depth <= 0) break
  }
  const parts = lines
    .slice(start, end + 1)
    .join('\n')
    .match(/^<details([^>]*)>\s*(?:<summary>([\s\S]*?)<\/summary>)?([\s\S]*)<\/details>\s*$/i)
  if (end === lines.length || !parts) return
  const [, attributes, summary = '', body] = parts
  const title = inlineToHtml(summary.trim().replace(/\s*\n\s*/g, ' ')) || EMPTY
  const open = /\bopen\b/i.test(attributes) ? ' open data-open="1"' : ''
  const content = blocksToHtml(body.trim().split('\n'), 0, notes) || EMPTY_DOCUMENT
  return {
    html: `<details class="fold"${open}><summary>${title}</summary><div class="fbody">${content}</div></details>`,
    next: end + 1,
  }
}

const readFootnote: BlockReader = (lines, start, notes) => {
  const match = lines[start].match(FOOTNOTE)
  if (!match) return
  const text = [match[2]]
  let next = start + 1
  while (next < lines.length && /^(\t| {2,})\S/.test(lines[next])) text.push(lines[next++].trim())
  notes.push(`<p data-f="${escapeHtml(match[1])}">${text.map(inlineToHtml).join('<br>') || EMPTY}</p>`)
  return { html: '', next }
}

const readQuote: BlockReader = (lines, start) => {
  if (lines[start][0] !== '>') return
  const kind = calloutKind(lines[start].match(CALLOUT)?.[1] ?? '')
  let next = kind ? start + 1 : start
  const text: string[] = []
  while (next < lines.length && lines[next][0] === '>') text.push(inlineToHtml(lines[next++].replace(/^>\s?/, '')))
  return {
    html: `<blockquote${kind ? calloutAttributes(kind) : ''}><p>${text.join('<br>') || EMPTY}</p></blockquote>`,
    next,
  }
}

const cellsOf = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/([^\\]|^)\|$/, '$1')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'))

function alignmentOf(mark: string) {
  if (/^:-*:$/.test(mark)) return 'center'
  if (/-:$/.test(mark)) return 'right'
  return /^:-/.test(mark) ? 'left' : ''
}

const readTable: BlockReader = (lines, start) => {
  if (lines[start][0] !== '|' || !TABLE_SEPARATOR.test(lines[start + 1] || '')) return
  const header = cellsOf(lines[start])
  const alignments = cellsOf(lines[start + 1]).map(alignmentOf)
  const row = (cells: string[], tag: string) => {
    const content = header.map((_, i) => {
      const align = alignments[i] ? ` align="${alignments[i]}"` : ''
      return `<${tag}${align}>${inlineToHtml(cells[i] || '') || EMPTY}</${tag}>`
    })
    return `<tr>${content.join('')}</tr>`
  }
  let html = `<table><thead>${row(header, 'th')}</thead><tbody>`
  let next = start + 2
  while (next < lines.length && lines[next][0] === '|') html += row(cellsOf(lines[next++]), 'td')
  return { html: html + '</tbody></table>', next }
}

const listItem = (line: string) => {
  const [, indent, marker, text] = line.match(LIST_ITEM)!
  return { indent: indent.length, ordered: /\d/.test(marker), text }
}

function listToHtml(lines: string[]): string {
  const { indent, ordered } = listItem(lines[0])
  let hasTasks = false
  let html = ''
  let i = 0
  while (i < lines.length) {
    let { text } = listItem(lines[i++])
    const nested: string[] = []
    while (i < lines.length && listItem(lines[i]).indent > indent) nested.push(lines[i++])
    const task = text.match(/^\[([ xX])\]\s*(.*)$/)
    let box = ''
    if (task) {
      hasTasks = true
      text = task[2]
      const checked = task[1] === ' ' ? '' : ' checked'
      box = `<input type="checkbox" contenteditable="false" aria-label="${t('Concluído')}"${checked}>`
    }
    html += `<li>${box}${inlineToHtml(text) || EMPTY}${nested.length ? listToHtml(nested) : ''}</li>`
  }
  return ordered ? `<ol>${html}</ol>` : `<ul${hasTasks ? ' class="tasks"' : ''}>${html}</ul>`
}

const readList: BlockReader = (lines, start) => {
  if (!LIST_ITEM.test(lines[start])) return
  let next = start
  while (next < lines.length && LIST_ITEM.test(lines[next])) next++
  const items = lines.slice(start, next)
  const { indent } = listItem(items[0])
  // nenhum item fica à esquerda do primeiro
  const aligned = items.map((line) => (listItem(line).indent < indent ? ' '.repeat(indent) + line.trim() : line))
  return { html: listToHtml(aligned), next }
}

/** a linha começa outro bloco, então o parágrafo de cima termina nela */
const endsParagraph = (line: string) =>
  !line.trim() ||
  /^(#{1,6}\s|>|```|\||\$\$|<!--|<details[\s>])/i.test(line) ||
  [RULE, PAGE_BREAK, FOOTNOTE, LIST_ITEM, IMAGE].some((pattern) => pattern.test(line))

const readParagraph = (lines: string[], start: number): Block => {
  let next = start + 1
  while (next < lines.length && !endsParagraph(lines[next])) next++
  return { html: `<p>${lines.slice(start, next).map(inlineToHtml).join('<br>')}</p>`, next }
}

// a ordem conta: um bloco pode começar com a marca de outro
const READERS: BlockReader[] = [
  readFence,
  readImage,
  readHeading,
  readPageBreak,
  readRule,
  readFormula,
  readComment,
  readFold,
  readFootnote,
  readQuote,
  readTable,
  readList,
]

const EMPTY_DOCUMENT = '<p><br></p>'

function blocksToHtml(lines: string[], start: number, notes: string[]): string {
  let html = ''
  let i = start
  while (i < lines.length) {
    if (!lines[i].trim()) {
      i++
      continue
    }
    let block: Block | undefined
    for (const read of READERS) if ((block = read(lines, i, notes))) break
    block ??= readParagraph(lines, i)
    html += block.html
    i = block.next
  }
  return html
}

/** as propriedades entre "---" no começo do documento */
function readFrontMatter(lines: string[]): Block {
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  const content = lines.slice(1, end)
  if (end < 1 || !content.every((line) => !line.trim() || /^(\s|-|#|[\w-]+\s*:)/.test(line)))
    return { html: '', next: 0 }
  return { html: `<pre data-fm="1"><code>${escapeHtml(content.join('\n'))}\n</code></pre>`, next: end + 1 }
}

export function markdownToHtml(markdown: string): string {
  const lines = markdown.split('\n')
  const notes: string[] = []
  const frontMatter = readFrontMatter(lines)
  const html = frontMatter.html + blocksToHtml(lines, frontMatter.next, notes)
  return (html || EMPTY_DOCUMENT) + (notes.length ? `<section class="fns">${notes.join('')}</section>` : '')
}
