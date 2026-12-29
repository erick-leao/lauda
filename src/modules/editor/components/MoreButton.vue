<script setup lang="ts">
defineProps<{ isOn?: boolean }>()
</script>

<template>
  <button
    class="mi box-border flex h-9.5 w-full items-center gap-2.75 rounded-[9px] px-2.5 text-left [&_span]:whitespace-nowrap"
    :class="{ on: isOn }"
    @mousedown.prevent
  >
    <slot />
  </button>
</template>
