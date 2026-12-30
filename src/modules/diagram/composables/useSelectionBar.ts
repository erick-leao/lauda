// A barra que aparece junto do que está escolhido.
import { computed } from 'vue'
import { shortcutLabel } from '@/config/platform'
import { t } from '@/config/i18n'
import { edgeColorOf, hasTechnology, SHAPE_OPTIONS, TEXTLESS_SHAPES, type EdgeItem } from '@/modules/mermaid'
import { clamp } from '@/utils/text'
import { ACTION_ICONS } from '../services/icons'
import { hasGroups, isTerminal, shapeOf } from '../services/node-options'
import {
  ANIMATIONS,
  C4_BOUNDARIES,
  C4_RELATIONS,
  CARDINALITIES,
  DIRECTIONS,
  ENDS,
  isRelation,
  LINES,
  MESSAGES,
  RELATIONS,
  swatchOf,
} from '../services/options'
import type { BarItem, PanelType } from '../types/diagram-editor.types'
import type { Creation } from './useCreation'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { EditorState, Rect } from './useEditorState'
import type { Positions } from './usePositions'
import { animationOf, type SelectionActions } from './useSelectionActions'
import type { TextEditing } from './useTextEditing'
import type { ViewportControls } from './useViewport'

const BAR_HEIGHT = 48
/** a distância até a borda da janela */
const MARGIN = 8

interface Parts {
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  editing: TextEditing
  positions: Positions
  creation: Creation
  actions: SelectionActions
}

/** os painéis que se abrem da barra */
type MenuPanel = Exclude<PanelType, 'new'>

export type SelectionBar = ReturnType<typeof useSelectionBar>

/** a largura da barra antes de ela ir para a tela */
const widthOf = (items: BarItem[]) =>
  items.reduce((total, { text, panel }) => {
    if (text) return total + 60 + text.length * 7.5
    return total + (panel ? 53 : 40)
  }, 12)

export function useSelectionBar({ drawing, viewport, state, editing, positions, creation, actions }: Parts) {
  const { selection, selectedIds, panel } = state
  const { kind } = creation

  /** um botão que abre e fecha um painel */
  function menu(item: Omit<BarItem, 'run' | 'panel'> & { panel: MenuPanel }): BarItem {
    const isOpen = panel.value?.type === item.panel
    return {
      ...item,
      isOn: isOpen || item.isOn,
      run() {
        state.panel.value = isOpen ? null : { type: item.panel }
      },
    }
  }

  const colorMenu = (label: string) => menu({ panel: 'color', label, swatch: swatchOf(actions.fill.value) })
  /** o link e, se já houver um, o botão que o abre */
  function linkItems(): BarItem[] {
    const isC4 = kind.value === 'c4'
    const items = [
      menu({
        panel: 'link',
        label: isC4 ? t('Link') : t('Dica e link'),
        icon: ACTION_ICONS.link,
        isOn: !!actions.click.value,
      }),
    ]
    if (!actions.link.value) return items
    return [...items, { label: t('Abrir o link'), icon: ACTION_ICONS.open, run: actions.openLink }]
  }
  /** C4: o nome, a tecnologia e a descrição */
  const detailsMenu = () =>
    menu({
      panel: 'details',
      label: t('Conteúdo'),
      icon: ACTION_ICONS.fields,
      text: viewport.isRoomy.value ? t('Conteúdo') : '',
    })
  const removeItem = (label: string): BarItem => ({
    label,
    icon: ACTION_ICONS.remove,
    isDanger: true,
    run: actions.remove,
  })

  function itemsOfMany(): BarItem[] {
    const { length } = selectedIds.value
    return [
      {
        label: t('Agrupar ({0})', shortcutLabel('G')),
        icon: ACTION_ICONS.group,
        text: t('Agrupar {0}', length),
        run: () => creation.createGroup(),
      },
      colorMenu(t('Cor')),
      removeItem(t('Excluir os objetos')),
    ]
  }

  function itemsOfBoundary(id: string): BarItem[] {
    const { shape = '' } = actions.group.value!
    const type = C4_BOUNDARIES.find(({ value }) => value === shape) ?? C4_BOUNDARIES.at(-1)!
    return [
      menu({ panel: 'boundary', label: t('Tipo do grupo: {0}', type.name), icon: type.icon, text: type.name }),
      hasTechnology(shape)
        ? detailsMenu()
        : { label: t('Mudar o nome do grupo'), icon: ACTION_ICONS.text, run: () => actions.editText() },
      menu({ panel: 'inside', label: t('Criar um objeto dentro do grupo'), icon: ACTION_ICONS.plus }),
      colorMenu(t('Cor do grupo')),
      ...linkItems(),
      ...itemsOfRow(id),
      { label: t('Desagrupar e manter os objetos'), icon: ACTION_ICONS.ungroup, run: () => actions.ungroup(id) },
      removeItem(t('Excluir o grupo e o conteúdo')),
    ]
  }

  /** C4: a ordem em que o Mermaid arruma objetos e grupos */
  const itemsOfRow = (id: string): BarItem[] =>
    positions.mode.value === 'auto'
      ? [
          { label: t('Mover para antes'), icon: ACTION_ICONS.left, run: () => actions.moveInRow(id, -1) },
          { label: t('Mover para depois'), icon: ACTION_ICONS.right, run: () => actions.moveInRow(id, 1) },
        ]
      : []

  function itemsOfGroup(id: string): BarItem[] {
    if (kind.value === 'c4') return itemsOfBoundary(id)
    const group = actions.group.value!
    const isFolded = group.props?.view === 'collapsed'
    const direction = DIRECTIONS.find(({ value }) => value === (group.direction ?? null)) ?? DIRECTIONS[0]
    const items: BarItem[] = [
      { label: t('Mudar o nome do grupo'), icon: ACTION_ICONS.text, run: () => actions.editText() },
    ]
    if (!isFolded)
      items.push(menu({ panel: 'inside', label: t('Criar um objeto dentro do grupo'), icon: ACTION_ICONS.plus }))
    if (!isFolded && positions.mode.value === 'auto')
      items.push(
        menu({
          panel: 'direction',
          label: t('Direção dentro do grupo: {0}', direction.name.toLowerCase()),
          icon: direction.icon,
        }),
      )
    return [
      ...items,
      colorMenu(t('Cor do grupo')),
      ...linkItems(),
      {
        label: isFolded ? t('Abrir o grupo') : t('Recolher o grupo'),
        icon: isFolded ? ACTION_ICONS.unfold : ACTION_ICONS.fold,
        run: () => actions.fold(id, !isFolded),
      },
      {
        label: t('Desagrupar e manter os objetos'),
        icon: ACTION_ICONS.ungroup,
        run: () => actions.ungroup(id),
      },
      removeItem(t('Excluir o grupo e o conteúdo')),
    ]
  }

  function itemsOfNode(id: string): BarItem[] {
    const node = actions.node.value!
    const shape = shapeOf(kind.value, node.shape)
    const isNamed = !isTerminal(id)
    const hasText = isNamed && !(kind.value === 'flow' && TEXTLESS_SHAPES.has(node.shape))
    const items: BarItem[] = []
    if (SHAPE_OPTIONS[kind.value].length > 1 && isNamed)
      items.push(
        menu({ panel: 'shape', label: t('Tipo do objeto: {0}', shape.name), icon: shape.icon, text: shape.name }),
      )
    if (kind.value === 'c4') items.push(detailsMenu())
    else if (hasText) items.push({ label: t('Editar texto'), icon: ACTION_ICONS.text, run: () => actions.editText() })
    if (kind.value === 'class' || kind.value === 'er') {
      const isEntity = kind.value === 'er'
      items.push(
        menu({
          panel: 'fields',
          label: isEntity ? t('Campos') : t('Atributos e ações'),
          icon: ACTION_ICONS.fields,
          text: isEntity ? t('Campos') : t('Conteúdo'),
        }),
      )
    }
    if (kind.value !== 'seq' && kind.value !== 'mind' && isNamed) items.push(colorMenu(t('Cor')))
    if (hasGroups(kind.value))
      items.push(...linkItems(), {
        label: t('Criar um grupo com este objeto ({0})', shortcutLabel('G')),
        icon: ACTION_ICONS.group,
        run: () => creation.createGroup(),
      })
    if (kind.value === 'c4') items.push(...itemsOfRow(id))
    if (kind.value === 'seq')
      items.push(
        { label: t('Mover para a esquerda'), icon: ACTION_ICONS.left, run: () => actions.moveParticipant(id, -1) },
        { label: t('Mover para a direita'), icon: ACTION_ICONS.right, run: () => actions.moveParticipant(id, 1) },
      )
    if (isNamed) items.push({ label: t('Duplicar'), icon: ACTION_ICONS.copy, run: () => actions.duplicate(id) })
    return [...items, removeItem(t('Excluir'))]
  }

  function edgeColorMenu(index: number) {
    const color = edgeColorOf(drawing.diagram.value!, index) || 'var(--dl)'
    return menu({ panel: 'edge-color', label: t('Cor da linha'), swatch: { fill: color, ring: color } })
  }

  function menusOfFlowEdge(edge: EdgeItem, index: number): BarItem[] {
    const line = LINES.find(({ value }) => value === edge.line) ?? LINES[0]
    const ends = ENDS.find(({ start, end }) => start === edge.start && end === edge.end) ?? ENDS[0]
    const animation = ANIMATIONS.find(({ value }) => value === animationOf(edge))!
    return [
      menu({ panel: 'line', label: t('Linha: {0}', line.fullName.toLowerCase()), icon: line.icon }),
      menu({ panel: 'ends', label: t('Pontas: {0}', ends.name.toLowerCase()), icon: ends.icon }),
      menu({
        panel: 'animation',
        label: t('Animação: {0}', animation.name.toLowerCase()),
        icon: ACTION_ICONS.play,
        text: edge.props?.step ? t('Passo {0}', edge.props.step) : '',
        isOn: !!animation.value,
      }),
      edgeColorMenu(index),
    ]
  }

  function menusOfEdge(edge: EdgeItem, index: number): BarItem[] {
    const { operator = '' } = edge
    if (kind.value === 'flow') return menusOfFlowEdge(edge, index)
    if (kind.value === 'c4') {
      const relation = C4_RELATIONS.find(({ value }) => value === operator) ?? C4_RELATIONS[0]
      return [
        menu({ panel: 'relation', label: t('Sentido da ligação: {0}', relation.name), icon: relation.icon }),
        detailsMenu(),
        edgeColorMenu(index),
      ]
    }
    if (kind.value === 'class') {
      const relation = RELATIONS.find(({ value }) => isRelation(operator, value)) ?? RELATIONS.at(-1)!
      const label = t('Tipo da relação: {0}', relation.name)
      return [menu({ panel: 'relation', label, icon: relation.icon, text: relation.name })]
    }
    if (kind.value === 'er') {
      const from = CARDINALITIES.find((option) => operator.startsWith(option.from)) ?? CARDINALITIES[0]
      const to = CARDINALITIES.find((option) => operator.endsWith(option.to)) ?? CARDINALITIES[0]
      return [
        menu({
          panel: 'from-count',
          label: `${edge.from}: ${from.name}`,
          text: `${edge.from}: ${from.name.toLowerCase()}`,
        }),
        menu({ panel: 'to-count', label: `${edge.to}: ${to.name}`, text: `${edge.to}: ${to.name.toLowerCase()}` }),
      ]
    }
    if (kind.value === 'seq') {
      const message = MESSAGES.find(({ value }) => value === operator) ?? MESSAGES[0]
      const label = t('Tipo da mensagem: {0}', message.name)
      return [menu({ panel: 'message', label, icon: message.icon, text: message.name })]
    }
    return []
  }

  function itemsOfEdge(edge: EdgeItem, index: number): BarItem[] {
    const items: BarItem[] = [
      ...menusOfEdge(edge, index),
      ...(kind.value === 'c4'
        ? []
        : [{ label: t('Editar texto da ligação'), icon: ACTION_ICONS.text, run: () => actions.editText() }]),
      { label: t('Inverter a direção'), icon: ACTION_ICONS.flip, run: () => actions.flip(index) },
    ]
    if (kind.value === 'seq')
      items.push(
        { label: t('Mover para cima'), icon: ACTION_ICONS.up, run: () => actions.moveMessage(index, -1) },
        { label: t('Mover para baixo'), icon: ACTION_ICONS.down, run: () => actions.moveMessage(index, 1) },
      )
    return [...items, removeItem(t('Excluir ligação'))]
  }

  const content = computed((): { label: string; items: BarItem[] } | null => {
    const current = selection.value
    if (!current) return null
    if (current.type === 'many') return { label: t('{0} objetos', current.ids.length), items: itemsOfMany() }
    if (current.type === 'edge') {
      const edge = actions.edge.value
      return edge ? { label: t('Ligação'), items: itemsOfEdge(edge, current.index) } : null
    }
    if (actions.group.value) return { label: t('Grupo'), items: itemsOfGroup(current.id) }
    const node = actions.node.value
    return node ? { label: shapeOf(kind.value, node.shape).name, items: itemsOfNode(current.id) } : null
  })

  /** o retângulo na tela em volta do que está escolhido */
  const target = computed((): Rect | null => {
    const { scale } = viewport.view.value
    if (selection.value?.type === 'edge') {
      const edge = drawing.edges.value[selection.value.index]
      if (!edge) return null
      const { x, y } = viewport.toScreen(edge.middle)
      return { x, y: y - (kind.value === 'seq' ? 34 : 16), width: 0, height: 32 }
    }
    const boxes = selectedIds.value.map((id) => drawing.boxes.value[id]).filter(Boolean)
    if (!boxes.length) return null
    const left = Math.min(...boxes.map((box) => box.x - box.width / 2))
    const right = Math.max(...boxes.map((box) => box.x + box.width / 2))
    const top = Math.min(...boxes.map((box) => box.y - box.height / 2))
    const bottom = Math.max(...boxes.map((box) => box.y + box.height / 2))
    const { x, y } = viewport.toScreen({ x: (left + right) / 2, y: top })
    return { x, y, width: (right - left) * scale, height: (bottom - top) * scale }
  })

  const isHidden = computed(
    () =>
      !!editing.target.value ||
      !!state.dragging.value ||
      !!state.ghost.value ||
      panel.value?.type === 'new' ||
      !drawing.bounds.value,
  )

  /** em cima do que está escolhido; se não couber, embaixo. x é o meio da barra */
  const bar = computed(() => {
    if (isHidden.value || !content.value || !target.value) return null
    const { x, y, height } = target.value
    // em volta de um objeto ficam as setas, que a barra não pode cobrir
    const isEdge = selection.value?.type === 'edge'
    const fitsAbove = y > (isEdge ? 84 : 98)
    const above = y - (isEdge ? 52 : 78)
    const below = y + height + (isEdge ? 10 : 32)
    // numa janela estreita a barra ocupa mais de uma linha
    const room = viewport.size.width - 2 * MARGIN
    const width = widthOf(content.value.items)
    const margin = Math.min(width, room) / 2 + MARGIN
    return {
      ...content.value,
      height: BAR_HEIGHT * Math.ceil(width / room),
      x: Math.max(margin, Math.min(viewport.size.width - margin, x)),
      top: clamp(fitsAbove ? above : below, 8, Math.max(8, viewport.size.height - 120)),
    }
  })

  return { bar }
}
