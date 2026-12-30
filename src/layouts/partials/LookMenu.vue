<script setup lang="ts">
import SegmentedControl from '@/components/shared/SegmentedControl.vue'
import TextSizeStepper from '@/components/shared/TextSizeStepper.vue'
import { useLook } from '@/composables/useLook'
import { t } from '@/config/i18n'
import { PAGE_WIDTH_OPTIONS, READING_STYLES } from '@/config/reading'
import type { ReadingStyle } from '@/types/reading.types'

const { style, size, width } = useLook()

const SAMPLES: Record<ReadingStyle, string> = {
  editorial: 'font-serif text-[30px] font-medium',
  moderno: 'font-sans text-[27px] font-bold',
  livro: 'font-serif text-[30px] font-medium italic',
}
</script>

<template>
  <div
    class="pop glass absolute top-[54px] right-3 z-5 box-border flex w-78 max-w-[calc(100%-24px)] flex-col gap-3 rounded-2xl p-3.5"
    role="dialog"
    :aria-label="t('Aparência da leitura')"
  >
    <div class="grid grid-cols-3 gap-1.5">
      <button
        v-for="option in READING_STYLES"
        :key="option.value"
        class="flex flex-col items-center gap-1 rounded-[11px] pt-2.5 pb-2.25 text-[13px] font-[550]"
        :class="{ on: style === option.value }"
        :aria-pressed="style === option.value"
        @click="style = option.value"
      >
        <span aria-hidden="true" class="h-9.5 leading-[38px]" :class="SAMPLES[option.value]">Ag</span>
        <span>{{ option.label }}</span>
      </button>
    </div>
    <div class="flex items-center justify-between border-t border-line pt-3">
      <span class="pl-1 font-medium">{{ t('Tamanho do texto') }}</span>
      <TextSizeStepper v-model="size" />
    </div>
    <SegmentedControl v-model="width" :options="PAGE_WIDTH_OPTIONS" :aria-label="t('Largura da página')" is-stretched />
  </div>
</template>
