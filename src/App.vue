<script setup lang="ts">
import { useWindowEvent } from '@/composables/useWindowEvent'
import AppLayout from '@/layouts/AppLayout.vue'
import AppHeader from '@/layouts/partials/AppHeader.vue'
import { DiagramEditor } from '@/modules/diagram'
import { EditorView, ModeSwitch, useDiagramTrail, useEditorStore } from '@/modules/editor'
import { HomeView } from '@/modules/home'
import { MascotLayer, useMascotStore } from '@/modules/mascot'
import { OutlinePanel, useOutlineStore } from '@/modules/outline'
import { ExportPdfButton, usePdfShortcut } from '@/modules/pdf'
import { SearchDialog, useSearchShortcut } from '@/modules/search'
import { SettingsDialog, useSettingsShortcut } from '@/modules/settings'
import {
  DocumentNavigation,
  FileSidebar,
  ItemMenu,
  NewItemMenu,
  useBrowserFolder,
  useDesktopFolder,
  useDocumentsStore,
  useMacMenu,
  useWorkspaceShortcuts,
} from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import { swallow } from '@/utils/dom'

const app = useAppStore()
const documents = useDocumentsStore()
const editor = useEditorStore()
const outline = useOutlineStore()
const mascot = useMascotStore()
const { diagram, targets, followLink, goBack, addDetail, closeDiagram } = useDiagramTrail()

useDesktopFolder()
useBrowserFolder()
useWorkspaceShortcuts()
useSearchShortcut()
useSettingsShortcut()
usePdfShortcut()
useMacMenu()

useWindowEvent('resize', () => {
  app.windowWidth = window.innerWidth
})
useWindowEvent('keydown', (e) => {
  if (e.key !== 'Escape' || (!app.isSettingsOpen && (app.isHomeOpen || app.openDiagram))) return
  if (app.dismiss()) swallow(e)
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
      <MascotLayer v-if="mascot.settings.isVisible" />
      <SearchDialog v-if="app.isSearchOpen" />
      <NewItemMenu v-if="app.popover === 'new-item'" />
      <ItemMenu v-if="app.popover === 'item'" />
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
      <HomeView v-if="app.isHomeOpen" />
      <SettingsDialog v-if="app.isSettingsOpen" />
    </template>
  </AppLayout>
</template>
