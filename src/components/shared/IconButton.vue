<script setup lang="ts">
withDefaults(
  defineProps<{
    /** o que o botão faz, para quem usa leitor de tela */
    label: string
    /** a dica ao passar o mouse; sem ela, vale o próprio nome */
    title?: string
    isNarrow?: boolean
  }>(),
  { title: undefined },
)
</script>

<template>
  <button
    class="grid h-9 place-items-center rounded-lg"
    :class="isNarrow ? 'w-8' : 'w-9'"
    :aria-label="label"
    :title="title ?? label"
  >
    <slot />
  </button>
</template>
