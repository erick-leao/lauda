<script setup lang="ts">
import { computed } from 'vue'
import SegmentedControl from '@/components/shared/SegmentedControl.vue'
import { t } from '@/config/i18n'
import { BASE_TEXT_SIZE, TEXT_SIZES } from '@/config/theme'
import type { PageWidth, ReadingLook, ReadingStyle } from '@/types/reading.types'
import { clamp } from '@/utils/text'

const look = defineModel<ReadingLook>({ required: true })

const styles: { value: ReadingStyle; label: string; sample: string }[] = [
  { value: 'editorial', label: t('Editorial'), sample: 'font-serif text-[30px] font-medium' },
  { value: 'moderno', label: t('Moderno'), sample: 'font-sans text-[27px] font-bold' },
  { value: 'livro', label: t('Livro'), sample: 'font-serif text-[30px] font-medium italic' },
]
const widths: { value: PageWidth; label: string }[] = [
  { value: 'n', label: t('Estreita') },
  { value: 'm', label: t('Média') },
  { value: 'l', label: t('Larga') },
]

const sizeLabel = computed(() => Math.round((TEXT_SIZES[look.value.size] / BASE_TEXT_SIZE) * 100) + '%')
const width = computed({
  get: () => look.value.width,
  set: (value) => change({ width: value }),
})

function change(part: Partial<ReadingLook>) {
  look.value = { ...look.value, ...part }
}
const resize = (by: number) => change({ size: clamp(look.value.size + by, 0, TEXT_SIZES.length - 1) })
</script>

<template>
  <div
    class="pop glass absolute top-[54px] right-3 z-5 box-border flex w-78 max-w-[calc(100%-24px)] flex-col gap-3 rounded-2xl p-3.5"
    role="dialog"
    :aria-label="t('Aparência da leitura')"
  >
    <div class="grid grid-cols-3 gap-1.5">
      <button
        v-for="style in styles"
        :key="style.value"
        class="flex flex-col items-center gap-1 rounded-[11px] pt-2.5 pb-2.25 text-[13px] font-[550]"
        :class="{ on: look.style === style.value }"
        :aria-pressed="look.style === style.value"
        @click="change({ style: style.value })"
      >
        <span aria-hidden="true" class="h-9.5 leading-[38px]" :class="style.sample">Ag</span>
        <span>{{ style.label }}</span>
      </button>
    </div>
    <div class="flex items-center justify-between border-t border-line pt-3">
      <span class="pl-1 font-medium">{{ t('Tamanho do texto') }}</span>
      <div class="flex items-center gap-0.5">
        <button
          class="h-8.5 w-9 rounded-lg text-[13px] font-semibold"
          :aria-label="t('Diminuir texto')"
          @click="resize(-1)"
        >
          A
        </button>
        <span class="min-w-11 text-center text-[13px] text-sub tabular-nums" aria-live="polite">{{ sizeLabel }}</span>
        <button
          class="h-8.5 w-9 rounded-lg text-[19px] font-semibold"
          :aria-label="t('Aumentar texto')"
          @click="resize(1)"
        >
          A
        </button>
      </div>
    </div>
    <SegmentedControl v-model="width" :options="widths" :aria-label="t('Largura da página')" is-stretched />
  </div>
</template>
