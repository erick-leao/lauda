<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { useNotebooksStore } from '../stores/notebooks.store'

const notebooks = useNotebooksStore()
const current = computed(() => notebooks.current)
</script>

<template>
  <!-- o caderno de exemplo não está guardado em lugar nenhum: não há o que baixar -->
  <div v-if="current" class="bx flex flex-none flex-col gap-2 border-t border-line p-2.5">
    <button
      class="flex h-10 items-center justify-center gap-2 rounded-[10px] font-[550]"
      :class="
        current.hasChanges
          ? 'bg-accent text-white hover:bg-[color-mix(in_srgb,var(--ac)_88%,#000)]'
          : 'bg-fill hover:bg-[color-mix(in_srgb,var(--ink)_11%,var(--bg))]'
      "
      :disabled="notebooks.isDownloading"
      @click="notebooks.download(current.name)"
    >
      <AppIcon name="download" :size="18" class="flex-none" />
      <span>{{ notebooks.isDownloading ? t('Preparando o ZIP…') : t('Baixar ZIP') }}</span>
    </button>
    <p class="m-0 px-1 text-center text-[12px]/[1.4] text-sub" aria-live="polite">
      {{ current.hasChanges ? t('Há mudanças por baixar.') : t('Nenhuma mudança por baixar.') }}
    </p>
  </div>
</template>
