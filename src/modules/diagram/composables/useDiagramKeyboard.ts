import { hasModifier } from '@/config/platform'
import { swallow } from '@/utils/dom'
import { hasGroups, shapeAfter } from '../services/node-options'
import type { Creation } from './useCreation'
import type { DiagramChanges } from './useDiagramChanges'
import type { DiagramDrawing } from './useDiagramDrawing'
import type { DiagramHistory } from './useDiagramHistory'
import type { EditorState } from './useEditorState'
import type { SelectionActions } from './useSelectionActions'
import type { ViewportControls } from './useViewport'

export const ZOOM_IN = 1.25
export const ZOOM_OUT = 0.8

interface Parts {
  drawing: DiagramDrawing
  viewport: ViewportControls
  state: EditorState
  changes: DiagramChanges
  creation: Creation
  actions: SelectionActions
  history: DiagramHistory
  onClose: () => void
}

/** os atalhos do editor; os do documento, que está atrás, não valem enquanto ele está aberto */
export function useDiagramKeyboard(parts: Parts) {
  const { history, drawing, viewport, state, changes, creation, actions, onClose } = parts
  const { selection } = state

  /** devolve se o atalho é do editor */
  function runShortcut(key: string, isShift: boolean) {
    const target = selection.value
    if (key === 'z' && !isShift) changes.undo()
    else if (key === 'z' || key === 'y') changes.redo()
    else if (key === '=' || key === '+') viewport.zoomBy(ZOOM_IN)
    else if (key === '-') viewport.zoomBy(ZOOM_OUT)
    else if (key === '0') viewport.fit()
    else if (key === 'd' && target?.type === 'node' && !drawing.isGroup(target.id)) actions.duplicate(target.id)
    else if (key === 'g' && hasGroups(creation.kind.value)) {
      if (target && target.type !== 'edge') creation.createGroup()
    } else return key === 'k'
    return true
  }

  /** fecha o que está aberto e, sem nada aberto, desfaz a escolha */
  function dismiss() {
    if (state.panel.value || state.menu.value) {
      state.panel.value = null
      state.menu.value = null
    } else if (state.ghost.value || selection.value) selection.value = null
    else return false
    state.ghost.value = null
    return true
  }

  function createBeside() {
    const target = selection.value
    if (target?.type !== 'node') return
    const node = drawing.diagram.value!.nodes.get(target.id)
    creation.create({ shape: shapeAfter(creation.kind.value, node?.shape), origin: { from: target.id, side: 'right' } })
  }

  function runKey(e: KeyboardEvent) {
    if (e.key === 'Delete' || e.key === 'Backspace') actions.remove()
    else if (e.key === 'Enter' || e.key === 'F2') actions.editText()
    else if (e.key === 'Tab' && selection.value?.type === 'node') createBeside()
    else return false
    return true
  }

  return function onKeyDown(e: KeyboardEvent) {
    const { nodeName } = e.target as Element
    if (/^(TEXTAREA|INPUT)$/.test(nodeName)) return
    if (hasModifier(e) && runShortcut(e.key.toLowerCase(), e.shiftKey)) swallow(e)
    else if (e.key === 'Escape') {
      const isViewing = !history.canEdit.value
      if (isViewing) onClose()
      if (isViewing || dismiss()) swallow(e)
    } else if (nodeName !== 'BUTTON' && selection.value && runKey(e)) swallow(e)
  }
}
