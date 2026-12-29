<script setup lang="ts">
import type { Swatch } from '../types/diagram-editor.types'

defineProps<{ swatch: Swatch }>()
</script>

<template>
  <span class="rounded-full" :style="{ background: swatch.fill, boxShadow: `inset 0 0 0 1.5px ${swatch.ring}` }" />
</template>
