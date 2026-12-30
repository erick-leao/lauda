<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'

defineProps<{
  /** os diagramas por onde a pessoa passou até chegar neste, do primeiro ao último */
  trail: string[]
  /** o nome deste */
  current: string
}>()
defineEmits<{ back: [level: number] }>()
</script>

<template>
  <nav class="flex min-w-0 items-center" :aria-label="t('Caminho até este diagrama')">
    <template v-for="(name, level) in trail" :key="level">
      <button
        class="one-line h-8 min-w-6 rounded-lg px-1.5 font-medium text-sub"
        :title="t('Voltar para {0}', name)"
        @click="$emit('back', level)"
      >
        {{ name }}
      </button>
      <AppIcon path="M3.5 2l3 3-3 3" :size="10" :box="10" :stroke="1.5" class="flex-none text-sub" />
    </template>
    <span class="one-line min-w-6 px-1.5 font-semibold" aria-current="page" :title="current">{{ current }}</span>
  </nav>
</template>
