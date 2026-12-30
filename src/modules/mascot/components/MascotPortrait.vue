<script setup lang="ts">
// Um retrato do Laudinho, para escolher a versão.
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import type { MascotVersion } from '@/types/mascot.types'
import { Character } from '../services/character'
import { useMascotStore } from '../stores/mascot.store'

const props = defineProps<{ version: MascotVersion; isChosen: boolean }>()
const mascot = useMascotStore()
const svg = useTemplateRef('svg')
let character: Character | undefined

onMounted(() => {
  character = new Character(svg.value!, { version: props.version, isCalm: mascot.movement === 'calm' })
})
onBeforeUnmount(() => character?.destroy())
watch(
  () => props.isChosen,
  (isChosen) => {
    if (!isChosen) return
    character?.smile(1400)
    character?.hop()
  },
)
</script>

<template>
  <svg ref="svg" class="mascot" aria-hidden="true" />
</template>
