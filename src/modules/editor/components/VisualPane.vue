<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { PAGE_WIDTHS, TEXT_SIZES } from '@/config/theme'
import { countWords, minutesToRead } from '@/modules/markdown'
import { useDocumentsStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { breadcrumb } from '@/utils/path'
import { useEditorParts } from '../composables/useEditor'
import CodeBlockTools from './CodeBlockTools.vue'
import FormulaPanel from './FormulaPanel.vue'
import LanguageMenu from './LanguageMenu.vue'
import TableTools from './TableTools.vue'

const app = useAppStore()
const documents = useDocumentsStore()
const { surface, scroll, codeBlocks, visualEvents } = useEditorParts()
const { visual, page, visualScroller } = surface

const eyebrow = computed(() => {
  const minutes = t('{0} min de leitura', minutesToRead(countWords(documents.content)))
  return documents.folder ? `${breadcrumb(documents.folder)}  ·  ${minutes}` : minutes
})
const pageStyle = computed(() => ({
  maxWidth: PAGE_WIDTHS[app.look.width] + 'px',
  '--fs': TEXT_SIZES[app.look.size] + 'px',
}))
</script>

<template>
  <div
    :ref="(element) => (visualScroller = element as HTMLElement | null)"
    class="isolate min-h-0 min-w-0 flex-[1_1_0] overflow-y-auto"
    @scroll="scroll.onScroll('visual')"
    @mouseenter="scroll.setLeader('visual')"
  >
    <div
      :ref="(element) => (page = element as HTMLElement | null)"
      class="relative mx-auto"
      :class="app.isWide ? 'px-10 pt-11 pb-35' : 'px-6 pt-6.5 pb-32.5'"
      :style="pageStyle"
      @mousemove="visualEvents.onMouseMove"
      @mouseleave="visualEvents.onMouseLeave"
    >
      <div class="pb-4.5 text-[13px] font-[550] whitespace-pre-wrap text-sub">{{ eyebrow }}</div>
      <!-- o conteúdo é escrito por useVisualDocument, e não por este template: é um texto que a pessoa edita -->
      <div
        :ref="(element) => (visual = element as HTMLElement | null)"
        class="doc"
        :data-look="app.look.style"
        role="textbox"
        aria-multiline="true"
        :aria-label="t('Documento')"
        contenteditable="true"
        spellcheck="false"
        @beforeinput="visualEvents.onBeforeInput"
        @input="visualEvents.onInput"
        @keydown="visualEvents.onKeyDown"
        @keyup="visualEvents.onCaretMove"
        @mouseup="visualEvents.onCaretMove"
        @click="visualEvents.onClick"
        @paste="visualEvents.onPaste"
        @dragover="visualEvents.onDragOver"
        @drop="visualEvents.onDrop"
      />
      <TableTools />
      <CodeBlockTools v-if="codeBlocks.hovered.value" :block="codeBlocks.hovered.value" />
      <LanguageMenu
        v-if="app.popover === 'language' && codeBlocks.menu.value"
        :menu="codeBlocks.menu.value"
        @choose="codeBlocks.chooseLanguage"
      />
      <FormulaPanel v-if="app.popover === 'formula'" />
    </div>
  </div>
</template>
