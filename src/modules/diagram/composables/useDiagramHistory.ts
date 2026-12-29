// O código do diagrama e os passos de desfazer e refazer.
import { computed, ref, shallowRef } from 'vue'
import { kindById, kindOf } from '@/modules/mermaid'

/** letras digitadas em sequência contam como um passo só */
const TYPING_PAUSE = 900

export type DiagramHistory = ReturnType<typeof useDiagramHistory>

interface HistoryOptions {
  source: string
  canEdit: boolean
  onChange: (source: string) => void
}

export function useDiagramHistory({ source: initial, canEdit: startsEditing, onChange }: HistoryOptions) {
  const source = ref(initial)
  /** o diagrama abre só para ver; nada muda até a pessoa pedir para editar */
  const canEdit = ref(startsEditing)
  const past = shallowRef<string[]>([])
  const future = shallowRef<string[]>([])
  let lastTyped = 0

  const kind = computed(() => kindById(kindOf(source.value)))
  /** muda no próprio desenho; os outros tipos só mudam pelo código */
  const isVisual = computed(() => canEdit.value && !!kind.value.editable)

  function commit(updated: string, { isTyping = false } = {}) {
    if (!canEdit.value || updated === source.value) return
    if (!isTyping || Date.now() - lastTyped > TYPING_PAUSE) past.value = [...past.value, source.value]
    lastTyped = isTyping ? Date.now() : 0
    future.value = []
    source.value = updated
  }

  /** guarda e avisa quem abriu o editor */
  function save(updated: string) {
    if (!canEdit.value || updated === source.value) return
    commit(updated)
    onChange(updated)
  }

  function travel(from: typeof past, to: typeof past) {
    const target = from.value.at(-1)
    if (target === undefined) return false
    from.value = from.value.slice(0, -1)
    to.value = [...to.value, source.value]
    source.value = target
    lastTyped = 0
    onChange(target)
    return true
  }

  return {
    source,
    canEdit,
    kind,
    isVisual,
    canUndo: computed(() => past.value.length > 0),
    canRedo: computed(() => future.value.length > 0),
    commit,
    save,
    announce: () => onChange(source.value),
    undo: () => travel(past, future),
    redo: () => travel(future, past),
  }
}
