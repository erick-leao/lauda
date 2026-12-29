<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import type { IconName } from '@/config/icons'
import { useDocumentsStore } from '../stores/documents.store'
import { useNewItemMenuStore } from '../stores/new-item-menu.store'
import type { ItemKind } from '../types/workspace.types'

const documents = useDocumentsStore()
const menu = useNewItemMenuStore()

const items: { kind: ItemKind; label: string; icon: IconName }[] = [
  { kind: 'document', label: t('Documento'), icon: 'newDocument' },
  { kind: 'folder', label: t('Pasta'), icon: 'newFolder' },
]
const title = computed(() => t('Criar em {0}', menu.folder.split('/').pop() || documents.folderName))
</script>

<template>
  <div
    class="pop glass absolute z-7 box-border flex w-52.5 flex-col rounded-[13px] p-1.5"
    role="menu"
    :aria-label="title"
    :style="{ left: menu.position.x + 'px', top: menu.position.y + 'px' }"
  >
    <div class="one-line px-2.25 pt-1.25 pb-1.5 text-[13px] font-semibold text-sub">{{ title }}</div>
    <button
      v-for="item in items"
      :key="item.kind"
      role="menuitem"
      class="flex h-9 items-center gap-2.25 rounded-lg px-2.25 text-left"
      @click="documents.startCreating(item.kind, menu.folder)"
    >
      <AppIcon :name="item.icon" :size="18" class="flex-none text-act" />
      <span>{{ item.label }}</span>
    </button>
  </div>
</template>
