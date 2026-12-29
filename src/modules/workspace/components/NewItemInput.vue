<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { t } from '@/config/i18n'
import { swallow } from '@/utils/dom'
import type { ItemKind } from '../types/workspace.types'

const props = defineProps<{ kind: ItemKind; depth: number }>()
const emit = defineEmits<{ create: [name: string]; cancel: [] }>()

const hint = props.kind === 'folder' ? t('Nome da pasta') : t('Nome do documento')
const input = useTemplateRef('input')
/** tirar o campo da tela também tira o foco dele, e isso não é uma segunda resposta */
let isDone = false

function finish(name: string | null) {
  if (isDone) return
  isDone = true
  if (name === null) emit('cancel')
  else emit('create', name)
}

const valueOf = (e: Event) => (e.target as HTMLInputElement).value

function onBlur(e: Event) {
  const name = valueOf(e)
  finish(name.trim() ? name : null)
}

function cancel(e: KeyboardEvent) {
  swallow(e)
  finish(null)
}

onMounted(() => {
  input.value!.focus({ preventScroll: true })
  input.value!.scrollIntoView({ block: 'nearest' })
})
</script>

<template>
  <input
    ref="input"
    class="q mk1 my-0.5 box-border h-8 min-w-0 flex-none rounded-lg border-0 bg-page px-2 text-ink shadow-[0_0_0_2px_var(--act)] outline-0 [font:inherit] placeholder:text-sub"
    :style="{ marginLeft: 16 + depth * 16 + 'px' }"
    :aria-label="hint"
    :placeholder="hint"
    autocomplete="off"
    spellcheck="false"
    @keydown.enter.prevent.stop="finish(valueOf($event))"
    @keydown.esc="cancel"
    @blur="onBlur"
  />
</template>
