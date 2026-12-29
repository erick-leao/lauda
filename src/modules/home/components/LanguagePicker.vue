<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import ChevronDownIcon from '@/components/shared/ChevronDownIcon.vue'
import { language, languageName, languages, t } from '@/config/i18n'
import { useLanguage } from '../composables/useLanguage'

const { changeLanguage } = useLanguage()
</script>

<template>
  <!-- a lista do sistema abre por cima, invisível: assim ela tem a cara e o teclado de cada computador -->
  <label
    class="relative mr-1 flex h-9 items-center gap-1.75 rounded-lg px-2.5 text-[13px] font-medium text-ink focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-act hover:bg-fill"
    :title="t('Idioma')"
  >
    <AppIcon name="globe" :size="18" :stroke="1.4" class="pointer-events-none flex-none" />
    <span aria-hidden="true">{{ languageName }}</span>
    <select
      class="absolute inset-0 m-0 w-full cursor-pointer appearance-none border-0 opacity-0 [font:inherit]"
      :aria-label="t('Idioma')"
      :value="language"
      @change="changeLanguage(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="option in languages" :key="option.id" :value="option.id" :lang="option.id">
        {{ option.name }}
      </option>
    </select>
    <ChevronDownIcon class="pointer-events-none flex-none" />
  </label>
</template>
