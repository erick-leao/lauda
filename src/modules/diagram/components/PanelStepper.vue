<script setup lang="ts">
defineProps<{
  label: string
  canDecrease: boolean
  canIncrease: boolean
  decreaseLabel: string
  increaseLabel: string
}>()
defineEmits<{ decrease: []; increase: [] }>()
</script>

<template>
  <div class="mx-1 mt-1.5 mb-0.5 flex items-center gap-1 rounded-[10px] bg-fill p-0.75">
    <button
      class="h-8.5 w-9 rounded-lg text-[18px] disabled:opacity-35"
      :aria-label="decreaseLabel"
      :disabled="!canDecrease"
      @click="$emit('decrease')"
    >
      −
    </button>
    <span class="flex-1 text-center font-semibold tabular-nums">{{ label }}</span>
    <button
      class="h-8.5 w-9 rounded-lg text-[18px] disabled:opacity-35"
      :aria-label="increaseLabel"
      :disabled="!canIncrease"
      @click="$emit('increase')"
    >
      +
    </button>
  </div>
</template>
