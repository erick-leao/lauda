import { escapeHtml } from '@/utils/text'
import { safeUrl } from '@/utils/url'
import { hiddenComment } from './comments'
import { footnoteRef } from './fragments'

const HTML_TAGS = /&lt;(mark|sub|sup|kbd|ins|u|b|strong|i|em|s|del|small)&gt;((?:(?!&lt;\1&gt;).)*?)&lt;\/\1&gt;/gi

/** o texto de um parágrafo, com negrito, links, código, fórmulas e notas */
export function inlineToHtml(text: string): string {
  // o que já está pronto sai do texto e volta no fim, para as próximas trocas não mexerem nele
  const ready: string[] = []
  const keep = (html: string) => `\u0001${ready.push(html) - 1}\u0002`

  let html = escapeHtml(text)
    .replace(/`([^`]+)`|&lt;!--[\s\S]*?--&gt;/g, (found, code) =>
      keep(code ? `<code>${code}</code>` : hiddenComment('span', found)),
    )
    .replace(/(?<![\p{L}\p{N}\\$])\$(?=[^\s$])([^$]*?[^\s$\\])\$(?![\p{L}\p{N}$])/gu, (_, formula) =>
      keep(`<span class="fx" contenteditable="false" data-src="${formula}"></span>`),
    )
    .replace(/&lt;br\s*\/?&gt;/gi, () => keep('<br data-h="br">'))
    .replace(/\[\^([^\]\s]+)\]/g, (_, id) => keep(footnoteRef(id)))
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => keep(`<img data-src="${url}" alt="${alt}">`))
    .replace(
      /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_, name, label) => keep(`<a data-w="${name}" href="${encodeURI(name)}.md">`) + (label || name) + keep('</a>'),
    )
    .replace(/\[([^\]]+)\]\((&lt;.+?&gt;|[^)\s]+)\)/g, (_, label, url) => {
      const address = url.startsWith('&lt;') ? encodeURI(url.slice(4, -4)) : url
      return keep(`<a href="${safeUrl(address)}">`) + label + keep('</a>')
    })
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/==(?=[^\s=])(.+?)==/g, '<mark data-m="1">$1</mark>')

  // uma etiqueta dentro da outra: até quatro níveis
  for (let level = 0, before; level < 4 && before !== html; level++) {
    before = html
    html = html.replace(HTML_TAGS, (_, name, content) => {
      const tag = name.toLowerCase()
      return `<${tag} data-h="${tag}">${content}</${tag}>`
    })
  }
  return html.replace(/\u0001(\d+)\u0002/g, (_, i) => ready[i])
}
