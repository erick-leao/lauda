<script setup lang="ts">
import { useEditorParts } from '../composables/useEditor'

const { links } = useEditorParts()
</script>

<template>
  <div
    class="pop glass pointer-events-auto absolute bottom-[58px] box-border flex w-105 max-w-full flex-col rounded-2xl p-1.5"
  >
    <button
      v-for="suggestion in links.suggestions.value"
      :key="suggestion.path"
      class="flex min-h-9.5 items-center justify-between gap-3 rounded-[9px] px-3 text-left"
      @mousedown.prevent
      @click="links.choose(suggestion)"
    >
      <span class="font-[550]">{{ suggestion.name }}</span>
      <span class="text-[13px] text-sub">{{ suggestion.detail }}</span>
    </button>
  </div>
</template>
