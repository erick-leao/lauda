<script setup lang="ts">
withDefaults(defineProps<{ path: string; width?: number; height?: number; stroke?: number }>(), {
  width: 26,
  height: 22,
  stroke: 1.4,
})
</script>

<template>
  <!-- os formatos são mais largos que altos -->
  <svg
    aria-hidden="true"
    :width="width"
    :height="height"
    viewBox="0 0 24 20"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="path" />
  </svg>
</template>
