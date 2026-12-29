<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { swallow } from '@/utils/dom'
import { useEditorParts } from '../composables/useEditor'
import { FORMULA_SYMBOLS } from '../services/formula-symbols'

const { panel, change, accept, cancel } = useEditorParts().formulas
const field = useTemplateRef('field')

onMounted(() => {
  field.value!.value = panel.source
  field.value!.focus({ preventScroll: true })
  field.value!.select()
})

/** o primeiro espaço entre chaves já fica selecionado, para ser trocado */
function insertSymbol(latex: string) {
  const element = field.value!
  element.focus({ preventScroll: true })
  const { selectionStart: start } = element
  element.setRangeText(latex, start, element.selectionEnd, 'end')
  const gap = latex.match(/\{([^{}]*)\}/)
  if (gap?.[1]) {
    const from = start + gap.index! + 1
    element.setSelectionRange(from, from + gap[1].length)
  }
  change(element.value)
}

function onKeyDown(e: KeyboardEvent) {
  e.stopPropagation()
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    accept()
  } else if (e.key === 'Escape') {
    swallow(e)
    cancel()
  }
}
</script>

<template>
  <div
    class="pop glass absolute z-4 box-border rounded-2xl p-3"
    role="dialog"
    :aria-label="t('Fórmula')"
    :style="{ left: panel.x + 'px', top: panel.y + 'px', width: panel.width + 'px' }"
  >
    <textarea
      ref="field"
      class="box-border block w-full resize-none rounded-[10px] border border-line bg-page px-3 py-2.25 font-mono text-[13.5px]/[1.6] text-ink"
      :aria-label="t('Fórmula em LaTeX')"
      :rows="panel.isBlock ? 3 : 1"
      :placeholder="t('Escreva em LaTeX, como \\frac{a}{b}')"
      spellcheck="false"
      @input="change(field!.value)"
      @keydown="onKeyDown"
    />
    <div class="mt-2 flex items-center gap-0.5">
      <button
        v-for="symbol in FORMULA_SYMBOLS"
        :key="symbol.label"
        class="h-8.5 min-w-0 flex-1 rounded-lg font-math text-[15px] font-medium"
        :aria-label="symbol.label"
        :title="symbol.label"
        @mousedown.prevent
        @click="insertSymbol(symbol.latex)"
      >
        {{ symbol.text }}
      </button>
      <button
        class="go ml-1.5 h-8.5 rounded-[9px] bg-accent px-3.5 font-semibold text-white hover:brightness-[1.08]"
        @click="accept"
      >
        {{ t('Pronto') }}
      </button>
    </div>
  </div>
</template>
