import { headingsOf, plainText, TABLE_SEPARATOR } from '@/modules/markdown'
import type { TextDocument } from '@/modules/workspace'

export interface SearchHit {
  title: string
  detail: string
  path: string
  /** o título onde o trecho está; null quando o achado é o próprio documento */
  line: number | null
}

export interface SearchNames {
  nameOf: (path: string) => string
  /** onde o documento fica, como a pessoa lê */
  whereOf: (path: string) => string
}

const SHOWN = 9
/** depois disso os documentos só são procurados pelo nome */
const ENOUGH = 40

/** a linha sem as marcas do Markdown */
const readableLine = (line: string) =>
  plainText(line)
    .replace(/^(#+|>|[-*+](\s\[.\])?|\d+\.)\s*/, '')
    .replace(/^\|\s*|\s*\|$/g, '')
    .replace(/\s*\|\s*/g, ', ')

function* findInText(document: TextDocument, query: string, name: string, isNameHit: boolean): Generator<SearchHit> {
  const headings = headingsOf(document.content)
  let isInFence = false
  for (const [index, line] of document.content.split('\n').entries()) {
    if (/^```/.test(line)) isInFence = !isInFence
    if (isInFence || TABLE_SEPARATOR.test(line) || !line.toLowerCase().includes(query)) continue
    const text = readableLine(line)
    // o título do documento já apareceu como o próprio documento
    if (!text.toLowerCase().includes(query) || (index === 0 && isNameHit)) continue
    const heading = headings.filter((h) => h.line <= index).pop()
    const isUnderHeading = heading && heading.line !== index && heading.level > 1
    yield {
      title: text,
      detail: name + (isUnderHeading ? ', ' + heading.text : ''),
      path: document.path,
      line: heading ? heading.line : null,
    }
  }
}

export function search(documents: TextDocument[], typed: string, { nameOf, whereOf }: SearchNames): SearchHit[] {
  const query = typed.trim().toLowerCase()
  const hits: SearchHit[] = []
  for (const document of documents) {
    const name = nameOf(document.path)
    const isNameHit = document.path.toLowerCase().includes(query)
    if (isNameHit) hits.push({ title: name, detail: whereOf(document.path), path: document.path, line: null })
    if (query && hits.length <= ENOUGH) hits.push(...findInText(document, query, name, isNameHit))
  }
  return hits.slice(0, SHOWN)
}
