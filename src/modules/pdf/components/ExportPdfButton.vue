<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import IconButton from '@/components/shared/IconButton.vue'
import { t } from '@/config/i18n'
import { isBrowser, shortcutLabel } from '@/config/platform'
import { usePdfStore } from '../stores/pdf.store'

const pdf = usePdfStore()
const label = isBrowser ? t('Imprimir ou salvar em PDF') : t('Exportar PDF')
</script>

<template>
  <IconButton
    :label="label"
    :title="`${label} (${shortcutLabel('P')})`"
    :disabled="pdf.isExporting"
    :class="{ 'opacity-35': pdf.isExporting }"
    @click="pdf.exportDocument()"
  >
    <AppIcon name="exportFile" />
  </IconButton>
</template>
