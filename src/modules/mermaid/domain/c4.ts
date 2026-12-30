// O vocabulário do C4 no Mermaid: as palavras, a ordem do que vai entre parênteses e o que cada uma aceita.
import { t } from '@/config/i18n'
import type { Diagram, Props } from '../types/mermaid.types'

/** objetos com tecnologia: contêineres e componentes */
const WITH_TECHNOLOGY = ['alias', 'label', 'techn', 'descr', 'sprite', 'tags', 'link']
const PLAIN = ['alias', 'label', 'descr', 'sprite', 'tags', 'link']
const DEPLOYMENT = ['alias', 'label', 'type', 'descr', 'sprite', 'tags', 'link']
const RELATION = ['from', 'to', 'label', 'techn', 'descr', 'sprite', 'tags', 'link']

const ELEMENT = /^(Person|(System|Container|Component)(Db|Queue)?)(_Ext)?$/
const SLOTS_OF_BOUNDARY: Record<string, string[]> = {
  Boundary: ['alias', 'label', 'type', 'tags', 'link'],
  Enterprise_Boundary: ['alias', 'label', 'tags', 'link'],
  System_Boundary: ['alias', 'label', 'tags', 'link'],
  Container_Boundary: ['alias', 'label', 'tags', 'link'],
  Deployment_Node: DEPLOYMENT,
  Node: DEPLOYMENT,
  Node_L: DEPLOYMENT,
  Node_R: DEPLOYMENT,
}
const IS_RELATION = /^(Rel|BiRel|RelIndex|Rel_(U|Up|D|Down|L|Left|R|Right|Back))$/

export const ELEMENT_STYLE = [
  'alias',
  'bgColor',
  'fontColor',
  'borderColor',
  'shadowing',
  'shape',
  'sprite',
  'techn',
  'legendText',
  'legendSprite',
]
export const RELATION_STYLE = ['from', 'to', 'textColor', 'lineColor', 'offsetX', 'offsetY']

export const isBoundary = (keyword: string) => Object.hasOwn(SLOTS_OF_BOUNDARY, keyword)
export const isElement = (keyword: string) => ELEMENT.test(keyword)
export const isRelation = (keyword: string) => IS_RELATION.test(keyword)

/** o nome de cada valor entre parênteses, na ordem em que o Mermaid os lê */
export function slotsOf(keyword: string): string[] {
  if (keyword === 'RelIndex') return ['order', ...RELATION]
  if (isRelation(keyword)) return RELATION
  if (isBoundary(keyword)) return SLOTS_OF_BOUNDARY[keyword]
  return /^Cont|^Comp/.test(keyword) ? WITH_TECHNOLOGY : PLAIN
}

// ---- as partes de uma palavra, como ContainerDb_Ext

export type C4Level = 'Person' | 'System' | 'Container' | 'Component'
export type C4Form = '' | 'Db' | 'Queue'

export interface C4Shape {
  level: C4Level
  form: C4Form
  isExternal: boolean
}

export function partsOf(shape: string): C4Shape {
  const [, , level = 'Person', form = '', external] = shape.match(ELEMENT) ?? []
  return { level: level as C4Level, form: form as C4Form, isExternal: !!external }
}

export const shapeFrom = ({ level, form, isExternal }: C4Shape) => level + form + (isExternal ? '_Ext' : '')

export const isExternal = (shape: string) => shape.endsWith('_Ext')

/** a palavra diz com o que o objeto é feito, ou o tipo do grupo */
export const hasTechnology = (keyword: string) => /techn|type/.test(slotsOf(keyword).join())
export const hasDescription = (keyword: string) => slotsOf(keyword).includes('descr')

// ---- o que vai entre parênteses

export interface C4Argument {
  /** o nome em $nome="valor" */
  name: string
  value: string
  /** onde o valor começa no texto lido */
  at: number
}

export interface C4Statement {
  keyword: string
  args: C4Argument[]
  /** o que sobra na linha depois do parêntese */
  rest: string
}

const ARGUMENT = /^(\s*(?:\$([\w-]+)\s*=\s*)?)(?:"([^"]*)"|([^",()]*))\s*/

/** lê Palavra(a, "b", $c="d"); null se não for uma instrução completa */
export function readStatement(text: string): C4Statement | null {
  const open = text.match(/^([A-Za-z_]\w*)\s*\(/)
  if (!open) return null
  const args: C4Argument[] = []
  for (let at = open[0].length; ;) {
    const [whole, before, name = '', quoted, bare = ''] = text.slice(at).match(ARGUMENT)!
    const start = at + before.length
    args.push(quoted === undefined ? { name, value: bare.trim(), at: start } : { name, value: quoted, at: start + 1 })
    at += whole.length + 1
    const separator = text[at - 1]
    if (separator === ')') return { keyword: open[1], args, rest: text.slice(at).trim() }
    if (separator !== ',') return null
  }
}

/** os que têm nome também ocupam um lugar na ordem */
const keyOf = ({ name }: C4Argument, i: number, slots: string[]) => name || slots[i]

/** cada valor com o nome que tem no Mermaid */
export function namedValues(args: C4Argument[], slots: string[]): Props {
  const values: Props = {}
  args.forEach((arg, i) => {
    const key = keyOf(arg, i, slots)
    if (key) values[key] = arg.value
  })
  return values
}

/** troca o endereço de cada objeto, grupo e ligação pelo que `update` devolve */
export function rewriteC4Links(source: string, update: (url: string) => string) {
  const rewriteLine = (line: string) => {
    if (NOT_EDITED.test(line.trim())) return line
    let out = ''
    let done = 0
    for (const { index } of line.matchAll(/\b[A-Z]\w*(?=\s*\()/g)) {
      const statement = index >= done && readStatement(line.slice(index))
      if (!statement) continue
      const slots = slotsOf(statement.keyword)
      const link = statement.args.find((arg, i) => keyOf(arg, i, slots) === 'link' && arg.value)
      if (link) {
        out += line.slice(done, index + link.at) + update(link.value)
        done = index + link.at + link.value.length
      }
      // o que está entre os parênteses já foi visto: um texto pode citar outra instrução
      const end = line.length - statement.rest.length
      if (end > done) out += line.slice(done, end)
      done = Math.max(done, end)
    }
    return out + line.slice(done)
  }
  return source.split('\n').map(rewriteLine).join('\n')
}

/** o que vale até o fim da linha e o editor não muda */
export const NOT_EDITED = /^(%%|title\s|accTitle\b|accDescr|direction\b)/

export const C4_HEADERS = ['C4Context', 'C4Container', 'C4Component', 'C4Dynamic', 'C4Deployment'] as const
export type C4Header = (typeof C4_HEADERS)[number]

export const headerOf = (diagram: Diagram) => diagram.header.match(/^\w+/)![0] as C4Header

export const C4_LEVELS: { header: C4Header; name: string; hint: string }[] = [
  { header: 'C4Context', name: t('Contexto'), hint: t('Pessoas e sistemas') },
  { header: 'C4Container', name: t('Contêineres'), hint: t('Aplicativos e bancos de um sistema') },
  { header: 'C4Component', name: t('Componentes'), hint: t('As partes de um contêiner') },
  { header: 'C4Dynamic', name: t('Dinâmico'), hint: t('Um processo, passo a passo') },
  { header: 'C4Deployment', name: t('Implantação'), hint: t('Onde cada parte roda') },
]
