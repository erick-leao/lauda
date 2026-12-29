<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import type { FileRow } from '../services/file-tree'

/** o que está sendo arrastado, ao lado do ponteiro, e para onde vai se soltar agora */
defineProps<{ row: FileRow; pointer: { x: number; y: number }; destination: string | null }>()
</script>

<template>
  <div
    class="glass pointer-events-none fixed top-0 left-0 z-20 flex h-8.5 max-w-80 items-center gap-2 rounded-[10px] px-2.5 text-[13px] font-[550]"
    :style="{ transform: `translate(${pointer.x + 14}px, ${pointer.y + 10}px)` }"
    role="status"
  >
    <AppIcon :name="row.type === 'folder' ? 'folder' : 'file'" :size="16" class="flex-none text-sub" />
    <span class="one-line">{{ row.name }}</span>
    <template v-if="destination !== null">
      <AppIcon path="M2.5 7h9M8 3.5L11.5 7 8 10.5" :size="14" :box="14" class="flex-none text-act" />
      <span class="one-line text-act">{{ destination }}</span>
    </template>
  </div>
</template>
