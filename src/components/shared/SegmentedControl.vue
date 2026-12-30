<script setup lang="ts" generic="T extends string">
defineProps<{
  options: { value: T; label: string }[]
  /** divide a largura toda entre as opções */
  isStretched?: boolean
}>()
const selected = defineModel<T>({ required: true })
</script>

<template>
  <div role="group" class="flex gap-0.5 rounded-[10px] bg-fill p-0.75">
    <button
      v-for="option in options"
      :key="option.value"
      class="seg h-7.5 rounded-[7px] text-[13px] font-[550]"
      :class="[isStretched ? 'flex-1' : 'px-3.5 @max-[489px]:px-2.5', { on: option.value === selected }]"
      :aria-pressed="option.value === selected"
      @click="selected = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
