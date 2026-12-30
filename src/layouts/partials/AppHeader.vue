<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import IconButton from '@/components/shared/IconButton.vue'
import SettingsButton from '@/components/shared/SettingsButton.vue'
import ThemeIcon from '@/components/shared/ThemeIcon.vue'
import { t } from '@/config/i18n'
import { isVsCode } from '@/config/platform'
import { useAppStore } from '@/stores/app.store'

defineProps<{
  /** a linha embaixo do topo, quando há texto passando por trás dele */
  hasLine: boolean
  isOutlineOpen: boolean
}>()
defineEmits<{ toggleOutline: [] }>()
const app = useAppStore()
</script>

<template>
  <header
    class="@container relative z-3 flex h-13 flex-none items-center gap-0.5 pl-2.5 transition-shadow duration-200 ease-[ease]"
    :class="[
      { 'shadow-[0_1px_0_var(--line)]': hasLine },
      // sem a lista ao lado, os botões da janela do Mac ficam em cima do topo
      { 'mac:pl-(--window-buttons)': !app.isSidebarOpen || !app.isWide },
    ]"
  >
    <!-- no VS Code a lista de arquivos e o tema são os dele -->
    <IconButton
      v-if="!isVsCode"
      class="flex-none"
      :label="t('Mostrar ou ocultar arquivos')"
      :title="t('Arquivos')"
      @click="app.toggleSidebar()"
    >
      <AppIcon name="sidebar" />
    </IconButton>
    <slot v-if="app.isWide" name="navigation" />
    <slot name="modes" />
    <div
      class="flex items-center justify-end gap-0.5"
      :class="app.isWide ? 'min-w-fit flex-[1_1_0]' : 'min-w-0 flex-none'"
    >
      <!-- numa janela apertada, o que também está num atalho ou nas configurações dá lugar ao resto -->
      <div
        class="hidden"
        :class="app.isWide ? '@min-[760px]:contents' : '@min-[570px]:contents web:@min-[440px]:contents'"
      >
        <slot name="actions" />
      </div>
      <button
        class="pop h-9 w-10 rounded-lg text-center font-serif text-[19px]/[36px] font-medium max-[489px]:hidden mac:block web:block"
        :class="{ on: app.popover === 'look' }"
        :aria-label="t('Aparência da leitura')"
        :title="t('Aparência da leitura')"
        :aria-expanded="app.popover === 'look'"
        @click="app.togglePopover('look')"
      >
        Aa
      </button>
      <div
        v-if="!isVsCode"
        class="hidden"
        :class="app.isWide ? '@min-[650px]:contents web:contents' : '@min-[530px]:contents web:@min-[400px]:contents'"
      >
        <IconButton :label="t('Alternar tema claro e escuro')" :title="t('Tema')" @click="app.toggleTheme()">
          <ThemeIcon />
        </IconButton>
      </div>
      <SettingsButton />
      <IconButton
        v-if="app.isWide"
        :label="t('Mostrar ou ocultar sumário')"
        :title="t('Sumário')"
        :class="{ on: isOutlineOpen }"
        @click="$emit('toggleOutline')"
      >
        <AppIcon name="outline" />
      </IconButton>
      <!-- o lugar dos botões da janela -->
      <div class="w-31.5 flex-none mac:w-2.5 web:w-2.5" />
    </div>
  </header>
</template>
