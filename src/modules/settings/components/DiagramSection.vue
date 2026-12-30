<script setup lang="ts">
import ToggleSwitch from '@/components/shared/ToggleSwitch.vue'
import { t } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import SettingRow from './SettingRow.vue'

const app = useAppStore()
</script>

<template>
  <SettingRow
    v-slot="{ id, detailId }"
    :label="t('Animar as linhas')"
    :detail="t('Move as ligações que têm animação. Desligado, elas ficam paradas.')"
  >
    <ToggleSwitch :id="id" v-model="app.hasMovingLines" :aria-describedby="detailId" />
  </SettingRow>
</template>
