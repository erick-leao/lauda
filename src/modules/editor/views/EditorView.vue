<script setup lang="ts">
import { useAppStore } from '@/stores/app.store'
import DiagramPopover from '../components/DiagramPopover.vue'
import FormatToolbar from '../components/FormatToolbar.vue'
import ImagePopover from '../components/ImagePopover.vue'
import LinkSuggestions from '../components/LinkSuggestions.vue'
import MorePopover from '../components/MorePopover.vue'
import NoticeBar from '../components/NoticeBar.vue'
import SourcePane from '../components/SourcePane.vue'
import TablePopover from '../components/TablePopover.vue'
import VisualPane from '../components/VisualPane.vue'
import { useEditor } from '../composables/useEditor'
import { useEditorStore } from '../stores/editor.store'

const app = useAppStore()
const editor = useEditorStore()
const { links } = useEditor()
</script>

<template>
  <div class="relative flex min-w-0 flex-1" :class="{ 'flex-col': !app.isWide }">
    <SourcePane v-if="editor.showsSource" />
    <VisualPane v-if="editor.showsVisual" />
    <div class="pointer-events-none absolute inset-x-3 bottom-4.5 flex justify-center">
      <FormatToolbar />
      <TablePopover v-if="app.popover === 'table'" />
      <ImagePopover v-if="app.popover === 'image'" />
      <DiagramPopover v-if="app.popover === 'diagram'" />
      <MorePopover v-if="app.popover === 'more'" />
      <LinkSuggestions v-if="links.suggestions.value.length" />
      <NoticeBar v-if="app.question || app.notice" />
    </div>
  </div>
</template>
