<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import AppLogo from '@/components/shared/AppLogo.vue'
import IconButton from '@/components/shared/IconButton.vue'
import { t } from '@/config/i18n'
import { isBrowser, shortcutLabel } from '@/config/platform'
import { useAppStore } from '@/stores/app.store'
import { breadcrumb, folderOf } from '@/utils/path'
import { useFileList } from '../composables/useFileList'
import { useFolderCommands } from '../composables/useFolderCommands'
import { useItemActions } from '../composables/useItemActions'
import { useRowDrag } from '../composables/useRowDrag'
import { useDocumentsStore } from '../stores/documents.store'
import { useItemMenuStore } from '../stores/item-menu.store'
import { useNewItemMenuStore } from '../stores/new-item-menu.store'
import type { FileRow as Row } from '../services/file-tree'
import DownloadPanel from './DownloadPanel.vue'
import DragLabel from './DragLabel.vue'
import FileRow from './FileRow.vue'
import NameInput from './NameInput.vue'

const app = useAppStore()
const documents = useDocumentsStore()
const newItemMenu = useNewItemMenuStore()
const itemMenu = useItemMenuStore()
const { openFolder, openZip } = useFolderCommands()
const list = useTemplateRef<HTMLElement>('list')
const { open, create, cancel, openMenu, onRowKey } = useFileList(list)
const { rename, move, nameOfFolder } = useItemActions()
const { dragged, pointer, target, onPointerDown } = useRowDrag(list, move)

/** a pasta do documento aberto, que recebe o próximo */
const currentFolder = computed(() => folderOf(documents.path))
const newDocumentLabel = computed(() =>
  t('Novo documento em {0}', currentFolder.value ? breadcrumb(currentFolder.value) : documents.folderName),
)

/** dentro de um documento só cabem documentos; dentro de uma pasta, a pessoa escolhe */
function add(row: Row, e: MouseEvent) {
  if (row.type === 'document') documents.startCreating('document', row.path)
  else newItemMenu.toggle(e.currentTarget as Element, row.path)
}

const isSame = (row: Row, other: { type: string; path: string } | null) =>
  row.type === other?.type && row.path === other.path
</script>

<template>
  <nav
    class="box-border flex w-62 flex-none flex-col border-r border-line bg-side"
    :class="{ 'absolute inset-y-0 left-0 z-5 shadow-pop': !app.isWide, '[&_.ad]:hidden [&_.mn]:hidden': dragged }"
    :aria-label="t('Arquivos')"
  >
    <!-- no Mac os botões da janela ocupam uma linha só deles -->
    <div
      class="lado flex h-13 flex-none items-center justify-between gap-1.25 pr-2.5 pl-2.75 mac:h-auto mac:flex-wrap mac:gap-y-1.5 mac:pt-2 mac:pb-1 mac:before:flex-[1_0_calc(100%-82px)] mac:before:content-['']"
    >
      <IconButton
        :label="t('Tela inicial do Lauda')"
        :title="t('Tela inicial')"
        class="mac:order-1"
        is-narrow
        @click="app.goHome()"
      >
        <AppLogo />
      </IconButton>
      <strong
        class="one-line flex-1 rounded-md text-[15px] font-[650] mac:order-1"
        :class="{ 'bg-soft text-act': target === '' }"
        data-folder=""
      >
        {{ documents.folderName }}
      </strong>
      <IconButton v-if="isBrowser" :label="t('Abrir ZIP')" @click="openZip">
        <AppIcon name="folder" />
      </IconButton>
      <IconButton v-else :label="t('Abrir pasta do computador')" :title="t('Abrir pasta')" @click="openFolder">
        <AppIcon name="folder" />
      </IconButton>
      <IconButton :label="newDocumentLabel" @click="documents.startCreating('document', currentFolder)">
        <AppIcon name="write" />
      </IconButton>
    </div>
    <button
      class="mx-2.5 mb-3.5 flex h-9 flex-none items-center gap-2 rounded-[9px] bg-fill px-2.5 text-sub"
      @click="app.isSearchOpen = true"
    >
      <AppIcon path="M11 11l3 3M12 7A5 5 0 1 1 2 7a5 5 0 0 1 10 0z" :size="16" :box="16" />
      <span class="flex-1 text-left">{{ t('Buscar') }}</span>
      <span class="text-[12px]">{{ shortcutLabel('K') }}</span>
    </button>
    <div ref="list" data-seat="list" class="flex flex-1 flex-col gap-px overflow-y-auto px-2.5 pb-4">
      <template v-for="row in documents.rows" :key="row.type === 'input' ? 'input' : row.type + row.path">
        <NameInput
          v-if="row.type === 'input'"
          :label="row.kind === 'folder' ? t('Nome da pasta') : t('Nome do documento')"
          :depth="row.depth"
          @finish="create"
          @cancel="cancel"
        />
        <NameInput
          v-else-if="isSame(row, documents.renaming)"
          :label="t('Novo nome de {0}', row.name)"
          :depth="row.depth"
          :initial-name="row.name"
          @finish="rename(row, $event)"
          @cancel="documents.renaming = null"
        />
        <FileRow
          v-else
          :row="row"
          :is-highlighted="row.path === documents.highlighted"
          :is-add-open="row.type === 'folder' && newItemMenu.isOpenFor(row.path)"
          :is-menu-open="itemMenu.isOpenFor(row)"
          :is-drop-target="target === row.path"
          :is-dragged="isSame(row, dragged)"
          @open="open(row)"
          @toggle="documents.toggleFolder(row.path)"
          @add="add(row, $event)"
          @menu="openMenu(row, $event)"
          @grab="onPointerDown(row, $event)"
          @keydown="onRowKey(row, $event)"
        />
      </template>
      <button
        class="pop addr mt-2.5 flex min-h-8.5 flex-none items-center gap-1.25 rounded-lg pr-2 pl-1.25 text-left text-[13px] font-[550] hover:text-act"
        :class="[newItemMenu.isOpenFor('') ? 'op text-act' : 'text-sub', { 'bg-soft text-act': target === '' }]"
        data-folder=""
        @click="newItemMenu.toggle($event.currentTarget as Element, '')"
      >
        <AppIcon path="M7 2.5v9M2.5 7h9" :size="14" :box="14" :stroke="1.6" class="flex-none" />
        <span class="one-line">{{ t('Novo em {0}', documents.folderName) }}</span>
      </button>
    </div>
    <DownloadPanel v-if="isBrowser" />
    <DragLabel
      v-if="dragged"
      :row="dragged"
      :pointer="pointer"
      :destination="target === null ? null : nameOfFolder(target)"
    />
  </nav>
</template>
