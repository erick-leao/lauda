<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import type { RecentItem } from '../composables/useRecents'

defineProps<{ items: RecentItem[] }>()
</script>

<template>
  <div class="flex min-w-0 flex-col gap-0.5">
    <h2 class="mt-0 mb-2 px-3.5 text-[13px]/[1.4] font-semibold text-sub">{{ t('Recentes') }}</h2>
    <button
      v-for="item in items"
      :key="item.key"
      class="hi flex min-h-14 items-center gap-3.5 rounded-xl px-3.5 py-2 text-left"
      @click="item.open()"
    >
      <AppIcon :name="item.icon" class="flex-none text-act" />
      <span class="flex min-w-0 flex-col gap-px">
        <span class="one-line text-[15px] font-[550]">{{ item.name }}</span>
        <span class="one-line text-[13px] text-sub">{{ item.detail }}</span>
      </span>
    </button>
  </div>
</template>
