<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import IconButton from '@/components/shared/IconButton.vue'
import SettingsButton from '@/components/shared/SettingsButton.vue'
import ThemeIcon from '@/components/shared/ThemeIcon.vue'
import { useWindowEvent } from '@/composables/useWindowEvent'
import { t } from '@/config/i18n'
import { isBrowser } from '@/config/platform'
import { LanguagePicker } from '@/modules/settings'
import { useFolderStore } from '@/modules/workspace'
import { useAppStore } from '@/stores/app.store'
import HomeLogo from '../components/HomeLogo.vue'
import RecentList from '../components/RecentList.vue'
import { useHomeActions } from '../composables/useHomeActions'
import { useRecents } from '../composables/useRecents'

const app = useAppStore()
const folder = useFolderStore()
const recents = useRecents()
const actions = useHomeActions()

// Esc volta ao que estava aberto
useWindowEvent('keydown', (e) => {
  if (e.key !== 'Escape' || !folder.isOnDisk) return
  e.preventDefault()
  app.isHomeOpen = false
})
</script>

<template>
  <div
    class="home absolute inset-0 z-11 box-border flex overflow-auto bg-page p-8"
    role="dialog"
    :aria-label="t('Tela inicial do Lauda')"
  >
    <div class="absolute top-0 right-0 flex h-13 items-center gap-0.5">
      <LanguagePicker />
      <IconButton :label="t('Alternar tema claro e escuro')" :title="t('Tema')" @click="app.toggleTheme()">
        <ThemeIcon />
      </IconButton>
      <SettingsButton />
      <div class="w-31.5 flex-none mac:w-2.5 web:w-2.5" />
    </div>
    <div
      class="m-auto grid grid-cols-[264px_392px] items-center gap-22 max-[860px]:grid-cols-[minmax(0,392px)] max-[860px]:gap-9"
    >
      <div class="flex flex-col items-center text-center max-[860px]:px-3.5">
        <HomeLogo />
        <h1 class="mt-4 mb-0 font-serif text-[52px]/[1.1] font-medium tracking-[-.015em]">Lauda</h1>
        <p class="mt-1.5 mb-0 text-[15px] text-sub">{{ t('Editor de Markdown') }}</p>
        <div
          v-if="app.homeError"
          class="erro mt-5 -mb-3.5 rounded-xl bg-danger/10 px-3.5 py-2.5 text-left text-[14px]/[1.45] text-ink"
          role="alert"
        >
          {{ app.homeError }}
        </div>
        <div class="mt-9 flex w-full flex-col gap-2">
          <button
            v-for="action in actions"
            :key="action.key"
            class="hb flex h-11 items-center gap-2.75 rounded-xl px-4 text-[15px] font-[550]"
            :class="
              action.isMain
                ? 'bg-accent text-white hover:bg-[color-mix(in_srgb,var(--ac)_88%,#000)]'
                : 'bg-fill hover:bg-[color-mix(in_srgb,var(--ink)_11%,var(--bg))]'
            "
            @click="action.run"
          >
            <AppIcon :name="action.icon" />
            <span>{{ action.label }}</span>
          </button>
        </div>
        <p v-if="isBrowser" class="mt-4 mb-0 text-[13px]/[1.45] text-balance text-sub">
          {{ t('Seus arquivos ficam só neste navegador, sem ir para o servidor. Ao terminar, baixe o ZIP.') }}
        </p>
      </div>
      <RecentList :title="isBrowser ? t('Neste navegador') : t('Recentes')" :items="recents" />
    </div>
  </div>
</template>
