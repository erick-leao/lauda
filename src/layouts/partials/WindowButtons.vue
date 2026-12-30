<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { useWindowControls } from '@/composables/useWindowControls'
import { t } from '@/config/i18n'

const { isMaximized, minimize, toggleMaximize, close } = useWindowControls()

const MAXIMIZE = 'M1.5 1.5h9v9h-9z'
/** duas janelas, uma atrás da outra */
const RESTORE = 'M1.5 3.5h7v7h-7zM3.5 3.5v-2h7v7h-2'

const buttons = computed(() => [
  { id: 'minimize', label: t('Minimizar'), path: 'M1.5 6h9', run: minimize },
  {
    id: 'maximize',
    label: isMaximized.value ? t('Restaurar') : t('Maximizar'),
    path: isMaximized.value ? RESTORE : MAXIMIZE,
    run: toggleMaximize,
  },
  { id: 'close', label: t('Fechar'), path: 'M1.5 1.5l9 9M10.5 1.5l-9 9', run: close, isClose: true },
])
</script>

<template>
  <div class="jans absolute top-0 right-0 z-40 flex h-13 items-center gap-0.5 pr-2 mac:hidden">
    <button
      v-for="button in buttons"
      :key="button.id"
      class="grid h-9 w-9.5 place-items-center rounded-lg text-sub"
      :class="{ 'hover:bg-[#d92d20] hover:text-white': button.isClose }"
      :aria-label="button.label"
      :title="button.label"
      tabindex="-1"
      @click="button.run"
    >
      <AppIcon
        :path="button.path"
        :size="12"
        :box="12"
        :stroke="1.1"
        class="[stroke-linecap:butt] [stroke-linejoin:miter]"
      />
    </button>
  </div>
</template>
