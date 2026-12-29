<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { appWindow } from '@/services/native/window'

const buttons = [
  { label: t('Minimizar'), path: 'M1.5 6h9', run: appWindow.minimize },
  { label: t('Maximizar'), path: 'M1.5 1.5h9v9h-9z', run: appWindow.toggleMaximize },
  { label: t('Fechar'), path: 'M1.5 1.5l9 9M10.5 1.5l-9 9', run: appWindow.close, isClose: true },
]
</script>

<template>
  <div class="jans absolute top-0 right-0 z-40 flex h-13 items-center gap-0.5 pr-2 mac:hidden">
    <button
      v-for="button in buttons"
      :key="button.label"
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
