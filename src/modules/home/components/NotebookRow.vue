<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import IconButton from '@/components/shared/IconButton.vue'
import { t } from '@/config/i18n'
import type { RecentItem } from '../composables/useRecents'
import RecentButton from './RecentButton.vue'

defineProps<{ item: RecentItem; removal: NonNullable<RecentItem['removal']> }>()

/** apagar não tem volta: a linha vira uma pergunta */
const isAsking = ref(false)
const cancelButton = useTemplateRef('cancel')

async function ask() {
  isAsking.value = true
  await nextTick()
  cancelButton.value?.focus()
}
</script>

<template>
  <div
    v-if="isAsking"
    class="flex flex-col gap-2.5 rounded-xl bg-fill px-3.5 py-3"
    role="alertdialog"
    :aria-label="item.name"
    @keydown.esc.stop.prevent="isAsking = false"
  >
    <div>
      <div class="one-line text-[15px] font-[550]">{{ item.name }}</div>
      <div class="text-[13px]/[1.45] text-sub">{{ removal.question }}</div>
    </div>
    <div class="flex gap-2">
      <button class="h-8.5 rounded-[9px] bg-danger/10 px-3.5 font-[550] text-danger" @click="removal.confirm()">
        {{ t('Apagar') }}
      </button>
      <button ref="cancel" class="h-8.5 rounded-[9px] px-3.5 font-[550]" @click="isAsking = false">
        {{ t('Cancelar') }}
      </button>
    </div>
  </div>
  <div v-else class="group relative flex min-w-0 flex-none">
    <RecentButton :item="item" class="min-w-0 flex-1 pr-12" />
    <IconButton
      class="absolute top-[calc(50%-18px)] right-2 text-sub opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      :label="t('Apagar “{0}” deste navegador', item.name)"
      @click="ask"
    >
      <AppIcon name="trash" :size="18" />
    </IconButton>
  </div>
</template>
