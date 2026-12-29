<script setup lang="ts">
import { t } from '@/config/i18n'
import type { CodeEditing } from '../composables/useCodeEditing'
import { useDiagramParts } from '../composables/useDiagramEditor'

const props = defineProps<{ code: CodeEditing }>()

const { history, drawing, viewport } = useDiagramParts()

const { canEdit } = history

const fieldOf = (e: Event) => e.target as HTMLTextAreaElement

function indent(e: KeyboardEvent) {
  if (!canEdit.value) return
  e.preventDefault()
  const field = fieldOf(e)
  field.setRangeText('  ', field.selectionStart, field.selectionEnd, 'end')
  props.code.type(field.value)
}
</script>

<template>
  <aside
    class="box-border flex flex-none flex-col bg-side"
    :class="
      viewport.isRoomy.value
        ? 'w-85 border-0 border-l border-solid border-line'
        : 'absolute inset-x-0 bottom-0 z-5 h-[44%] border-0 border-t border-solid border-line'
    "
    :aria-label="t('Código do diagrama')"
  >
    <div class="flex justify-between px-4.5 pt-3.5 pb-2.5 text-[13px] text-sub">
      <span class="font-semibold">{{ t('Código Mermaid') }}</span>
      <span v-if="!canEdit">{{ t('Só leitura') }}</span>
    </div>
    <textarea
      class="min-h-0 flex-1 resize-none border-0 bg-transparent px-4.5 pt-1 pb-4.5 font-mono text-[13.5px]/[1.7] font-normal text-ink caret-act [font-variant-ligatures:none] [tab-size:2]"
      :value="history.source.value"
      :aria-label="t('Código do diagrama')"
      :readonly="!canEdit"
      spellcheck="false"
      @input="code.type(fieldOf($event).value)"
      @keydown.tab="indent"
    />
    <p
      v-if="drawing.error.value"
      class="m-0 border-0 border-t border-solid border-line px-4.5 pt-3 pb-4 text-[13px]/[1.45] text-danger"
      role="status"
    >
      {{ drawing.error.value }}
    </p>
  </aside>
</template>
