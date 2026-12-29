<script setup lang="ts">
import DiagramCanvas from '../components/DiagramCanvas.vue'
import DiagramCode from '../components/DiagramCode.vue'
import DiagramHeader from '../components/DiagramHeader.vue'
import KindMenu from '../components/KindMenu.vue'
import { useCodeEditing } from '../composables/useCodeEditing'
import { useDiagramEditor } from '../composables/useDiagramEditor'
import type { LinkTarget } from '../types/diagram-editor.types'

const props = defineProps<{
  source: string
  /** já abre no modo de editar */
  canEdit?: boolean
  /** o nome do documento em que o diagrama está */
  name: string
  documents: LinkTarget[]
  resolveImage: (url: string) => string | undefined
}>()
const emit = defineEmits<{ change: [source: string]; follow: [url: string]; close: [] }>()

const { root, history, state, changes, onKeyDown } = useDiagramEditor({
  source: props.source,
  canEdit: props.canEdit,
  documents: () => props.documents,
  resolveImage: (url) => props.resolveImage(url),
  onChange: (source) => emit('change', source),
  onFollow: (url) => emit('follow', url),
  onClose: close,
})
const code = useCodeEditing(history, changes)

function close() {
  changes.finishEditing()
  code.flush()
  emit('close')
}
</script>

<template>
  <div
    :ref="(element) => (root = element as HTMLElement | null)"
    class="absolute inset-0 z-12 flex flex-col overflow-hidden bg-page text-ink outline-0"
    tabindex="-1"
    @keydown="onKeyDown"
  >
    <DiagramHeader :name="name" @close="close" />
    <div class="relative flex min-h-0 flex-1">
      <DiagramCanvas />
      <DiagramCode v-if="state.isCodeOpen.value" :code="code" />
      <KindMenu v-if="state.menu.value === 'kinds'" />
    </div>
  </div>
</template>
