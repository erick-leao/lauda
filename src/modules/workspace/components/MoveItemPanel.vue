<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { breadcrumb, folderOf } from '@/utils/path'
import { useItemActions } from '../composables/useItemActions'
import { buildRows, type FileRow } from '../services/file-tree'
import { canMoveTo } from '../services/moves'
import { useDocumentsStore } from '../stores/documents.store'

const props = defineProps<{ row: FileRow }>()
const documents = useDocumentsStore()
const { move } = useItemActions()

interface Place {
  path: string
  name: string
  depth: number
  isFolder: boolean
}

/** tudo o que pode guardar o item: a pasta aberta, as de dentro e os documentos */
const places = computed<Place[]>(() => {
  const rows = buildRows({
    documents: documents.documents,
    pages: documents.pages,
    emptyFolders: documents.emptyFolders,
    closedFolders: {},
    currentPath: '',
    creating: null,
  })
  return [
    { path: '', name: documents.folderName, depth: 0, isFolder: true },
    ...rows.flatMap((row) =>
      row.type === 'input' || row.path === props.row.path || row.path.startsWith(props.row.path + '/')
        ? []
        : [{ path: row.path, name: row.name, depth: row.depth + 1, isFolder: row.type === 'folder' }],
    ),
  ]
})

const typed = ref('')
/** sem acentos e maiúsculas, que a pessoa pode não digitar */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const found = computed(() => {
  const query = plain(typed.value.trim())
  return query ? places.value.filter(({ name }) => plain(name).includes(query)) : places.value
})
const isFiltering = computed(() => !!typed.value.trim())

const isHere = (path: string) => path === folderOf(props.row.path)

function chooseFirst() {
  const first = found.value.find(({ path }) => canMoveTo(props.row, path))
  if (isFiltering.value && first) move(props.row, first.path)
}

const input = useTemplateRef('input')
onMounted(() => input.value!.focus({ preventScroll: true }))
</script>

<template>
  <div class="one-line flex-none px-2.25 pt-1.25 pb-1.5 text-[13px] font-semibold text-sub">
    {{ t('Mover “{0}” para…', row.name) }}
  </div>
  <input
    ref="input"
    v-model="typed"
    class="q mx-1 mb-1.5 box-border h-8.5 flex-none rounded-[9px] border-0 bg-fill px-2.5 text-ink outline-0 [font:inherit] placeholder:text-sub"
    :aria-label="t('Procurar pasta ou documento')"
    :placeholder="t('Procurar pasta ou documento')"
    autocomplete="off"
    spellcheck="false"
    @keydown.enter.prevent.stop="chooseFirst"
  />
  <div class="flex min-h-0 flex-col overflow-y-auto">
    <button
      v-for="place in found"
      :key="place.path + place.isFolder"
      class="flex min-h-8.5 flex-none items-center gap-2 rounded-lg pr-2.25 text-left focus-visible:-outline-offset-2 disabled:text-sub"
      :style="{ paddingLeft: 9 + (isFiltering ? 0 : place.depth * 16) + 'px' }"
      :data-place="place.path"
      :disabled="isHere(place.path)"
      @click="move(row, place.path)"
    >
      <AppIcon :name="place.isFolder ? 'folder' : 'file'" :size="16" class="flex-none text-sub" />
      <span class="one-line min-w-0">{{ place.name }}</span>
      <span v-if="isHere(place.path)" class="ml-auto flex-none text-[12px] text-sub">{{ t('Já está aqui') }}</span>
      <span v-else-if="isFiltering && folderOf(place.path)" class="one-line min-w-0 flex-1 text-[12px] text-sub">
        {{ breadcrumb(folderOf(place.path)) }}
      </span>
    </button>
    <div v-if="!found.length" class="px-2.25 py-2.5 text-sub">{{ t('Nada com esse nome.') }}</div>
  </div>
</template>
