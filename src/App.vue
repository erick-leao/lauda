<script setup lang="ts">
import { useWindowEvent } from '@/composables/useWindowEvent'
import AppLayout from '@/layouts/AppLayout.vue'
import AppHeader from '@/layouts/partials/AppHeader.vue'
import { EditorView, ModeSwitch, useEditorStore } from '@/modules/editor'
import { HomeView } from '@/modules/home'
import { OutlinePanel, useOutlineStore } from '@/modules/outline'
import { SearchDialog, useSearchShortcut } from '@/modules/search'
import {
  DocumentNavigation,
  FileSidebar,
  NewItemMenu,
  useDesktopFolder,
  useMacMenu,
  useWorkspaceShortcuts,
} from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { swallow } from '@/utils/dom'

const app = useAppStore()
const editor = useEditorStore()
const outline = useOutlineStore()

useDesktopFolder()
useWorkspaceShortcuts()
useSearchShortcut()
useMacMenu()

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
      </AppHeader>
    </template>
    <EditorView />
    <OutlinePanel v-if="outline.isOpen" />
    <template #overlays>
      <SearchDialog v-if="app.isSearchOpen" />
      <NewItemMenu v-if="app.popover === 'new-item'" />
      <HomeView v-if="app.isHomeOpen" />
    </template>
  </AppLayout>
</template>
