<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { swallow } from '@/utils/dom'

const {
  label,
  depth,
  initialName = '',
} = defineProps<{
  /** o que se espera no campo; aparece nele enquanto está vazio */
  label: string
  depth: number
  /** o nome de agora, quando é uma troca */
  initialName?: string
}>()
const emit = defineEmits<{ finish: [name: string]; cancel: [] }>()

const input = useTemplateRef('input')
/** tirar o campo da tela também tira o foco dele, e isso não é uma segunda resposta */
let isDone = false

function finish(name: string | null) {
  if (isDone) return
  isDone = true
  if (name === null) emit('cancel')
  else emit('finish', name)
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
  input.value!.value = initialName
  input.value!.focus({ preventScroll: true })
  input.value!.select()
  input.value!.scrollIntoView({ block: 'nearest' })
})
</script>

<template>
  <input
    ref="input"
    class="q mk1 my-0.5 box-border h-8 min-w-0 flex-none rounded-lg border-0 bg-page px-2 text-ink shadow-[0_0_0_2px_var(--act)] outline-0 [font:inherit] placeholder:text-sub"
    :style="{ marginLeft: 16 + depth * 16 + 'px' }"
    :aria-label="label"
    :placeholder="label"
    autocomplete="off"
    spellcheck="false"
    @keydown.enter.prevent.stop="finish(valueOf($event))"
    @keydown.esc="cancel"
    @blur="onBlur"
  />
</template>
