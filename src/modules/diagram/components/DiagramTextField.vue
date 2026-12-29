<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { swallow } from '@/utils/dom'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { EDIT_LINE_HEIGHT } from '../composables/useTextEditing'

const { editing, changes, focusEditor } = useDiagramParts()
const { text, rows, place } = editing

const style = computed(
  () =>
    place.value && {
      left: `${place.value.left}px`,
      top: `${place.value.top}px`,
      width: `${place.value.width}px`,
      lineHeight: `${EDIT_LINE_HEIGHT}px`,
    },
)

function finish(isCancelled = false) {
  changes.finishEditing({ isCancelled })
  focusEditor()
}

/** Shift e Enter quebra a linha */
function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    swallow(e)
    finish(true)
  } else if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
    e.preventDefault()
    finish()
  }
}

const field = useTemplateRef('field')
onMounted(() => {
  field.value!.focus({ preventScroll: true })
  field.value!.select()
})
</script>

<template>
  <textarea
    v-if="style"
    ref="field"
    v-model="text"
    data-floating
    class="q absolute z-4 box-border resize-none overflow-hidden rounded-[11px] border-0 bg-page px-3 py-2 text-center font-sans text-[15px] font-[550] text-ink shadow-[0_0_0_2px_var(--act),0_10px_30px_#00000026] [font-variant-ligatures:none]"
    :aria-label="t('Texto do objeto')"
    :rows="rows"
    spellcheck="false"
    :style="style"
    @keydown.stop="onKeyDown"
    @blur="changes.finishEditing()"
  />
</template>
