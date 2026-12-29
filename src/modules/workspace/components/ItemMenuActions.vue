<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import type { IconName } from '@/config/icons'
import { isMac } from '@/config/platform'
import type { FileRow } from '../services/file-tree'
import { useDocumentsStore } from '../stores/documents.store'
import { useItemMenuStore } from '../stores/item-menu.store'
import { useItemActions } from '../composables/useItemActions'

const props = defineProps<{ row: FileRow }>()
const documents = useDocumentsStore()
const menu = useItemMenuStore()
const { removeLabel } = useItemActions()

interface Action {
  label: string
  icon: IconName
  shortcut?: string
  isDanger?: boolean
  run: () => void
}

const actions: Action[] = [
  {
    label: t('Renomear'),
    icon: 'rename',
    shortcut: 'F2',
    run: () => documents.startRenaming(props.row.type, props.row.path),
  },
  { label: t('Mover para…'), icon: 'move', run: () => (menu.step = 'move') },
  {
    label: removeLabel.value,
    icon: 'trash',
    shortcut: isMac ? '⌘⌫' : 'Del',
    isDanger: true,
    run: () => (menu.step = 'remove'),
  },
]

const list = useTemplateRef('list')
const buttons = () => [...list.value!.querySelectorAll('button')]
onMounted(() => buttons()[0].focus({ preventScroll: true }))

function step(by: 1 | -1) {
  const all = buttons()
  const at = all.indexOf(document.activeElement as HTMLButtonElement)
  all[(at + by + all.length) % all.length].focus()
}
</script>

<template>
  <div ref="list" class="flex flex-col" @keydown.down.prevent.stop="step(1)" @keydown.up.prevent.stop="step(-1)">
    <div class="one-line px-2.25 pt-1.25 pb-1.5 text-[13px] font-semibold text-sub">{{ row.name }}</div>
    <template v-for="action in actions" :key="action.icon">
      <div v-if="action.isDanger" class="mx-2.25 my-1 border-t border-line" />
      <button
        role="menuitem"
        class="flex h-9 flex-none items-center gap-2.25 rounded-lg px-2.25 text-left focus-visible:-outline-offset-2"
        :class="{ 'text-danger': action.isDanger }"
        @click="action.run()"
      >
        <AppIcon :name="action.icon" :size="18" class="flex-none" :class="{ 'text-act': !action.isDanger }" />
        <span class="flex-1">{{ action.label }}</span>
        <span v-if="action.shortcut" class="text-[12px] text-sub">{{ action.shortcut }}</span>
      </button>
    </template>
  </div>
</template>
