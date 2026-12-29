<script setup lang="ts">
import { useDiagramParts } from '../composables/useDiagramEditor'
import type { PanelSize } from '../composables/usePanelPlace'

const props = defineProps<{
  title: string
  /** o tamanho esperado, que decide onde o painel se abre */
  size: PanelSize
}>()

const { placePanel } = useDiagramParts()
const place = placePanel(() => props.size)
</script>

<template>
  <div
    data-floating
    class="glass absolute z-4 box-border overflow-y-auto rounded-[14px] p-2"
    role="dialog"
    :aria-label="title"
    :style="place"
  >
    <div v-if="title" class="px-2 pt-0.5 pb-2 text-[13px] font-semibold text-sub">{{ title }}</div>
    <slot />
  </div>
</template>
