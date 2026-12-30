// Os painéis que são listas de opções: o que cada um mostra e o que cada opção faz.
import { computed } from 'vue'
import { t } from '@/config/i18n'
import {
  edgeColorOf,
  FLOW_SHAPES,
  isExternalShape,
  setColor,
  setEdgeColor,
  setEdgeProps,
  setExternal,
  setGroupDirection,
  setShape,
  SHAPE_GALLERY,
  SHAPE_OPTIONS,
  type EdgeItem,
} from '@/modules/mermaid'
import { ACTION_ICONS } from '../services/icons'
import { hasGroups, withoutExternal } from '../services/node-options'
import {
  ANIMATIONS,
  C4_BOUNDARIES,
  C4_RELATIONS,
  CARDINALITIES,
  COLORS,
  CURVES,
  DIRECTIONS,
  ENDS,
  isRelation,
  LENGTHS,
  LINES,
  MESSAGES,
  RELATIONS,
} from '../services/options'
import type {
  EdgePanelType,
  NewNodePanel,
  PanelContent,
  PanelOption,
  PanelSection,
} from '../types/diagram-editor.types'
import type { Creation } from './useCreation'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { EditorState } from './useEditorState'
import type { Positions } from './usePositions'
import { animationOf, type SelectionActions } from './useSelectionActions'

interface Parts {
  drawing: DiagramDrawing
  state: EditorState
  positions: Positions
  creation: Creation
  actions: SelectionActions
}

const list = (title: string, options: PanelOption[], more: Partial<PanelContent> = {}): PanelContent => ({
  title,
  layout: 'list',
  columns: 1,
  sections: [{ options }],
  ...more,
})
const colors = (title: string, options: PanelOption[]) => list(title, options, { layout: 'colors', columns: 7 })

/** todos os formatos do fluxograma, por assunto */
const gallery = (title: string, optionOf: (shape: string) => Omit<PanelOption, 'label' | 'icon'>): PanelContent => ({
  title,
  layout: 'list',
  columns: 3,
  sections: SHAPE_GALLERY.map(({ name, shapes }) => ({
    title: name,
    options: shapes.map((shape) => {
      const { name: label, icon, since } = FLOW_SHAPES[shape]
      return { label, icon, since, ...optionOf(shape) }
    }),
  })),
})

export function useOptionPanel({ drawing, state, positions, creation, actions }: Parts) {
  const { panel, selection } = state
  const { kind } = creation

  // ---- criar

  function newNodeContent(current: NewNodePanel): PanelContent {
    const { origin, at } = current
    const title = origin ? t('Criar e ligar') : t('Criar')
    const run = (shape: string) => () => creation.create({ shape, origin, at })
    if (current.showsAll && kind.value === 'flow') return gallery(title, (shape) => ({ run: run(shape) }))

    const options: PanelOption[] = creation
      .options(origin?.from)
      .map(({ id, name, icon }) => ({ label: name, icon, run: run(id) }))
    if (hasGroups(kind.value) && !origin)
      options.push({ label: t('Grupo'), icon: ACTION_ICONS.group, run: () => creation.createGroup(at ?? undefined) })
    if (kind.value === 'flow') options.push(moreShapes(() => (panel.value = { ...current, showsAll: true })))
    return list(title, options, { columns: 2 })
  }

  const moreShapes = (run: () => void): PanelOption => ({
    label: t('Mais formatos'),
    icon: ACTION_ICONS.more,
    run,
  })

  function insideContent(group: string): PanelContent {
    const options = creation
      .options()
      .map(({ id, name, icon }) => ({ label: name, icon, run: () => creation.createInside(group, id) }))
    return list(t('Criar dentro do grupo'), options, { columns: 2 })
  }

  // ---- objetos e grupos

  /** no C4 qualquer nível aceita todos os tipos, e cada um pode ser de fora do que se desenha */
  function c4ShapeContent(id: string, current: string): PanelContent {
    const isOutside = isExternalShape(current)
    const types = SHAPE_OPTIONS.c4.map((option) => ({
      label: option.name,
      icon: option.icon,
      isOn: option.id === withoutExternal(current),
      run: () => actions.changeSelected((diagram) => setShape(diagram, id, option.id + (isOutside ? '_Ext' : ''))),
    }))
    const owners = [
      { label: t('Nosso'), icon: 'M3 9.5L12 3l9 6.5M5.5 8v9h13V8M10 17v-5h4v5', isOn: !isOutside },
      { label: t('De fora'), icon: 'M3 3.5h9v13H3zM12 10h9M17.500 6.500L21 10l-3.500 3.500', isOn: isOutside },
    ].map((option, i) => ({
      ...option,
      run: () => actions.changeSelected((diagram) => setExternal(diagram, id, i === 1)),
    }))
    return list(t('Tipo do objeto'), [], {
      columns: 2,
      sections: [{ options: types }, { title: t('De quem é'), options: owners }],
    })
  }

  function boundaryContent(id: string): PanelContent {
    const { shape = '' } = actions.group.value!
    const current = /Node/.test(shape) ? 'Deployment_Node' : shape
    return list(
      t('Tipo do grupo'),
      C4_BOUNDARIES.map(({ value, name, icon }) => ({
        label: name,
        icon,
        isOn: value === current,
        run: () => actions.changeSelected((diagram) => (diagram.groups.get(id)!.shape = value) && undefined),
      })),
    )
  }

  function shapeContent(id: string, current: string, showsAll?: boolean): PanelContent {
    if (kind.value === 'c4') return c4ShapeContent(id, current)
    const title = t('Tipo do objeto')
    const optionOf = (shape: string) => ({
      isOn: shape === current,
      run: () => actions.changeSelected((diagram) => setShape(diagram, id, shape)),
    })
    const isCommon = SHAPE_OPTIONS[kind.value].some((option) => option.id === current)
    if (kind.value === 'flow' && (showsAll || !isCommon)) return gallery(title, optionOf)

    const options: PanelOption[] = creation
      .options()
      .filter((option) => !/start|end/.test(option.id))
      .map((option) => ({ label: option.name, icon: option.icon, ...optionOf(option.id) }))
    if (kind.value === 'flow') options.push(moreShapes(() => (panel.value = { type: 'shape', showsAll: true })))
    return list(title, options, { columns: 2 })
  }

  function directionContent(id: string): PanelContent {
    const current = actions.group.value!.direction ?? null
    return list(
      t('Direção dentro do grupo'),
      DIRECTIONS.map(({ value, name, icon }) => ({
        label: name,
        icon,
        isOn: value === current,
        run: () => actions.changeSelected((diagram) => setGroupDirection(diagram, id, value)),
      })),
      { help: t('O Mermaid ignora esta direção quando um objeto de dentro se liga a algo de fora.') },
    )
  }

  function colorContent(ids: string[]): PanelContent {
    return colors(
      t('Cor'),
      COLORS.map(({ name, fill, stroke }) => ({
        label: name,
        swatch: { fill: fill ?? 'var(--bg)', ring: stroke ?? 'var(--sub)' },
        isOn: (actions.fill.value ?? null) === fill,
        run: () =>
          actions.changeSelected((diagram) => {
            for (const id of ids) setColor(diagram, id, fill && stroke ? { fill, stroke } : null)
          }),
      })),
    )
  }

  // ---- ligações

  function lineContent(edge: EdgeItem, index: number): PanelContent {
    const section = <T>(
      title: string,
      options: { value: T; name: string; icon: string }[],
      current: T,
      choose: (value: T) => void,
    ): PanelSection => ({
      title,
      value: options.find(({ value }) => value === current)?.name,
      options: options.map(({ value, name, icon }) => ({
        label: name,
        icon,
        isOn: value === current,
        run() {
          choose(value)
          // são três escolhas: o painel continua aberto
          panel.value = { type: 'line' }
        },
      })),
    })
    const sections = [
      section(t('Linha'), LINES, edge.line ?? 'solid', (line) => actions.changeEdge((item) => (item.line = line))),
    ]
    if (positions.mode.value !== 'grid')
      sections.push(
        section(t('Caminho'), CURVES, edge.props?.curve ?? null, (curve) =>
          actions.changeSelected((diagram) => setEdgeProps(diagram, index, { curve })),
        ),
      )
    if (positions.mode.value === 'auto')
      sections.push(
        section(t('Distância'), LENGTHS, Math.min(3, edge.length || 1), (length) =>
          actions.changeEdge((item) => (item.length = length)),
        ),
      )
    return { title: '', layout: 'icons', columns: 4, sections }
  }

  function animationContent(edge: EdgeItem, index: number): PanelContent {
    const current = animationOf(edge)
    const content = list(
      t('Animação'),
      ANIMATIONS.map(({ value, name, icon }) => ({
        label: name,
        icon,
        since: value === 'step' ? '12.3' : undefined,
        isOn: value === current,
        run: () => actions.setAnimation(index, value),
      })),
    )
    if (current !== 'step') return content
    const step = Number(edge.props!.step)
    return {
      ...content,
      stepper: {
        label: t('Passo {0}', step),
        canDecrease: step > 1,
        decrease: () => actions.setAnimation(index, 'step', step - 1),
        increase: () => actions.setAnimation(index, 'step', step + 1),
      },
      help: t('Um ponto percorre as ligações na ordem dos passos. Precisa do Mermaid 12.3 ou mais novo.'),
    }
  }

  function edgeColorContent(index: number): PanelContent {
    const current = edgeColorOf(drawing.diagram.value!, index) ?? null
    return colors(
      t('Cor da linha'),
      COLORS.map(({ name, stroke }) => ({
        label: name,
        swatch: { fill: stroke ?? 'var(--dl)', ring: stroke ?? 'var(--dl)' },
        isOn: stroke === current,
        run: () => actions.changeSelected((diagram) => setEdgeColor(diagram, index, stroke)),
      })),
    )
  }

  const operatorOption = ({ value, name, icon }: (typeof MESSAGES)[number], isOn: boolean): PanelOption => ({
    label: name,
    icon,
    isOn,
    run: () => actions.changeEdge((item) => (item.operator = value)),
  })

  /** quantos de cada lado, numa relação entre entidades */
  function countContent(edge: EdgeItem, end: 'from' | 'to'): PanelContent {
    const { operator = '' } = edge
    const line = operator.includes('..') ? '..' : '--'
    return list(
      edge[end],
      CARDINALITIES.map((option) => ({
        label: option.name,
        icon: option.icon,
        isOn: end === 'to' ? operator.endsWith(option.to) : operator.startsWith(option.from),
        run: () =>
          actions.changeEdge((item) => {
            const { operator: written = '' } = item
            item.operator =
              end === 'to' ? written.slice(0, 2) + line + option.to : option.from + line + written.slice(-2)
          }),
      })),
    )
  }

  function c4RelationContent(edge: EdgeItem): PanelContent {
    const isTwoWay = edge.operator === 'BiRel'
    return list(
      t('Sentido da ligação'),
      C4_RELATIONS.map(({ value, name, icon }) => {
        const isOn = (value === 'BiRel') === isTwoWay
        return {
          label: name,
          icon,
          isOn,
          // Rel_Up, RelIndex e outras também são de um sentido só: ficam como estão
          run: () => actions.changeEdge((item) => (item.operator = isOn ? item.operator : value)),
        }
      }),
    )
  }

  function edgeContent(type: EdgePanelType, edge: EdgeItem, index: number): PanelContent {
    switch (type) {
      case 'line':
        return lineContent(edge, index)
      case 'animation':
        return animationContent(edge, index)
      case 'edge-color':
        return edgeColorContent(index)
      case 'ends':
        return list(
          t('Pontas'),
          ENDS.map(({ start, end, name, icon }) => ({
            label: name,
            icon,
            isOn: edge.start === start && edge.end === end,
            run: () => actions.changeEdge((item) => Object.assign(item, { start, end })),
          })),
        )
      case 'relation':
        if (kind.value === 'c4') return c4RelationContent(edge)
        return list(
          t('Tipo da relação'),
          RELATIONS.map((option) => operatorOption(option, isRelation(edge.operator, option.value))),
        )
      case 'message':
        return list(
          t('Tipo da mensagem'),
          MESSAGES.map((option) => operatorOption(option, edge.operator === option.value)),
        )
      case 'from-count':
        return countContent(edge, 'from')
      case 'to-count':
        return countContent(edge, 'to')
    }
  }

  /** null: não há painel, ele não serve para o que está escolhido ou tem tela própria */
  const content = computed((): PanelContent | null => {
    const current = panel.value
    const target = selection.value
    if (current?.type === 'new') return newNodeContent(current)
    if (!current || !target || current.type === 'fields' || current.type === 'link' || current.type === 'details')
      return null
    if (current.type === 'color') return target.type === 'edge' ? null : colorContent(state.selectedIds.value)
    if (current.type === 'shape')
      return target.type === 'node' && actions.node.value
        ? shapeContent(target.id, actions.node.value.shape, current.showsAll)
        : null
    if (current.type === 'inside' || current.type === 'direction' || current.type === 'boundary') {
      if (target.type !== 'node' || !actions.group.value) return null
      return { inside: insideContent, direction: directionContent, boundary: boundaryContent }[current.type](target.id)
    }
    return target.type === 'edge' && actions.edge.value
      ? edgeContent(current.type, actions.edge.value, target.index)
      : null
  })

  return { content }
}
