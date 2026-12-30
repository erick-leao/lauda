import {
  C4_OPTIONS,
  FLOW_SHAPES,
  headerOf,
  SHAPE_OPTIONS,
  START_ID,
  TEXTLESS_SHAPES,
  type Diagram,
  type EditableKind,
  type KindId,
  type ShapeOption,
} from '@/modules/mermaid'
import { t } from '@/config/i18n'
import { ACTION_ICONS } from './icons'

/** o começo e o fim de um diagrama de estados: não têm nome nem se repetem */
export const isTerminal = (id: string) => id.startsWith('[*]')

/** os objetos podem ser juntados em grupos e escolhidos vários de uma vez */
export const hasGroups = (kind: KindId) => kind === 'flow' || kind === 'c4'

/** a lista de objetos; no C4 ela muda com o nível do diagrama */
export const shapesFor = (kind: EditableKind, diagram: Diagram | null) =>
  kind === 'c4' && diagram?.kind === 'c4' ? C4_OPTIONS[headerOf(diagram)] : SHAPE_OPTIONS[kind]

/** o que se pode criar, solto ou a partir de outro objeto */
export function newNodeOptions(kind: EditableKind, diagram: Diagram | null, from?: string, hasStart = false) {
  const options = shapesFor(kind, diagram)
  if (kind !== 'state') return options
  return options.filter(({ id }) => {
    if (from && isTerminal(from) && /start|end/.test(id)) return false
    return id !== 'start' || !hasStart || !!from
  })
}

export const hasStart = (boxes: Record<string, unknown>) => START_ID in boxes

/** no C4, um objeto de fora é o mesmo tipo com outro final */
export const withoutExternal = (shape: string) => shape.replace(/_Ext$/, '')

/** o nome e o ícone do formato de um objeto */
export function shapeOf(kind: EditableKind, shape: string): ShapeOption {
  if (kind === 'flow') {
    const known = FLOW_SHAPES[shape]
    if (known) return { id: shape, name: known.name, icon: known.icon }
    return shape === 'img'
      ? { id: shape, name: t('Imagem'), icon: ACTION_ICONS.image }
      : { id: shape, name: t('Ícone'), icon: ACTION_ICONS.star }
  }
  return (
    SHAPE_OPTIONS[kind].find((option) => option.id === withoutExternal(shape)) ?? {
      id: shape,
      name: t('Forma'),
      icon: ACTION_ICONS.shape,
    }
  )
}

/** um objeto novo abre com o texto em edição, a menos que o formato não mostre texto */
export const startsWithText = (shape: string) => !/start|end|choice/.test(shape) && !TEXTLESS_SHAPES.has(shape)

export function canEditText(diagram: Diagram, id: string) {
  if (diagram.groups.has(id)) return true
  const node = diagram.nodes.get(id)
  return !isTerminal(id) && !(diagram.kind === 'flow' && node && TEXTLESS_SHAPES.has(node.shape))
}

/** Tab cria um objeto ao lado: em geral do mesmo formato, mas não duas decisões seguidas */
export function shapeAfter(kind: EditableKind, shape = 'rect') {
  if (kind === 'mind') return 'none'
  if (TEXTLESS_SHAPES.has(shape)) return 'rect'
  if (/start|end|choice/.test(shape)) return 'state'
  if (kind === 'c4') return shape.startsWith('Person') ? 'System' : withoutExternal(shape)
  return /diamond|stadium/.test(shape) ? 'rect' : shape
}

/** os campos de uma classe ou entidade, um por linha */
export function membersFrom(text: string, kind: KindId) {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && line !== '}')
  if (kind !== 'er') return lines
  // cada campo de uma entidade precisa de um tipo antes do nome
  return lines.map((line) => {
    const words = line.replace(/[^\p{L}\p{N}_\s"(),-]/gu, '').split(/\s+/)
    return words.length < 2 ? `${t('texto')} ${words[0]}` : words.join(' ')
  })
}
