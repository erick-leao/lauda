<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import IconButton from '@/components/shared/IconButton.vue'
import { t } from '@/config/i18n'
import { breadcrumb } from '@/utils/path'
import { useDocumentsStore } from '../stores/documents.store'

const documents = useDocumentsStore()
const where = computed(() => (documents.folder ? breadcrumb(documents.folder) + ' / ' : ''))
</script>

<template>
  <IconButton
    :label="t('Voltar')"
    :disabled="!documents.canGoBack"
    :class="{ 'opacity-35': !documents.canGoBack }"
    is-narrow
    @click="documents.step(-1)"
  >
    <AppIcon path="M11 4L6 9l5 5" :size="18" :box="18" :stroke="1.6" />
  </IconButton>
  <IconButton
    :label="t('Avançar')"
    :disabled="!documents.canGoForward"
    :class="{ 'opacity-35': !documents.canGoForward }"
    is-narrow
    @click="documents.step(1)"
  >
    <AppIcon path="M7 4l5 5-5 5" :size="18" :box="18" :stroke="1.6" />
  </IconButton>
  <div class="one-line flex-[1_1_0] px-2 font-semibold">
    <span class="font-normal text-sub">{{ where }}</span>
    {{ documents.title }}
  </div>
</template>
