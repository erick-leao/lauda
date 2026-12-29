<script setup lang="ts">
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import { KINDS } from '@/modules/mermaid'
import { useEditorParts } from '../composables/useEditor'
import ToolbarPopover from './ToolbarPopover.vue'

const { insertions } = useEditorParts()
</script>

<template>
  <ToolbarPopover tool="diagram" :label="t('Inserir diagrama')" class="w-140">
    <div class="pb-2.5 pl-2.5 text-[14px] font-semibold">{{ t('Inserir diagrama') }}</div>
    <div class="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-1">
      <button
        v-for="kind in KINDS"
        :key="kind.id"
        class="flex min-h-14 items-center gap-2.75 rounded-[11px] px-2.5 py-2 text-left"
        @mousedown.prevent
        @click="insertions.insertDiagram(kind.template)"
      >
        <AppIcon :path="kind.icon" :size="24" :box="24" class="flex-none text-act" />
        <span class="flex flex-col">
          <span class="font-semibold">{{ kind.name }}</span>
          <span class="text-[13px]/[1.3] text-sub">{{ kind.hint }}</span>
        </span>
      </button>
    </div>
  </ToolbarPopover>
</template>
