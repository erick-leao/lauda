<script setup lang="ts">
import DiagramCanvas from '../components/DiagramCanvas.vue'
import DiagramCode from '../components/DiagramCode.vue'
import DiagramHeader from '../components/DiagramHeader.vue'
import KindMenu from '../components/KindMenu.vue'
import { useCodeEditing } from '../composables/useCodeEditing'
import { useDiagramEditor } from '../composables/useDiagramEditor'
import type { LinkTarget, NewDetail } from '../types/diagram-editor.types'

const props = defineProps<{
  source: string
  /** já abre no modo de editar */
  canEdit?: boolean
  /** o nome do lugar em que o diagrama está */
  name: string
  /** os diagramas por onde a pessoa passou até chegar neste, de link em link */
  trail?: string[]
  documents: LinkTarget[]
  resolveImage: (url: string) => string | undefined
}>()
const emit = defineEmits<{
  change: [source: string]
  follow: [url: string, canEdit: boolean]
  detail: [detail: NewDetail]
  /** volta a um diagrama do caminho */
  back: [level: number, canEdit: boolean]
  close: []
}>()

const { root, history, state, changes, onKeyDown } = useDiagramEditor({
  source: props.source,
  canEdit: props.canEdit,
  documents: () => props.documents,
  resolveImage: (url) => props.resolveImage(url),
  onChange: (source) => emit('change', source),
  onFollow: (url) => leave(() => emit('follow', url, history.canEdit.value)),
  onDetail: (detail) => leave(() => emit('detail', detail)),
  onClose: close,
})
const code = useCodeEditing(history, changes)

/** o que foi digitado vai para o documento antes de outro diagrama tomar o lugar deste */
function leave(go: () => void) {
  changes.finishEditing()
  code.flush()
  go()
}
function close() {
  leave(() => emit('close'))
}
</script>

<template>
  <div
    :ref="(element) => (root = element as HTMLElement | null)"
    class="absolute inset-0 z-12 flex flex-col overflow-hidden bg-page text-ink outline-0"
    tabindex="-1"
    @keydown="onKeyDown"
  >
    <DiagramHeader
      :name="name"
      :trail="trail ?? []"
      @close="close"
      @back="(level) => leave(() => emit('back', level, history.canEdit.value))"
    />
    <div class="relative flex min-h-0 flex-1">
      <DiagramCanvas />
      <DiagramCode v-if="state.isCodeOpen.value" :code="code" />
      <KindMenu v-if="state.menu.value === 'kinds'" />
    </div>
  </div>
</template>
