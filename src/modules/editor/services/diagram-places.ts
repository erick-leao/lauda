// Em que parte do documento está cada diagrama, para ir de um a outro pelos links dos objetos.
import { headingsOf } from '@/modules/markdown'
import { slug } from '@/utils/text'
import { diagramFencesOf } from './source-fences'

/** o título da parte em que está cada diagrama */
export function diagramHeadingsOf(content: string): (string | undefined)[] {
  const headings = headingsOf(content)
  return diagramFencesOf(content).map(({ from }) => headings.findLast(({ line }) => line < from)?.text)
}

/** o primeiro diagrama do lugar que um link aponta: uma parte do documento ou ele todo; -1 se não há */
export function diagramAt(content: string, anchor?: string) {
  const fences = diagramFencesOf(content)
  if (!anchor) return fences.length ? 0 : -1
  const headings = headingsOf(content)
  const start = headings.findIndex(({ text }) => slug(text) === slug(anchor))
  if (start < 0) return -1
  const { line, level } = headings[start]
  const end = headings.slice(start + 1).find((heading) => heading.level <= level)?.line ?? Infinity
  return fences.findIndex(({ from }) => from > line && from < end)
}

/** põe no fim do documento uma parte com o diagrama; url é o endereço dela */
export function appendDiagram(content: string, title: string, source: string) {
  const used = new Set(headingsOf(content).map(({ text }) => slug(text)))
  const addressOf = (heading: string) => slug(headingsOf('## ' + heading)[0].text)
  let name = title
  for (let n = 2; used.has(addressOf(name)); n++) name = `${title} ${n}`
  const [ending] = content.match(/\n*$/)!
  const gap = content.trim() ? '\n'.repeat(Math.max(0, 2 - ending.length)) : ''
  return {
    content: `${content}${gap}## ${name}\n\n\`\`\`mermaid\n${source.trimEnd()}\n\`\`\`\n`,
    url: '#' + addressOf(name),
  }
}
