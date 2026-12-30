<script setup lang="ts">
import { t } from '@/config/i18n'
import { hasOwnWindow } from '@/config/platform'
import { ACCENT } from '@/config/theme'
import { useAppStore } from '@/stores/app.store'
import LookMenu from './partials/LookMenu.vue'
import WindowButtons from './partials/WindowButtons.vue'

const app = useAppStore()

/** um clique fora fecha o painel que estiver aberto */
function closePopover(e: MouseEvent) {
  if (app.popover && !(e.target as Element).closest('.pop,[role=toolbar]')) app.popover = null
}
</script>

<template>
  <div
    class="app relative flex h-dvh min-h-[480px] overflow-hidden bg-page font-sans text-[14px]/[1.4] text-ink"
    :class="{ still: !app.hasMovingLines }"
    :data-theme="app.theme"
    :style="{ '--ac': ACCENT }"
    @mousedown="closePopover"
  >
    <template v-if="app.isSidebarOpen">
      <button
        v-if="!app.isWide"
        class="absolute inset-0 z-4 bg-[#0000004d] hover:bg-[#0000004d]"
        :aria-label="t('Fechar painel')"
        @click="app.toggleSidebar()"
      />
      <slot name="sidebar" />
    </template>
    <main class="relative flex min-w-0 flex-1 flex-col">
      <slot name="header" />
      <LookMenu v-if="app.popover === 'look'" />
      <div class="flex min-h-0 flex-1">
        <slot />
      </div>
    </main>
    <slot name="overlays" />
    <WindowButtons v-if="hasOwnWindow" />
  </div>
</template>
