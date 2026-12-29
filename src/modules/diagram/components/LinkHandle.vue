<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'

defineProps<{
  label: string
  x: number
  y: number
  size: number
  /** para onde a seta aponta; sem isto, é só uma bolinha */
  rotation?: number
}>()
defineEmits<{ pull: [e: PointerEvent] }>()
</script>

<template>
  <button
    class="kn absolute z-2"
    :aria-label="label"
    :title="label"
    tabindex="-1"
    :style="{ left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px` }"
    @pointerdown.stop.prevent="$emit('pull', $event)"
  >
    <AppIcon
      v-if="rotation !== undefined"
      path="M2.5 7h8.5M7.5 3.5L11 7l-3.5 3.5"
      :size="14"
      :box="14"
      :stroke="1.8"
      :style="{ transform: `rotate(${rotation}deg)` }"
    />
  </button>
</template>
