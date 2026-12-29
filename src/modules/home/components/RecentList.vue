<script setup lang="ts">
import type { RecentItem } from '../composables/useRecents'
import NotebookRow from './NotebookRow.vue'
import RecentButton from './RecentButton.vue'

defineProps<{ title: string; items: RecentItem[] }>()
</script>

<template>
  <div class="flex min-w-0 flex-col gap-0.5">
    <h2 class="mt-0 mb-2 px-3.5 text-[13px]/[1.4] font-semibold text-sub">{{ title }}</h2>
    <template v-for="item in items" :key="item.key">
      <NotebookRow v-if="item.removal" :item="item" :removal="item.removal" />
      <RecentButton v-else :item="item" />
    </template>
  </div>
</template>
