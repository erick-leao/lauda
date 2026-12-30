<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ label: string; detail?: string }>()
/** para o controle se ligar ao nome e à explicação dele */
const id = useId()
</script>

<template>
  <div class="flex min-h-15 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
    <div class="flex-[1_1_180px]">
      <label :for="id" class="block font-medium">{{ label }}</label>
      <span v-if="detail" :id="id + '-detail'" class="block text-[13px]/[1.42] text-sub">{{ detail }}</span>
    </div>
    <slot :id="id" :detail-id="detail && id + '-detail'" />
  </div>
</template>
