<script setup lang="ts">
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import PrimaryButton from './PrimaryButton.vue'

const { notices, positions } = useDiagramParts()
const canUseGrid = positions.modes.value.includes('grid')
</script>

<template>
  <div
    data-floating
    class="glass absolute right-4 bottom-16.5 z-5 box-border w-[min(372px,calc(100%-32px))] rounded-2xl p-4"
    role="status"
  >
    <div class="font-semibold">{{ t('Esta posição só aparece neste app') }}</div>
    <p class="mt-1.25 mb-3 text-[13.5px]/[1.45] text-sub">
      {{
        canUseGrid
          ? t(
              'O Mermaid não guarda posições livres. No GitHub e em outros leitores, este diagrama vai se organizar sozinho. Com a grade, ele mantém linhas e colunas em quem usa o Mermaid 12.3 ou mais novo.',
            )
          : t(
              'O Mermaid não guarda posições livres. No GitHub e em outros leitores, este diagrama vai se organizar sozinho.',
            )
      }}
    </p>
    <div class="flex flex-wrap gap-1.5">
      <PrimaryButton v-if="canUseGrid" class="h-8.5 px-3.5" @click="positions.setMode('grid')">
        {{ t('Usar grade') }}
      </PrimaryButton>
      <button class="h-8.5 rounded-[9px] bg-fill px-3 font-semibold" @click="notices.hasMovedByHand.value = false">
        {{ t('Manter livre') }}
      </button>
      <button class="h-8.5 rounded-[9px] px-3 font-semibold" @click="positions.setMode('auto')">
        {{ t('Automática') }}
      </button>
    </div>
  </div>
</template>
