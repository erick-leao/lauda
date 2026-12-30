<script setup lang="ts">
import ChevronDownIcon from '@/components/shared/ChevronDownIcon.vue'
import type { BarItem } from '../types/diagram-editor.types'
import ColorSwatch from './ColorSwatch.vue'
import ShapeIcon from './ShapeIcon.vue'

defineProps<{ label: string; items: BarItem[]; x: number; top: number }>()

const padding = ({ text, panel }: BarItem) => {
  if (text) return 'gap-1.75 px-2.5'
  return panel ? 'gap-1 pr-1.25 pl-1.75' : 'gap-1'
}
</script>

<template>
  <div
    data-floating
    class="glass absolute z-3 flex w-max max-w-[calc(100%-16px)] -translate-x-1/2 flex-wrap items-center justify-center gap-0.5 rounded-[13px] p-1"
    role="toolbar"
    :aria-label="label"
    :style="{ left: `${x}px`, top: `${top}px` }"
  >
    <button
      v-for="item in items"
      :key="item.panel ?? item.icon"
      class="flex h-9 min-w-9 items-center justify-center rounded-[9px] text-[13px] font-semibold whitespace-nowrap"
      :class="[padding(item), { on: item.isOn, 'text-danger': item.isDanger }]"
      :aria-label="item.label"
      :title="item.label"
      @click="item.run"
    >
      <ColorSwatch v-if="item.swatch" :swatch="item.swatch" class="size-4.5" />
      <ShapeIcon v-if="item.icon" :path="item.icon" :width="22" :height="18" :stroke="1.7" />
      <span v-if="item.text">{{ item.text }}</span>
      <ChevronDownIcon v-if="item.panel" />
    </button>
  </div>
</template>
