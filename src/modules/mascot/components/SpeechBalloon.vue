<script setup lang="ts">
import { computed, onMounted, reactive, useTemplateRef, watch } from 'vue'
import { clamp } from '@/utils/text'

const props = defineProps<{
  letters: string[]
  /** quantas letras já apareceram */
  typed: number
  /** onde está a cabeça de quem fala */
  head: { x: number; top: number; bottom: number }
}>()
defineEmits<{ close: [] }>()

const GAP = 13
const box = useTemplateRef('box')
const place = reactive({ x: 0, y: 0, beak: 0, isUnder: false })

/** em cima da cabeça; sem espaço em cima, embaixo dos pés */
function update() {
  const { offsetWidth: width, offsetHeight: height } = box.value!
  const { x, top, bottom } = props.head
  place.isUnder = top - height - GAP < 6
  place.x = Math.round(clamp(x - width * 0.62, 10, innerWidth - width - 10))
  place.y = Math.round(place.isUnder ? bottom + GAP : top - height - GAP)
  place.beak = Math.round(clamp(x - place.x, 20, width - 20))
}
onMounted(update)
watch(() => [props.head, props.letters], update, { flush: 'post' })

const shown = computed(() => props.letters.slice(0, props.typed).join(''))
const hidden = computed(() => props.letters.slice(props.typed).join(''))
</script>

<template>
  <div
    ref="box"
    class="pointer-events-auto fixed top-0 left-0 w-max max-w-62.5"
    :style="{ transform: `translate(${place.x}px, ${place.y}px)`, '--beak': place.beak + 'px' }"
    @click="$emit('close')"
  >
    <!-- as letras que faltam já ocupam o lugar delas: o balão não muda de tamanho no meio da frase -->
    <p class="balloon" :class="{ 'is-under': place.isUnder, 'is-done': typed === letters.length }">
      <span>{{ shown }}</span>
      <i />
      <span class="invisible">{{ hidden }}</span>
    </p>
  </div>
</template>
