<script setup lang="ts">
import type { LinkItem } from '../composables/useDocumentLinks'

defineProps<{ title: string; items: LinkItem[] }>()
</script>

<template>
  <div class="flex-none px-2.5 pt-5.5 pb-2 text-[13px] font-semibold text-sub">{{ title }}</div>
  <button
    v-for="item in items"
    :key="item.key"
    class="box-border min-h-8 flex-none rounded-[7px] px-2.5 py-1.75 text-left text-[13px]/[18px] wrap-anywhere"
    :class="{ 'text-sub': item.isMissing }"
    @click="item.open()"
  >
    {{ item.name }}
  </button>
</template>
