<script setup lang="ts">
// A placa do coelho. É da página, e não do desenho, para o texto ter o tamanho dos outros e o botão ser um botão.
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { clamp } from '@/utils/text'
import type { SignKind, SignSpot } from '../types/mascot.types'

const props = defineProps<{ kind: SignKind; spot: SignSpot }>()
defineEmits<{ accept: []; reading: [isReading: boolean] }>()

/** a altura do coelho e onde está a pata dele, nas medidas do desenho */
const RABBIT = 98
const PAW = { x: 24, y: 12 }
const MARGIN = 10

const box = useTemplateRef('box')
const size = ref({ width: 0, height: 0 })
onMounted(() => (size.value = { width: box.value!.offsetWidth, height: box.value!.offsetHeight }))

const place = computed(() => {
  const { x, y, unit } = props.spot
  const { width, height } = size.value
  const left = Math.round(clamp(x - width * 0.6, MARGIN, innerWidth - width - MARGIN))
  const bottom = y - RABBIT * unit - 8
  return {
    left: `${left}px`,
    top: `${Math.round(bottom - height)}px`,
    '--stick-x': `${clamp(x + PAW.x * unit - left, 16, width - 16)}px`,
    '--stick-height': `${y - PAW.y * unit - bottom}px`,
  }
})
</script>

<template>
  <div
    ref="box"
    class="rabbit-sign pointer-events-auto fixed box-border w-66 px-4 pt-3.5 pb-3"
    :style="place"
    @pointerdown.stop
    @pointerenter="$emit('reading', true)"
    @pointerleave="$emit('reading', false)"
  >
    <template v-if="kind === 'invite'">
      <p class="m-0 text-balance">{{ t('O Lauda é grátis. A cenoura, não.') }}</p>
      <!-- fora do caminho do Tab: quem usa o teclado tem o mesmo botão nas configurações -->
      <button
        class="mt-2.5 block h-10 w-full rounded-[10px] text-[14px] font-semibold"
        tabindex="-1"
        @click="$emit('accept')"
      >
        {{ t('Dar uma cenoura') }}
      </button>
      <small class="mt-1.5 block text-center text-balance">{{ t('Abre a página de apoio no navegador.') }}</small>
    </template>
    <template v-else>
      <p class="m-0 text-balance">{{ t('Daqui de dentro não dá para ver quem apoiou.') }}</p>
      <small class="mt-1.5 block text-center text-balance">{{ t('Obrigado do mesmo jeito!') }}</small>
    </template>
  </div>
</template>
