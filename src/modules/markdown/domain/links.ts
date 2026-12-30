import { diagramLinksOf } from '@/modules/mermaid'
import type { DocumentLink, Heading } from '../types/markdown.types'
import { withoutComments } from './comments'

/** o texto sem as marcas do Markdown */
export const plainText = (markdown: string) =>
  markdown
    .replace(/<!--[\s\S]*?-->|<\/?[a-z][^>\n]*>|\[\^[^\]\s]+\]:?/gi, '')
    .replace(/!?\[\[?([^\]|]+)(?:\|([^\]]+))?\]\]?(\([^)]+\))?/g, (_, name, label) => label || name)
    .replace(/[*`~]/g, '')

/** os títulos de nível 1 a 3 */
export function headingsOf(markdown: string): Heading[] {
  const headings: Heading[] = []
  let inFence = false
  const lines = withoutComments(markdown).split('\n')
  lines.forEach((content, line) => {
    if (/^```/.test(content)) inFence = !inFence
    const match = !inFence && content.match(/^(#{1,3})\s+(.+)$/)
    if (match) headings.push({ level: match[1].length, text: plainText(match[2]), line })
  })
  return headings
}

/** [[nome]] ou [texto](endereço); com "!" na frente é uma imagem */
export const LINK = /(!?)\[\[([^\]|]+)(?:\|[^\]]+)?\]\]|(!?)\[[^\]]*\]\(([^)\s]+)\)/g

const isInFolder = (url: string) => !/^[a-z]+:/i.test(url)

/** os links do documento para outros documentos, no texto e nos diagramas */
export function documentLinksOf(markdown: string): DocumentLink[] {
  const text = withoutComments(markdown)
  const withoutCode = text.replace(/```[\s\S]*?(```|$)/g, '').replace(/`[^`\n]+`/g, '')
  const links: DocumentLink[] = []
  for (const [, wikiImage, wiki, image, url] of withoutCode.matchAll(LINK)) {
    if (wikiImage || image) continue
    if (wiki) links.push({ wiki })
    else if (isInFolder(url)) links.push({ url })
  }
  const diagrams = [...text.matchAll(/^```[ \t]*mermaid[ \t]*\n([\s\S]*?)^```/gm)]
  const inDiagrams = diagrams.flatMap(([, source]) => diagramLinksOf(source)).filter((url) => url && isInFolder(url))
  return [...links, ...inDiagrams.map((url) => ({ url }))]
}
