<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { BASE_TEXT_SIZE, TEXT_SIZES } from '@/config/theme'
import { clamp } from '@/utils/text'

/** posição em TEXT_SIZES */
const size = defineModel<number>({ required: true })

const label = computed(() => Math.round((TEXT_SIZES[size.value] / BASE_TEXT_SIZE) * 100) + '%')
function resize(by: number) {
  size.value = clamp(size.value + by, 0, TEXT_SIZES.length - 1)
}
</script>

<template>
  <div class="flex items-center gap-0.5">
    <button
      class="h-8.5 w-9 rounded-lg text-[13px] font-semibold"
      :aria-label="t('Diminuir texto')"
      @click="resize(-1)"
    >
      A
    </button>
    <span class="min-w-11 text-center text-[13px] text-sub tabular-nums" aria-live="polite">{{ label }}</span>
    <button class="h-8.5 w-9 rounded-lg text-[19px] font-semibold" :aria-label="t('Aumentar texto')" @click="resize(1)">
      A
    </button>
  </div>
</template>
