<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { KINDS } from '@/modules/mermaid'
import { useDiagramParts } from '../composables/useDiagramEditor'

const { history, state, changes } = useDiagramParts()
</script>

<template>
  <button
    class="absolute inset-0 z-6 hover:bg-transparent"
    tabindex="-1"
    :aria-label="t('Fechar')"
    @click="state.menu.value = null"
  />
  <div
    data-floating
    class="glass absolute top-2 left-1/2 z-7 box-border max-h-[calc(100%-16px)] w-[min(640px,calc(100%-24px))] -translate-x-1/2 overflow-y-auto rounded-[18px] p-3"
    role="dialog"
    :aria-label="t('Tipo de diagrama')"
  >
    <div class="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-1">
      <button
        v-for="kind in KINDS"
        :key="kind.id"
        class="flex min-h-14.5 items-center gap-3 rounded-[11px] px-3 py-2.25 text-left"
        :class="{ on: kind.id === history.kind.value.id }"
        :aria-pressed="kind.id === history.kind.value.id"
        @click="changes.convertTo(kind.id)"
      >
        <AppIcon :path="kind.icon" :size="24" :box="24" class="flex-none text-act" />
        <span class="flex flex-col">
          <span class="font-semibold text-ink">{{ kind.name }}</span>
          <span class="text-[13px]/[1.3] text-sub">{{ kind.hint }}</span>
        </span>
      </button>
    </div>
    <p class="mx-1.5 mt-2.5 mb-0.5 text-[13px]/[1.45] text-sub">
      {{ t('Trocar o tipo aproveita os nomes e as ligações que já existem. Dá para desfazer.') }}
    </p>
  </div>
</template>
