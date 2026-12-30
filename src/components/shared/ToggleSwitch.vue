<script setup lang="ts">
const isOn = defineModel<boolean>({ required: true })
</script>

<template>
  <button
    class="flex h-6 w-10 flex-none items-center rounded-full p-0.5 transition-colors duration-150"
    :class="isOn ? 'bg-accent' : 'bg-[color-mix(in_srgb,var(--sub)_80%,var(--bg))]'"
    role="switch"
    :aria-checked="isOn"
    @click="isOn = !isOn"
  >
    <span class="size-5 rounded-full bg-white transition-transform duration-150" :class="{ 'translate-x-4': isOn }" />
  </button>
</template>
