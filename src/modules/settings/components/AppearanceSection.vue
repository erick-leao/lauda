<script setup lang="ts">
import SegmentedControl from '@/components/shared/SegmentedControl.vue'
import TextSizeStepper from '@/components/shared/TextSizeStepper.vue'
import { useLook } from '@/composables/useLook'
import { t } from '@/config/i18n'
import { isVsCode } from '@/config/platform'
import { PAGE_WIDTH_OPTIONS, READING_STYLES } from '@/config/reading'
import { useAppStore } from '@/stores/app.store'
import type { Theme } from '@/types/reading.types'
import SettingRow from './SettingRow.vue'

const app = useAppStore()
const { style, size, width } = useLook()

const themes: { value: Theme; label: string }[] = [
  { value: 'light', label: t('Claro') },
  { value: 'dark', label: t('Escuro') },
]
</script>

<template>
  <!-- no VS Code o tema é o dele -->
  <SettingRow v-if="!isVsCode" :label="t('Tema')">
    <SegmentedControl v-model="app.theme" :options="themes" :aria-label="t('Tema')" />
  </SettingRow>
  <SettingRow :label="t('Estilo de leitura')">
    <SegmentedControl v-model="style" :options="READING_STYLES" :aria-label="t('Estilo de leitura')" />
  </SettingRow>
  <SettingRow :label="t('Tamanho do texto')">
    <TextSizeStepper v-model="size" />
  </SettingRow>
  <SettingRow :label="t('Largura da página')">
    <SegmentedControl v-model="width" :options="PAGE_WIDTH_OPTIONS" :aria-label="t('Largura da página')" />
  </SettingRow>
</template>
