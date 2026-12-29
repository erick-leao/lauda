import { describe, expect, it, vi } from 'vitest'
import { useDiagramHistory } from './useDiagramHistory'

const FLOW = 'flowchart LR\n  A --> B'

function start(canEdit: boolean) {
  const onChange = vi.fn()
  return { onChange, history: useDiagramHistory({ source: FLOW, canEdit, onChange }) }
}

describe('useDiagramHistory', () => {
  it('só para ver, nada muda', () => {
    const { history, onChange } = start(false)
    history.save(FLOW + ' --> C')
    history.commit(FLOW + ' --> D', { isTyping: true })
    history.undo()
    expect(history.source.value).toBe(FLOW)
    expect(history.isVisual.value).toBe(false)
    expect(history.canUndo.value).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('depois de pedir para editar, muda, desfaz e refaz', () => {
    const { history, onChange } = start(false)
    history.canEdit.value = true
    history.save(FLOW + ' --> C')
    expect(history.isVisual.value).toBe(true)
    expect(onChange).toHaveBeenLastCalledWith(FLOW + ' --> C')
    history.undo()
    expect(onChange).toHaveBeenLastCalledWith(FLOW)
    history.redo()
    expect(history.source.value).toBe(FLOW + ' --> C')
  })

  it('o que é digitado em sequência conta como um passo só', () => {
    const { history } = start(true)
    history.commit(FLOW + 'a', { isTyping: true })
    history.commit(FLOW + 'ab', { isTyping: true })
    history.undo()
    expect(history.source.value).toBe(FLOW)
  })
})
