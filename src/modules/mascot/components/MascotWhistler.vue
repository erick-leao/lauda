<script setup lang="ts">
// O Laudinho assobiando ao lado do botão de apoio, e apontando para ele.
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { Character } from '../services/character'
import { Stage } from '../services/stage'
import { whistle } from '../services/whistle'
import { useMascotStore } from '../stores/mascot.store'
import type { Point } from '../types/mascot.types'

const emit = defineEmits<{ poke: [] }>()

/** onde a mão dele chega, nas medidas do desenho: a beirada do botão, por cima do rabo */
const BUTTON: Point = [148, 62]

const mascot = useMascotStore()
const svg = useTemplateRef('svg')
let character: Character | undefined
let stage: Stage | undefined

onMounted(() => {
  const isCalm = mascot.movement === 'calm'
  character = new Character(svg.value!, { version: mascot.settings.version, isCalm })
  stage = new Stage(character)
  if (!isCalm) return void stage.play(whistle(BUTTON, () => emit('poke')))
  // no suave, só aponta
  character.gaze(0.9, 0.1)
  character.reach(null, BUTTON)
})
onBeforeUnmount(() => {
  stage?.stop()
  character?.destroy()
})
</script>

<template>
  <svg ref="svg" class="mascot" aria-hidden="true" />
</template>
