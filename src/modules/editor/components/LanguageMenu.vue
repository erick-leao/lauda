<script setup lang="ts">
import { t } from '@/config/i18n'
import { languageNameOf } from '@/modules/markdown'
import { CODE_LANGUAGES } from '../services/code-languages'

const props = defineProps<{ menu: { right: number; top: number; language: string } }>()
defineEmits<{ choose: [id: string, name: string] }>()

/** "py" e "python" são a mesma linguagem */
const isCurrent = ({ id, name }: (typeof CODE_LANGUAGES)[number]) =>
  id ? languageNameOf(props.menu.language) === name : !props.menu.language
</script>

<template>
  <div
    class="pop glass absolute z-4 box-border grid w-87 max-w-[calc(100%-16px)] grid-cols-3 gap-0.5 rounded-[14px] p-2"
    role="menu"
    :aria-label="t('Linguagem do código')"
    :style="{ right: menu.right + 'px', top: menu.top + 'px' }"
  >
    <button
      v-for="language in CODE_LANGUAGES"
      :key="language.id"
      role="menuitem"
      class="h-8.5 rounded-lg px-2.5 text-left text-[13.5px]"
      :class="{ on: isCurrent(language) }"
      @mousedown.prevent
      @click="$emit('choose', language.id, language.name)"
    >
      {{ language.name }}
    </button>
  </div>
</template>
