<script setup lang="ts">
import { t } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import { useEditorParts } from '../composables/useEditor'
import { useEditorStore } from '../stores/editor.store'

const app = useAppStore()
const editor = useEditorStore()
const { surface, scroll, sourceEvents } = useEditorParts()
const { source, sourceColors, sourceScroller } = surface
</script>

<template>
  <div
    :ref="(element) => (sourceScroller = element as HTMLElement | null)"
    class="isolate min-h-0 min-w-0 flex-[1_1_0] overflow-y-auto"
    :class="[editor.showsVisual ? ['bg-side border-line', app.isWide ? 'border-r' : 'border-b'] : 'bg-page']"
    @scroll="scroll.onScroll('source')"
    @mouseenter="scroll.setLeader('source')"
  >
    <div class="mx-auto max-w-[820px] pt-10 pr-7 pb-30 pl-2">
      <!-- o campo é transparente: o que se vê é o mesmo texto, colorido, atrás dele -->
      <div class="src">
        <div :ref="(element) => (sourceColors = element as HTMLElement | null)" aria-hidden="true" />
        <textarea
          :ref="(element) => (source = element as HTMLTextAreaElement | null)"
          :aria-label="t('Código Markdown')"
          spellcheck="false"
          @input="sourceEvents.onInput"
          @keydown="sourceEvents.onKeyDown"
          @click="sourceEvents.onClick"
        />
      </div>
    </div>
  </div>
</template>
