<script setup lang="ts">
import SegmentedControl from '@/components/shared/SegmentedControl.vue'
import { t } from '@/config/i18n'
import { useEditorStore } from '../stores/editor.store'
import type { EditorMode } from '../types/editor.types'

const editor = useEditorStore()
const modes: { value: EditorMode; label: string }[] = [
  { value: 'visual', label: t('Visual') },
  { value: 'code', label: t('Código') },
  { value: 'split', label: t('Dividido') },
]
</script>

<template>
  <SegmentedControl
    v-model="editor.mode"
    :options="modes"
    :aria-label="t('Modo de edição')"
    class="mx-auto flex-none"
  />
</template>
