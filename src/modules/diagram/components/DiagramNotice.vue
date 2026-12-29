<script setup lang="ts">
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'

const { changes } = useDiagramParts()
defineProps<{ text: string; canUndo: boolean }>()
</script>

<template>
  <div
    data-floating
    class="glass absolute top-3.5 left-1/2 flex max-w-[calc(100%-420px)] min-w-50 -translate-x-1/2 items-center gap-2.5 rounded-xl text-[13px]"
    :class="canUndo ? 'py-1.25 pr-1.5 pl-4' : 'pointer-events-none px-4 py-2.25'"
    role="status"
  >
    <span>{{ text }}</span>
    <button v-if="canUndo" class="h-7.5 rounded-lg px-2.5 font-semibold text-act" @click="changes.undo">
      {{ t('Desfazer') }}
    </button>
  </div>
</template>
