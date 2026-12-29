<script setup lang="ts">
import ChevronDownIcon from '@/components/shared/ChevronDownIcon.vue'
import { t } from '@/config/i18n'
import { useEditorParts } from '../composables/useEditor'

defineProps<{ block: { right: number; top: number; hasLanguage: boolean; isCopied: boolean } }>()
const { codeBlocks } = useEditorParts()

const BUTTON =
  'flex h-7 items-center gap-1.5 rounded-lg px-2.75 text-[13px]/[28px] font-semibold text-sub hover:text-ink'
</script>

<template>
  <div
    class="cpy absolute flex gap-0.5 rounded-lg bg-side"
    :style="{ right: block.right + 'px', top: block.top + 'px' }"
  >
    <button
      v-if="block.hasLanguage"
      class="pop"
      :class="BUTTON"
      tabindex="-1"
      :title="t('Linguagem do código')"
      @mousedown.prevent
      @click="codeBlocks.toggleMenu"
    >
      <span>{{ t('Linguagem') }}</span>
      <ChevronDownIcon />
    </button>
    <button :class="BUTTON" tabindex="-1" @mousedown.prevent @click="codeBlocks.copy">
      {{ block.isCopied ? t('Copiado') : t('Copiar') }}
    </button>
  </div>
</template>
