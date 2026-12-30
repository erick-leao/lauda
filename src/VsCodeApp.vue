<script setup lang="ts">
// O Lauda numa aba do VS Code: um documento só, sem a lista de arquivos, a busca e a tela inicial.
import { useWindowEvent } from '@/composables/useWindowEvent'
import AppLayout from '@/layouts/AppLayout.vue'
import AppHeader from '@/layouts/partials/AppHeader.vue'
import { DiagramEditor } from '@/modules/diagram'
import { EditorView, ModeSwitch, useDiagramTrail, useEditorStore } from '@/modules/editor'
import { OutlinePanel, useOutlineStore } from '@/modules/outline'
import { SettingsDialog } from '@/modules/settings'
import { useDocumentsStore, useVsCodeFolder } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { swallow } from '@/utils/dom'

const app = useAppStore()
const documents = useDocumentsStore()
const editor = useEditorStore()
const outline = useOutlineStore()
const { diagram, targets, followLink, goBack, addDetail, closeDiagram } = useDiagramTrail()
const { isReady } = useVsCodeFolder()

useWindowEvent('resize', () => {
  app.windowWidth = window.innerWidth
})
useWindowEvent('keydown', (e) => {
  if (e.key === 'Escape' && !app.openDiagram && app.dismiss()) swallow(e)
})
</script>

<template>
  <AppLayout v-if="isReady">
    <template #header>
      <AppHeader :has-line="editor.hasHeaderLine" :is-outline-open="outline.isOpen" @toggle-outline="outline.toggle">
        <!-- no lugar do caminho até o documento, que o VS Code já mostra: os modos ficam no meio -->
        <template #navigation><div class="flex-[1_1_0]" /></template>
        <template #modes><ModeSwitch /></template>
      </AppHeader>
    </template>
    <EditorView />
    <OutlinePanel v-if="outline.isOpen" />
    <template #overlays>
      <DiagramEditor
        v-if="diagram"
        :key="diagram.key"
        :source="diagram.source"
        :can-edit="diagram.canEdit"
        :name="diagram.name"
        :trail="diagram.trail"
        :documents="targets"
        :resolve-image="documents.imageAddress"
        @change="editor.changeDiagram"
        @follow="followLink"
        @back="goBack"
        @detail="addDetail"
        @close="closeDiagram"
      />
      <SettingsDialog v-if="app.isSettingsOpen" />
    </template>
  </AppLayout>
</template>
