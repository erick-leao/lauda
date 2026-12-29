<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { useMinimap } from '../composables/useMinimap'

const { drawing } = useDiagramParts()
const { isNeeded, visibleArea, goTo } = useMinimap()

const copy = useTemplateRef('copy')
watch(
  drawing.overview,
  (svg) => {
    if (!svg) return
    Object.assign(svg.style, { position: 'static', width: '100%', height: '100%', overflow: 'hidden' })
    copy.value!.replaceChildren(svg)
  },
  { flush: 'post' },
)

let isDragging = false
function follow(e: PointerEvent) {
  const rect = (e.currentTarget as Element).getBoundingClientRect()
  goTo({ x: e.clientX - rect.left, y: e.clientY - rect.top })
}
function onDown(e: PointerEvent) {
  isDragging = true
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  follow(e)
}
function onMove(e: PointerEvent) {
  if (e.buttons && isDragging) follow(e)
}
</script>

<template>
  <div
    data-floating
    class="glass absolute right-4 bottom-18 h-29 w-44 touch-none overflow-hidden rounded-xl"
    :class="{ invisible: !isNeeded }"
    :title="t('Visão geral')"
    @pointerdown.stop="onDown"
    @pointermove.stop="onMove"
  >
    <div ref="copy" class="pointer-events-none absolute inset-2" />
    <div
      class="pointer-events-none absolute rounded-sm shadow-[0_0_0_1.5px_var(--act),0_0_0_400px_color-mix(in_srgb,var(--bg)_55%,transparent)]"
      :style="visibleArea"
    />
  </div>
</template>
