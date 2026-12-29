<script setup lang="ts">
import { computed } from 'vue'
import { ICONS, type IconName } from '@/config/icons'

const props = withDefaults(
  defineProps<{
    /** um ícone conhecido; para um desenho avulso, use "path" */
    name?: IconName
    path?: string
    size?: number
    /** o lado do quadro em que o desenho foi feito */
    box?: number
    stroke?: number
  }>(),
  { name: undefined, path: undefined, size: 20, box: 20, stroke: 1.5 },
)

const drawing = computed(() => props.path ?? (props.name && ICONS[props.name]))
</script>

<template>
  <svg
    aria-hidden="true"
    :width="size"
    :height="size"
    :viewBox="`0 0 ${box} ${box}`"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="drawing" />
  </svg>
</template>
