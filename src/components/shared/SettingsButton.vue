<script setup lang="ts">
import { t } from '@/config/i18n'
import { isVsCode, shortcutLabel } from '@/config/platform'
import { useAppStore } from '@/stores/app.store'
import AppIcon from './AppIcon.vue'
import IconButton from './IconButton.vue'

const app = useAppStore()
// no VS Code esse atalho abre as configurações dele
const title = isVsCode ? t('Configurações do Lauda') : `${t('Configurações')} (${shortcutLabel(',')})`
</script>

<template>
  <IconButton class="flex-none" :label="t('Configurações')" :title="title" @click="app.openSettings()">
    <AppIcon name="settings" />
  </IconButton>
</template>
