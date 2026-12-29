<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { sizeOfContent } from '../composables/usePanelPlace'
import type { PanelContent } from '../types/diagram-editor.types'
import ColorSwatch from './ColorSwatch.vue'
import PanelFrame from './PanelFrame.vue'
import ShapeIcon from './ShapeIcon.vue'

const props = defineProps<{ content: PanelContent }>()
const { viewport } = useDiagramParts()

const size = computed(() => sizeOfContent(props.content, viewport.size.width))
const width = computed(() => {
  const { columns } = props.content
  if (columns === 3) return { width: `${size.value.width}px` }
  return columns === 1 ? { minWidth: `${size.value.width}px`, maxWidth: '270px' } : {}
})
const grid = computed(() => ({
  gridTemplateColumns: `repeat(${props.content.columns}, ${props.content.layout === 'icons' ? '54px' : 'auto'})`,
}))

const OPTION_CLASS = {
  list: 'flex min-h-10 items-center gap-2.5 pr-3 pl-2.25 text-left font-medium whitespace-nowrap',
  icons: 'grid h-9.5 w-13.5 place-items-center',
  colors: 'grid size-9 place-items-center',
}
</script>

<template>
  <PanelFrame :title="content.title" :size="size" :style="width">
    <template v-for="section in content.sections" :key="section.title">
      <div v-if="section.title" class="flex justify-between gap-3 px-2 pt-2 pb-1.5 text-[13px] font-semibold text-sub">
        <span>{{ section.title }}</span>
        <span class="font-medium text-ink">{{ section.value }}</span>
      </div>
      <div class="grid gap-0.5" :style="grid">
        <button
          v-for="option in section.options"
          :key="option.label"
          class="rounded-[9px]"
          :class="[OPTION_CLASS[content.layout], { on: option.isOn }]"
          :aria-label="option.label"
          :title="option.label"
          @click="option.run"
        >
          <ColorSwatch v-if="option.swatch" :swatch="option.swatch" class="size-6" />
          <ShapeIcon v-if="option.icon" :path="option.icon" class="flex-none" />
          <span v-if="content.layout === 'list'">{{ option.label }}</span>
          <span v-if="option.since" class="ml-auto text-[11.5px] font-medium text-sub" :title="t('Versão do Mermaid')">
            {{ option.since }}+
          </span>
        </button>
      </div>
    </template>
    <div v-if="content.stepper" class="mx-1 mt-1.5 mb-0.5 flex items-center gap-1 rounded-[10px] bg-fill p-0.75">
      <button
        class="h-8.5 w-9 rounded-lg text-[18px]"
        :aria-label="t('Passo anterior')"
        :disabled="!content.stepper.canDecrease"
        @click="content.stepper.decrease"
      >
        −
      </button>
      <span class="flex-1 text-center font-semibold tabular-nums">{{ content.stepper.label }}</span>
      <button
        class="h-8.5 w-9 rounded-lg text-[18px]"
        :aria-label="t('Próximo passo')"
        @click="content.stepper.increase"
      >
        +
      </button>
    </div>
    <p v-if="content.help" class="mx-2 mt-2 mb-1 max-w-60 text-[13px]/[1.42] text-sub">{{ content.help }}</p>
  </PanelFrame>
</template>
