// Troca os endereços escritos num documento sem mexer em mais nada dele: nem no texto, nem em códigos e comentários.
import { rewriteDiagramLinks } from '@/modules/mermaid'

export interface LinkUpdates {
  /** o endereço de um link ou de uma imagem; devolve o novo, ou o mesmo */
  url: (url: string) => string
  /** o que vai no lugar de [[nome]] ou [[nome|texto]]; null deixa como está */
  wiki: (name: string, label?: string) => string | null
}

const anyOf = (...patterns: RegExp[]) => patterns.map(({ source }) => source).join('|')

const CODE = anyOf(
  // um bloco sem fim vai até o fim do documento, como no modo Visual
  /^```[^\n]*(?:\n[\s\S]*?)?(?:^```|(?![\s\S]))/,
  // recuados ou com ~~~ o Lauda ainda não mostra como código, mas são
  /^[ \t>]*(?<fence>`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t>]*\k<fence>/,
  /`[^`\n]+`/,
  /<!--[\s\S]*?-->/,
)

const LINKS = anyOf(
  // [[nome]] e [[nome|texto]]; dentro de uma tabela a barra vem como \|
  /(?<!!)\[\[(?<name>[^\]|\\]+)(?:\\?\|(?<label>[^\]]+))?\]\]/,
  // [texto](endereço) e ![imagem](endereço), com ou sem "título"
  /\]\((?<inline><[^>\n]+>|[^)\s]+)(?=(?:\s+"[^"\n]*")?\))/,
  // [nome]: endereço
  /^ {0,3}\[(?!\^)[^\]\n]+\]:[ \t]+(?<reference><[^>\n]+>|\S+)/,
  // <a href="endereço"> e <img src="endereço">
  /<(?:a|img)\b[^>\n]*?\s(?:href|src)="(?<html>[^"\n]+)(?=")/,
)

const PARTS = new RegExp(`(?<code>${CODE})|${LINKS}`, 'gim')

export function rewriteLinks(markdown: string, { url: update, wiki }: LinkUpdates): string {
  return markdown.replace(PARTS, (found: string, ...rest) => {
    const { code, name, label, inline, reference, html } = rest.at(-1) as Record<string, string | undefined>
    if (code) return /^```[ \t]*mermaid[ \t]*\n/.test(found) ? rewriteDiagramLinks(found, update) : found
    if (name) {
      const next = wiki(name, label)
      // na tabela, a barra continua como \|
      return next === null ? found : found.includes('\\|') ? next.replace('|', '\\|') : next
    }
    const address = inline ?? reference ?? html!
    const next = address.startsWith('<') ? `<${update(address.slice(1, -1))}>` : update(address)
    return found.slice(0, found.length - address.length) + next
  })
}
