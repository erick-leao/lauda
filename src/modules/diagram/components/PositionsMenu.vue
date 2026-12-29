<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { POSITION_MODES } from '../services/options'

const { positions } = useDiagramParts()
const { mode, setMode } = positions
</script>

<template>
  <div
    data-floating
    class="glass absolute right-4 bottom-16.5 z-5 box-border w-[min(372px,calc(100%-32px))] rounded-2xl p-2"
    role="dialog"
    :aria-label="t('Posição dos objetos')"
  >
    <div class="px-2.5 pt-1 pb-1.5 text-[13px] font-semibold text-sub">{{ t('Posição dos objetos') }}</div>
    <button
      v-for="(option, id) in POSITION_MODES"
      :key="id"
      class="flex w-full items-start gap-3 rounded-[11px] p-2.5 text-left"
      :class="{ on: id === mode }"
      :aria-pressed="id === mode"
      @click="setMode(id)"
    >
      <AppIcon :path="option.icon" :size="22" :stroke="1.4" class="mt-px flex-none text-act" />
      <span class="flex flex-col gap-0.5">
        <span class="font-semibold text-ink">{{ option.name }}</span>
        <span class="text-[13px]/[1.42] text-sub">{{ option.description }}</span>
      </span>
    </button>
  </div>
</template>
