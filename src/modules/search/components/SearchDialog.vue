<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { useAppStore } from '@/stores/app.store'
import { useSearch } from '../composables/useSearch'

const app = useAppStore()
const { query, hits, selected, move, open, openSelected } = useSearch()

const input = useTemplateRef('input')
onMounted(() => input.value!.focus())
</script>

<template>
  <div class="absolute inset-0 z-9 box-border flex items-start justify-center px-4 pt-26 pb-4">
    <button
      class="absolute inset-0 bg-[#00000038] hover:bg-[#00000038]"
      :aria-label="t('Fechar busca')"
      @click="app.isSearchOpen = false"
    />
    <div
      class="relative flex max-h-full w-145 max-w-full flex-col overflow-hidden rounded-2xl bg-pop shadow-pop backdrop-blur-[30px]"
      role="dialog"
      :aria-label="t('Busca')"
    >
      <input
        ref="input"
        v-model="query"
        class="q h-15 flex-none border-0 border-b border-line bg-transparent px-5 py-0 text-[19px] [font-family:inherit] leading-[1.4] text-ink"
        :aria-label="t('Buscar documentos, títulos e texto')"
        :placeholder="t('Buscar documentos, títulos e texto')"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="openSelected"
      />
      <div class="flex flex-col gap-0.5 overflow-y-auto p-2">
        <button
          v-for="(hit, index) in hits"
          :key="index"
          class="flex min-h-12 flex-none flex-col justify-center gap-px rounded-[10px] px-3 py-1.75 text-left"
          :class="{ on: index === selected }"
          @click="open(hit)"
        >
          <span class="text-[15px] font-[550]">{{ hit.title }}</span>
          <span class="one-line max-w-full text-[13px] text-sub">{{ hit.detail }}</span>
        </button>
        <p v-if="!hits.length" class="m-0 px-3 py-5 text-sub">{{ t('Nada encontrado. Tente outra palavra.') }}</p>
      </div>
    </div>
  </div>
</template>
