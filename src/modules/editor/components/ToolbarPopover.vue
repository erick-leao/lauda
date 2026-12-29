<script setup lang="ts">
import { onMounted, onUpdated, useTemplateRef } from 'vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { clamp } from '@/utils/text'
import { useEditorParts } from '../composables/useEditor'
import type { PanelTool } from '../types/editor.types'

const props = defineProps<{ tool: PanelTool; label: string }>()
const { surface, toolbar } = useEditorParts()
const panel = useTemplateRef('panel')

/** em cima do botão que o abriu, sem passar das bordas */
function place() {
  const bar = surface.toolbar.value
  const button = bar?.querySelector(`[data-k="${props.tool}"]`)
  const element = panel.value
  if (!bar || !button || !element) return
  const parent = element.offsetParent!.getBoundingClientRect()
  const rect = button.getBoundingClientRect()
  const left = rect.left + rect.width / 2 - parent.left - element.offsetWidth / 2
  element.style.left = clamp(left, 0, Math.max(0, parent.width - element.offsetWidth)) + 'px'
  element.style.bottom = parent.bottom - bar.getBoundingClientRect().top + 10 + 'px'
}

onMounted(() => {
  place()
  if (toolbar.isOpenedByKeyboard.value) panel.value!.querySelector('button')?.focus()
})
onUpdated(place)
useWindowEvent('resize', place)
</script>

<template>
  <div
    ref="panel"
    class="pop glass pointer-events-auto absolute box-border max-w-full rounded-2xl p-3.5"
    role="dialog"
    :aria-label="label"
  >
    <slot />
  </div>
</template>
