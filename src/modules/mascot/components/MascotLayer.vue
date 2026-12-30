<script setup lang="ts">
// O Laudinho por cima do documento. É enfeite: o leitor de tela não o vê, e tudo o que ele faz tem outro caminho.
import { computed, onMounted, useTemplateRef } from 'vue'
import { useMascot } from '../composables/useMascot'
import { useMascotStore } from '../stores/mascot.store'
import SpeechBalloon from './SpeechBalloon.vue'

const mascot = useMascotStore()
const { svg, placement, speech, grip, attention } = useMascot()
const { head } = placement
const { balloon } = speech
const { isHolding } = grip
const { isPassable } = attention
const layer = useTemplateRef('layer')
onMounted(() => layer.value!.append(svg))

/** na lista, ele fica por cima dela também quando ela flutua sobre o texto */
const isOnList = computed(() => mascot.settings.spot.place === 'list')
</script>

<template>
  <div
    class="mascot-layer pointer-events-none fixed top-0 left-0"
    :class="[isOnList ? 'on-list z-6' : 'z-3', { 'is-held': isHolding, 'is-passable': isPassable }]"
    aria-hidden="true"
    @mousedown.prevent
    @wheel.passive="attention.onWheel"
    @pointerdown="grip.onPointerDown"
    @pointermove="grip.onPointerMove"
    @pointerup="grip.onPointerUp"
    @pointercancel="grip.onPointerUp"
  >
    <div ref="layer" />
    <Transition name="balloon">
      <SpeechBalloon
        v-if="balloon.isOpen"
        :letters="balloon.letters"
        :typed="balloon.typed"
        :head="head"
        @close="speech.close"
      />
    </Transition>
  </div>
</template>
