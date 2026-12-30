<script setup lang="ts">
import { t } from '@/config/i18n'
import LanguagePicker from './LanguagePicker.vue'
import SettingRow from './SettingRow.vue'
</script>

<template>
  <SettingRow :label="t('Idioma')">
    <LanguagePicker />
  </SettingRow>
</template>
