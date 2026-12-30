<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import { swallow } from '@/utils/dom'
import { useEditorParts } from '../composables/useEditor'
import { TOOLBAR_ITEMS } from '../services/toolbar-items'
import { useEditorStore } from '../stores/editor.store'
import type { TextFormat, Tool } from '../types/editor.types'

const app = useAppStore()
const editor = useEditorStore()
const { surface, links, toolbar } = useEditorParts()
const { toolbar: bar } = surface
const { typed } = links

const isOn = (tool: Tool) => app.popover === tool || !!editor.formats[tool as TextFormat]

/** o foco vai para o campo assim que ele aparece */
const vFocus = { mounted: (element: HTMLElement) => element.focus() }

const isComposing = ref(false)
function onLinkKey(e: KeyboardEvent) {
  if (isComposing.value) return
  if (e.key === 'Enter') {
    e.preventDefault()
    links.apply()
  } else if (e.key === 'Escape') {
    swallow(e)
    links.close()
  }
}
</script>

<template>
  <div
    :ref="(element) => (bar = element as HTMLElement | null)"
    class="pointer-events-auto box-border flex max-w-full flex-wrap justify-center gap-0.5 rounded-[14px] bg-pop p-1.25 shadow-pop backdrop-blur-[20px]"
    role="toolbar"
    data-seat="bar"
    :aria-label="t('Formatação')"
  >
    <template v-if="links.isOpen.value">
      <label class="flex items-center gap-2 pl-2.5">
        <span>{{ t('Link') }}</span>
        <input
          v-model="typed"
          v-focus
          class="q h-9 w-65 max-w-[46vw] border-0 bg-transparent font-[inherit] text-[15px] text-ink"
          :placeholder="t('Endereço ou nome do documento')"
          @compositionstart="isComposing = true"
          @compositionend="isComposing = false"
          @keydown="onLinkKey"
        />
      </label>
      <button class="h-9 rounded-[9px] px-3.5 font-semibold text-act" @click="links.apply">{{ t('Aplicar') }}</button>
    </template>
    <template v-else>
      <button
        v-for="item in TOOLBAR_ITEMS"
        :key="item.tool"
        class="grid h-9 min-w-9 place-items-center rounded-[9px] text-[13px] font-[650]"
        :class="{ on: isOn(item.tool) }"
        :data-k="item.tool"
        :aria-label="item.label"
        :title="item.label"
        @mousedown.prevent
        @click="toolbar.run(item.tool, $event)"
      >
        <AppIcon v-if="item.icon" :path="item.icon" :stroke="1.6" />
        <span v-else>{{ item.text }}</span>
      </button>
    </template>
  </div>
</template>
