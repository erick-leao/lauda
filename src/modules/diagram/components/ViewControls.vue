<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { ZOOM_IN, ZOOM_OUT } from '../composables/useDiagramKeyboard'
import { POSITION_MODES } from '../services/options'

const { viewport, state, notices, positions, creation } = useDiagramParts()
const { isRoomy, view } = viewport
const { mode, isInRows, isDrawnHorizontally } = positions

const zoom = computed(() => Math.round(view.value.scale * 100) + '%')
const modeLabel = computed(() => t('Posição dos objetos: {0}', POSITION_MODES[mode.value].name.toLowerCase()))

function togglePositions() {
  state.menu.value = state.menu.value === 'positions' ? null : 'positions'
  state.panel.value = null
  notices.hasMovedByHand.value = false
}
</script>

<template>
  <div data-floating class="glass absolute right-4 bottom-4 flex items-center gap-0.5 rounded-xl p-1">
    <template v-if="creation.canMove.value">
      <button
        class="flex h-8.5 items-center gap-1.75 rounded-lg px-2.5 text-[13px] font-[550]"
        :aria-label="modeLabel"
        :title="modeLabel"
        aria-haspopup="true"
        :aria-expanded="state.menu.value === 'positions'"
        @click="togglePositions"
      >
        <AppIcon :path="POSITION_MODES[mode].icon" :size="18" />
        <span v-if="isRoomy">{{ POSITION_MODES[mode].name }}</span>
        <span
          v-if="mode === 'free'"
          class="rounded-md bg-[color-mix(in_srgb,#d98a00_16%,transparent)] px-1.75 py-0.5 text-[12px] font-semibold text-warn"
        >
          {{ t('só neste app') }}
        </span>
        <AppIcon path="M1.5 6.5L5 3l3.5 3.5" :size="9" :box="10" :stroke="1.7" />
      </button>
      <button
        v-if="mode === 'auto' && !isInRows"
        class="flex h-8.5 items-center gap-1.75 rounded-lg px-2.75 text-[13px] font-[550]"
        :aria-label="t('Trocar entre horizontal e vertical')"
        :title="t('Trocar entre horizontal e vertical')"
        @click="positions.turn"
      >
        <AppIcon :path="isDrawnHorizontally ? 'M3 10h14M13 6l4 4-4 4' : 'M10 3v14M6 13l4 4 4-4'" :size="18" />
        <span v-if="isRoomy">{{ isDrawnHorizontally ? t('Horizontal') : t('Vertical') }}</span>
      </button>
      <span class="mx-1 h-5 w-px bg-line" />
    </template>
    <button
      class="size-8.5 rounded-lg text-[18px]"
      :aria-label="t('Diminuir zoom')"
      :title="t('Diminuir zoom')"
      @click="viewport.zoomBy(ZOOM_OUT)"
    >
      −
    </button>
    <button
      class="h-8.5 min-w-13.5 rounded-lg text-[13px] font-[550] tabular-nums"
      :aria-label="t('Voltar para 100%')"
      :title="t('Voltar para 100%')"
      @click="viewport.zoomBy(1 / view.scale)"
    >
      {{ zoom }}
    </button>
    <button
      class="size-8.5 rounded-lg text-[18px]"
      :aria-label="t('Aumentar zoom')"
      :title="t('Aumentar zoom')"
      @click="viewport.zoomBy(ZOOM_IN)"
    >
      +
    </button>
    <button
      class="h-8.5 rounded-lg px-2.75 text-[13px] font-[550]"
      :title="t('Mostrar o diagrama inteiro')"
      @click="viewport.fit"
    >
      {{ t('Ajustar') }}
    </button>
  </div>
</template>
