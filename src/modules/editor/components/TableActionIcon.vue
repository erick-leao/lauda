<script setup lang="ts">
import type { TableActionInfo } from '../services/table-edit'

defineProps<{ info: TableActionInfo; size: number }>()
</script>

<template>
  <svg
    aria-hidden="true"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path class="stroke-sub" :d="info.icon.table" />
    <path :class="info.isRemoval ? 'fill-danger' : 'fill-act'" :d="info.icon.strip" />
    <path class="stroke-page stroke-[1.7px]" :d="info.icon.sign" />
  </svg>
</template>
