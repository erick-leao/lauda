<script setup lang="ts">
import { useWindowEvent } from '@/composables/useWindowEvent'
import AppLayout from '@/layouts/AppLayout.vue'
import AppHeader from '@/layouts/partials/AppHeader.vue'
import { DiagramEditor } from '@/modules/diagram'
import { EditorView, ModeSwitch, useEditorStore } from '@/modules/editor'
import { HomeView } from '@/modules/home'
import { OutlinePanel, useOutlineStore } from '@/modules/outline'
import { ExportPdfButton, usePdfShortcut } from '@/modules/pdf'
import { SearchDialog, useSearchShortcut } from '@/modules/search'
import {
  DocumentNavigation,
  FileSidebar,
  ItemMenu,
  NewItemMenu,
  useBrowserFolder,
  useDesktopFolder,
  useDocumentsStore,
  useFollowLink,
  useMacMenu,
  useWorkspaceShortcuts,
} from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { swallow } from '@/utils/dom'
import { isExternal } from '@/utils/url'

const app = useAppStore()
const documents = useDocumentsStore()
const editor = useEditorStore()
const outline = useOutlineStore()
const follow = useFollowLink()

useDesktopFolder()
useBrowserFolder()
useWorkspaceShortcuts()
useSearchShortcut()
usePdfShortcut()
useMacMenu()

/** um site abre no navegador; para outro documento, o diagrama sai da frente */
function followFromDiagram(url: string) {
  if (!isExternal(url)) app.openDiagram = null
  follow({ url })
}

useWindowEvent('resize', () => {
  app.windowWidth = window.innerWidth
})
useWindowEvent('keydown', (e) => {
  if (e.key === 'Escape' && !app.isHomeOpen && !app.openDiagram && app.dismiss()) swallow(e)
})
</script>

<template>
  <AppLayout>
    <template #sidebar><FileSidebar /></template>
    <template #header>
      <AppHeader :has-line="editor.hasHeaderLine" :is-outline-open="outline.isOpen" @toggle-outline="outline.toggle">
        <template #navigation><DocumentNavigation /></template>
        <template #modes><ModeSwitch /></template>
        <template #actions><ExportPdfButton /></template>
      </AppHeader>
    </template>
    <EditorView />
    <OutlinePanel v-if="outline.isOpen" />
    <template #overlays>
      <SearchDialog v-if="app.isSearchOpen" />
      <NewItemMenu v-if="app.popover === 'new-item'" />
      <ItemMenu v-if="app.popover === 'item'" />
      <DiagramEditor
        v-if="app.openDiagram"
        :source="app.openDiagram.source"
        :can-edit="app.openDiagram.canEdit"
        :name="documents.title"
        :documents="documents.linkTargets"
        :resolve-image="documents.imageAddress"
        @change="editor.changeDiagram"
        @follow="followFromDiagram"
        @close="app.openDiagram = null"
      />
      <HomeView v-if="app.isHomeOpen" />
    </template>
  </AppLayout>
</template>
