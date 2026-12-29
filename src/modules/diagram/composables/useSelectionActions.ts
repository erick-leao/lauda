// O que a barra e os atalhos fazem com o que está escolhido.
import { computed } from 'vue'
import { t, tn } from '@/config/i18n'
import {
  addNode,
  edgesOf,
  flipEdge,
  gridFromDrawing,
  moveToCell,
  removeEdge,
  removeGroup,
  removeNode,
  reorderParticipants,
  setClick,
  setEdgeProps,
  setProp,
  shiftEdge,
  ungroup as ungroupObjects,
  type Diagram,
  type EdgeItem,
} from '@/modules/mermaid'
import { membersFrom } from '../services/node-options'
import type { EdgeAnimation } from '../types/diagram-editor.types'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { EditorState } from './useEditorState'
import type { Notices } from './useNotices'
import type { TextEditing } from './useTextEditing'

interface Parts {
  history: DiagramHistory
  drawing: DiagramDrawing
  state: EditorState
  notices: Notices
  editing: TextEditing
  changes: DiagramChanges
}

export type SelectionActions = ReturnType<typeof useSelectionActions>

export function animationOf({ props = {} }: EdgeItem): EdgeAnimation | null {
  if (props.step) return 'step'
  if (props.animation === 'slow') return 'slow'
  return props.animation || /^true$/i.test(props.animate || '') ? 'fast' : null
}

/** na sequência e no mapa mental a ordem no código é a ordem no desenho */
function parentIdeaOf(diagram: Diagram, id: string) {
  const ids = diagram.items.flatMap((item) => (item.type === 'node' ? [item.id] : []))
  const levelOf = (other: string) => diagram.nodes.get(other)?.level ?? 0
  return ids.slice(0, ids.indexOf(id)).findLast((other) => levelOf(other) < levelOf(id)) ?? id
}

export function useSelectionActions({ history, drawing, state, notices, editing, changes }: Parts) {
  const { selection, selectedIds } = state

  const node = computed(() =>
    selection.value?.type === 'node' ? drawing.diagram.value?.nodes.get(selection.value.id) : undefined,
  )
  const group = computed(() =>
    selection.value?.type === 'node' ? drawing.diagram.value?.groups.get(selection.value.id) : undefined,
  )
  const edge = computed(() =>
    selection.value?.type === 'edge' && drawing.diagram.value
      ? edgesOf(drawing.diagram.value)[selection.value.index]
      : undefined,
  )
  const click = computed(() => {
    const [id] = selectedIds.value
    const item = drawing.diagram.value?.items.find((other) => other.type === 'click' && other.id === id)
    return item?.type === 'click' ? item : undefined
  })
  /** a cor de fundo escolhida para o objeto ou grupo */
  const fill = computed(() => {
    const [id] = selectedIds.value
    const item = drawing.diagram.value?.items.find((other) => other.type === 'style' && other.id === id)
    return item?.type === 'style' ? item.css.match(/fill:(#\w+)/)?.[1] : undefined
  })

  /** muda o que está escolhido, que continua escolhido e no mesmo lugar */
  function changeSelected(edit: (diagram: Diagram) => void) {
    const current = selection.value
    if (!current) return
    changes.change(
      (diagram) => {
        edit(diagram)
        return current
      },
      { anchor: current.type === 'node' ? current.id : undefined },
    )
  }
  const changeEdge = (edit: (edge: EdgeItem) => void) =>
    changeSelected((diagram) => {
      if (selection.value?.type === 'edge') edit(edgesOf(diagram)[selection.value.index])
    })

  function editText(target = selection.value) {
    if (!target || !editing.canEdit(target)) return
    selection.value = target
    state.panel.value = null
    notices.showsTip.value = false
    editing.open(target)
  }

  function remove() {
    const target = selection.value
    if (!target) return
    const hasGroup = target.type === 'node' && drawing.isGroup(target.id)
    changes.change(
      (diagram) => {
        if (target.type === 'edge') {
          removeEdge(diagram, target.index)
          return
        }
        for (const id of target.type === 'many' ? target.ids : [target.id]) {
          if (diagram.groups.has(id)) removeGroup(diagram, id)
          else if (diagram.nodes.has(id)) removeNode(diagram, id)
        }
      },
      { selection: null },
    )
    selection.value = null
    state.clearHover()
    if (target.type === 'many') notices.say(t('{0} objetos excluídos.', target.ids.length))
    else if (hasGroup) notices.say(t('Grupo excluído com tudo que estava dentro.'))
  }

  function duplicate(id: string) {
    changes.change(
      (diagram) => {
        const original = diagram.nodes.get(id)!
        const home = diagram.parents.get(id)
        const text = /class|er|seq/.test(diagram.kind) ? original.text + ' 2' : original.text
        const parent = diagram.kind === 'mind' ? parentIdeaOf(diagram, id) : undefined
        const copyId = addNode(diagram, original.shape, text, { parent, group: home })
        const copy = diagram.nodes.get(copyId)!
        if (home) diagram.parents.set(copyId, home)
        if (original.longForm) {
          copy.longForm = true
          if (original.props) copy.props = { ...original.props }
        }
        if (original.members) copy.members = [...original.members]
        const style = diagram.items.find((item) => item.type === 'style' && item.id === id)
        if (style?.type === 'style') diagram.items.push({ ...style, id: copyId })

        const cell = diagram.grid?.[id]
        if (cell) moveToCell(diagram, copyId, { row: cell.row + 0.5, column: cell.column })
        const box = drawing.boxes.value[id]
        if (diagram.positions && box) changes.freeze(diagram)[copyId] = { x: box.x + 24, y: box.y + box.height + 28 }
        return copyId
      },
      { anchor: id },
    )
  }

  /** sequência: troca de lugar com a parte vizinha */
  function moveParticipant(id: string, by: -1 | 1) {
    changes.change((diagram) => {
      reorderParticipants(diagram, (ids) => {
        const at = ids.indexOf(id)
        const neighbor = ids[at + by]
        if (neighbor === undefined) return ids
        const reordered = [...ids]
        reordered[at] = neighbor
        reordered[at + by] = id
        return reordered
      })
      return id
    })
  }

  const moveMessage = (index: number, by: -1 | 1) => changes.change((diagram) => shiftEdge(diagram, index, by))

  const flip = (index: number) =>
    changes.change((diagram) => {
      flipEdge(diagram, index)
      return index
    })

  /** passo a passo: um ponto percorre as ligações na ordem dos números */
  function setAnimation(index: number, animation: EdgeAnimation | null, step?: number) {
    changes.change((diagram) => {
      const edges = edgesOf(diagram)
      const stepOf = (item: EdgeItem) => Number(item.props?.step) || 0
      const next = stepOf(edges[index]) || Math.max(0, ...edges.map(stepOf)) + 1
      setEdgeProps(diagram, index, {
        animate: null,
        animation: animation === 'step' ? null : animation,
        step: animation === 'step' ? String(step ?? next) : null,
      })
      return index
    })
    if (animation === 'step') state.panel.value = { type: 'animation' }
  }

  function fold(id: string, isFolding: boolean) {
    const box = drawing.boxes.value[id]
    changes.change(
      (diagram) => {
        setProp(diagram.groups.get(id)!, 'view', isFolding ? 'collapsed' : null)
        if (diagram.positions && isFolding) diagram.positions[id] = { x: box.x, y: box.y }
        if (diagram.positions && !isFolding) delete diagram.positions[id]
        return id
      },
      { anchor: id },
    )
  }

  function ungroup(id: string) {
    const boxes = drawing.boxes.value
    const lost = edgesOf(drawing.diagram.value!).filter(({ from, to }) => from === id || to === id).length
    changes.change(
      (diagram) => {
        ungroupObjects(diagram, id)
        if (diagram.grid) gridFromDrawing(diagram, boxes)
      },
      { selection: null },
    )
    if (lost) notices.say(tn(lost, 'A ligação do grupo saiu junto.', '{0} ligações do grupo saíram junto.'))
  }

  /** os campos de uma classe ou entidade, um por linha */
  const setMembers = (text: string) =>
    changeSelected((diagram) => {
      const [id] = selectedIds.value
      diagram.nodes.get(id)!.members = membersFrom(text, diagram.kind)
      if (!diagram.items.some((item) => item.type === 'node' && item.id === id))
        diagram.items.push({ type: 'node', id })
    })

  const setLink = (link: Parameters<typeof setClick>[2]) =>
    changeSelected((diagram) => setClick(diagram, selectedIds.value[0], link))

  return {
    kind: history.kind,
    node,
    group,
    edge,
    click,
    fill,
    changeSelected,
    changeEdge,
    editText,
    remove,
    duplicate,
    moveParticipant,
    moveMessage,
    flip,
    setAnimation,
    fold,
    ungroup,
    setLink,
    setMembers,
  }
}
