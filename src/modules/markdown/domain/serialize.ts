// Do HTML do modo Visual para Markdown. parse.ts faz o caminho de ida.
import { PAGE_BREAK_MARKDOWN } from './patterns'

/** as marcas ficam encostadas no texto: "** negrito **" não é negrito */
function wrap(text: string, mark: string) {
  const [, before, content, after] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!
  return content ? before + mark + content + mark + after : text
}

const hasClass = (node: HTMLElement, name: string) => new RegExp(`\\b${name}\\b`).test(node.className)

const IGNORED_INLINE = /^(UL|OL|LI|INPUT|FIGURE|BUTTON|SECTION|DETAILS)$/

function elementToInline(node: HTMLElement): string {
  const tag = node.nodeName
  const { h: htmlTag, src, f: note, w: wiki, m: equals } = node.dataset ?? {}
  if (tag === 'BR') return htmlTag ? '<br>' : '\n'
  if (IGNORED_INLINE.test(tag)) return ''
  if (hasClass(node, 'cm')) return src ?? ''
  if (hasClass(node, 'fx')) return src ? `$${src}$` : ''
  if (hasClass(node, 'fnr')) return `[^${note}]`
  if (tag === 'IMG') return src ? `![${(node as HTMLImageElement).alt}](${src})` : ''
  if (tag === 'CODE') return node.textContent ? '`' + node.textContent + '`' : ''

  const text = inlineOf(node)
  if (!text) return ''
  if (htmlTag) return `<${htmlTag}>${text}</${htmlTag}>`
  switch (tag) {
    case 'MARK':
      return equals ? wrap(text, '==') : `<mark>${text}</mark>`
    case 'SUB':
    case 'SUP':
    case 'KBD':
      return `<${tag.toLowerCase()}>${text}</${tag.toLowerCase()}>`
    case 'U':
    case 'INS':
      return `<ins>${text}</ins>`
    case 'B':
    case 'STRONG':
      return wrap(text, '**')
    case 'I':
    case 'EM':
      return wrap(text, '*')
    case 'S':
    case 'STRIKE':
    case 'DEL':
      return wrap(text, '~~')
    case 'A':
      if (wiki) return `[[${wiki}${text === wiki ? '' : '|' + text}]]`
      return `[${text}](${node.getAttribute('href')})`
    default:
      return text
  }
}

const inlineOf = (node: Node): string =>
  [...node.childNodes]
    .map((child) =>
      child.nodeType === 3
        ? child.nodeValue!.replace(/\u00a0/g, ' ').replace(/\n/g, ' ')
        : elementToInline(child as HTMLElement),
    )
    .join('')

const textOf = (node: Node) => inlineOf(node).trim()
const lineOf = (node: Node) => textOf(node).replace(/\n/g, ' ')

const isList = (node: Element) => node.nodeName === 'UL' || node.nodeName === 'OL'

// Ao editar, o navegador às vezes põe uma lista dentro de um <span> e um item direto dentro de outro: nada disso some.

/** os itens de uma lista, na ordem; uma lista direto dentro da outra também conta */
function itemsOf(parent: Element): Element[] {
  return [...parent.children].flatMap((child) => {
    if (child.nodeName === 'LI') return [child, ...itemsOf(child).filter((item) => item.nodeName === 'LI')]
    if (isList(child)) return [child]
    if (child.querySelector('li')) return itemsOf(child)
    return parent.nodeName !== 'LI' && child.textContent!.trim() ? [child] : []
  })
}

const listsInside = (item: Element) =>
  [...item.querySelectorAll('ul,ol')].filter((list) => list.parentElement!.closest('ul,ol,li') === item)

function listToMarkdown(list: Element, depth: number): string {
  return itemsOf(list)
    .map((item, i) => {
      if (isList(item)) return listToMarkdown(item, depth + 1)
      let marker = '- '
      if (list.nodeName === 'OL') marker = `${i + 1}. `
      else if (list.className === 'tasks')
        marker += item.querySelector<HTMLInputElement>(':scope>input')?.checked ? '[x] ' : '[ ] '
      const nested = listsInside(item).map((child) => '\n' + listToMarkdown(child, depth + 1))
      return '  '.repeat(depth) + marker + lineOf(item) + nested.join('')
    })
    .join('\n')
}

function notesToMarkdown(section: HTMLElement) {
  return ([...section.children] as HTMLElement[])
    .filter((note) => note.dataset.f)
    .map((note) => `[^${note.dataset.f}]: ${textOf(note).split('\n').join('\n    ')}`)
    .join('\n')
}

function foldToMarkdown(fold: HTMLElement) {
  const summary = fold.querySelector(':scope>summary')
  const body = fold.querySelector(':scope>.fbody')
  const content = body ? blocksOf(body).join('\n\n') : ''
  return (
    `<details${fold.dataset.open ? ' open' : ''}>\n<summary>${summary ? lineOf(summary) : ''}</summary>\n\n` +
    `${content ? content + '\n\n' : ''}</details>`
  )
}

function formulaToMarkdown(figure: HTMLElement) {
  const source = figure.dataset.src!.trim()
  const form = figure.dataset.w
  if (!source) return ''
  if (form === 'math') return '```math\n' + source + '\n```'
  return form === 'one' && !source.includes('\n') ? `$$${source}$$` : `$$\n${source}\n$$`
}

function figureToMarkdown(figure: HTMLElement) {
  if (hasClass(figure, 'fx')) return formulaToMarkdown(figure)
  if (figure.className.startsWith('mm')) return '```mermaid\n' + figure.dataset.src + '\n```'
  const caption = figure.querySelector('figcaption')?.textContent ?? ''
  return `![${caption.replace(/[\[\]\n]/g, ' ').trim()}](${figure.dataset.src})`
}

function quoteText(quote: HTMLElement) {
  if (quote.querySelector('ul,ol')) return blocksOf(quote).join('\n\n')
  if (![...quote.children].some((child) => /^(P|DIV)$/.test(child.nodeName))) return textOf(quote)
  return [...quote.childNodes].map((child) => (child.nodeType === 3 ? child.nodeValue : textOf(child))).join('\n')
}

function quoteToMarkdown(quote: HTMLElement) {
  const callout = quote.dataset.c ? `> [!${quote.dataset.c}]\n` : ''
  return (
    callout +
    quoteText(quote)
      .trim()
      .split('\n')
      .map((line) => '> ' + line)
      .join('\n')
  )
}

function codeToMarkdown(pre: HTMLElement) {
  const copy = pre.cloneNode(true) as HTMLElement
  copy.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
  const code = copy.textContent!.replace(/\n$/, '')
  return pre.dataset.fm ? `---\n${code}\n---` : '```' + (pre.dataset.lang || '') + '\n' + code + '\n```'
}

const SEPARATORS: Record<string, string> = { center: ':---:', right: '---:', left: ':---' }

function tableToMarkdown(table: HTMLTableElement) {
  const line = (cells: string[]) => `| ${cells.join(' | ')} |`
  const rows = [...table.rows].map((row) => line([...row.cells].map((cell) => lineOf(cell).replace(/\|/g, '\\|'))))
  const header = [...table.rows[0].cells]
  rows.splice(1, 0, line(header.map((cell) => SEPARATORS[cell.getAttribute('align') ?? ''] || '---')))
  return rows.join('\n')
}

const BLOCKS_INSIDE = 'ul,ol,table,pre,figure,blockquote,h1,h2,h3,h4,h5,h6,hr,details'

/** o Markdown de um bloco; undefined quando o elemento não é um bloco conhecido */
function blockToMarkdown(node: HTMLElement): string | undefined {
  const tag = node.nodeName
  if (/^H[1-6]$/.test(tag)) return '#'.repeat(+tag[1]) + ' ' + lineOf(node)
  if (tag === 'DIV' && hasClass(node, 'cm')) return node.dataset.src
  switch (tag) {
    case 'UL':
    case 'OL':
      return listToMarkdown(node, 0)
    case 'SECTION':
      return notesToMarkdown(node)
    case 'DETAILS':
      return foldToMarkdown(node)
    case 'FIGURE':
      return figureToMarkdown(node)
    case 'BLOCKQUOTE':
      return quoteToMarkdown(node)
    case 'PRE':
      return codeToMarkdown(node)
    case 'HR':
      return node.dataset.src || (node.className === 'pb' ? PAGE_BREAK_MARKDOWN : '---')
    case 'TABLE':
      return tableToMarkdown(node as HTMLTableElement)
    case 'P':
      return node.querySelector(BLOCKS_INSIDE) ? undefined : textOf(node)
    default:
      return undefined
  }
}

/** um elemento que só guarda blocos: o que vale é o que está dentro */
const isWrapper = (node: Node) =>
  /^(DIV|P)$/.test(node.nodeName) || (node instanceof Element && !!node.querySelector(BLOCKS_INSIDE + ',p'))

function blocksOf(root: Node): string[] {
  const blocks: string[] = []
  const walk = (parent: Node) => {
    // texto solto entre dois blocos vira um parágrafo
    let loose = ''
    const flush = () => {
      if (loose.trim()) blocks.push(loose.trim())
      loose = ''
    }
    for (const child of parent.childNodes) {
      const block = child.nodeType === 1 ? blockToMarkdown(child as HTMLElement) : undefined
      if (block !== undefined) {
        flush()
        if (block) blocks.push(block)
      } else if (isWrapper(child)) {
        flush()
        walk(child)
      } else {
        const box = document.createElement('i')
        box.append(child.cloneNode(true))
        loose += inlineOf(box)
      }
    }
    flush()
  }
  walk(root)
  return blocks
}

export const htmlToMarkdown = (root: Node) => blocksOf(root).join('\n\n') + '\n'
