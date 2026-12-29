<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import type { RecentItem } from '../composables/useRecents'

defineProps<{ item: RecentItem }>()
</script>

<template>
  <button class="hi flex min-h-14 items-center gap-3.5 rounded-xl px-3.5 py-2 text-left" @click="item.open()">
    <AppIcon :name="item.icon" class="flex-none text-act" />
    <span class="flex min-w-0 flex-col gap-px">
      <span class="one-line text-[15px] font-[550]">{{ item.name }}</span>
      <span class="one-line text-[13px] text-sub">{{ item.detail }}</span>
    </span>
  </button>
</template>
