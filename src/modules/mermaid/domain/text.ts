import type { Props } from '../types/mermaid.types'

/** o nome de um objeto do fluxograma */
export const IDENTIFIER = '[\\p{L}\\p{N}_]+(?:[-.](?![-.>=])[\\p{L}\\p{N}_]+)*'

export const unescapeText = (text: string) => text.replace(/#quot;/g, '"').replace(/<br\s*\/?>/gi, '\n')

export const quote = (text: string) => '"' + text.replace(/"/g, '#quot;').replace(/\n/g, '<br/>') + '"'

export const unquote = (text: string) => text.replace(/^"|"$/g, '')

/** o Mermaid lê este texto sem aspas */
const isPlain = (text: string) =>
  /^[\p{L}\p{N}][\p{L}\p{N} .,!?'-]*$/u.test(text) && !/\bend\b/.test(text) && !/^[ox]\b/.test(text)

export const quoteIfNeeded = (text: string) => (isPlain(text) ? text : quote(text || ' '))

export const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// propriedades no formato @{ chave: valor }
export const PROPS = '@\\{((?:"[^"]*"|\'[^\']*\'|[^"\'}])*)\\}'

export function readProps(text: string): Props {
  const props: Props = {}
  for (const match of text.matchAll(/([\w-]+)\s*:\s*(?:"([^"]*)"|'([^']*)'|([^,]*))/g))
    props[match[1]] = match[2] ?? match[3] ?? match[4].trim()
  return props
}

export function writeProps(props: Props) {
  const needsQuotes = (key: string, value: string) => !/^[\w-]+(\.\d+)?$/.test(value) || /^(label|img|icon)$/.test(key)
  const pairs = Object.entries(props).map(
    ([key, value]) => `${key}: ${needsQuotes(key, value) ? quote(String(value)) : value}`,
  )
  return `@{ ${pairs.join(', ')} }`
}

export const hasProps = (props?: Props): props is Props => !!props && Object.keys(props).length > 0
