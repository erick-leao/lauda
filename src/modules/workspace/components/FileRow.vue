<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import type { FileRow } from '../services/file-tree'

const props = defineProps<{ row: FileRow; isHighlighted: boolean; isMenuOpen: boolean }>()
defineEmits<{ open: []; toggle: []; add: [e: MouseEvent] }>()

const isFolder = computed(() => props.row.type === 'folder')
const INDENT = 16
/** o lugar da seta, mesmo quando não há seta */
const CHEVRON = 24
const indent = computed(() => props.row.depth * INDENT + (props.row.isCollapsible ? 0 : CHEVRON) + 'px')
const chevronLabel = computed(() =>
  props.row.isCollapsed
    ? t('Mostrar o que está em {0}', props.row.name)
    : t('Esconder o que está em {0}', props.row.name),
)
const addLabel = computed(() => t('Criar dentro de {0}', props.row.name))
/** o + aparece ao passar o mouse, e fica na linha aberta */
const showsAdd = computed(() => props.row.isCurrent || props.isHighlighted)
</script>

<template>
  <div
    class="rw group relative box-border flex flex-none items-center rounded-lg"
    :class="[
      isFolder ? 'dir min-h-7.5 text-[13px] font-semibold' : 'min-h-8.5',
      { pg: isFolder && row.opens, 'mt-2.5': isFolder && !row.depth },
      row.isCurrent ? 'on bg-soft text-act' : ['hover:bg-fill', { 'text-sub': isFolder && !row.opens }],
      { fr: isHighlighted },
    ]"
    :style="{ paddingLeft: indent }"
  >
    <button
      v-if="row.isCollapsible"
      class="ch grid w-6 flex-none place-items-center self-stretch text-sub hover:bg-transparent"
      :aria-label="chevronLabel"
      :aria-expanded="!row.isCollapsed"
      @click="$emit('toggle')"
    >
      <AppIcon
        path="M3 1.5L7 5 3 8.5"
        :size="10"
        :box="10"
        :stroke="1.6"
        class="transition-transform duration-[.14s] ease-[ease]"
        :class="{ 'rotate-90': !row.isCollapsed }"
      />
    </button>
    <button
      class="nm one-line flex-1 self-stretch pr-1 text-left group-hover:pr-8 hover:bg-transparent [@media(hover:none)]:pr-8"
      :class="{ 'font-semibold': row.isCurrent, 'pr-8': showsAdd }"
      :aria-current="row.isCurrent ? 'page' : undefined"
      :title="row.name"
      @click="$emit('open')"
    >
      {{ row.name }}
    </button>
    <button
      class="ad pop absolute top-[calc(50%-13px)] right-1 grid size-6.5 place-items-center rounded-[7px] transition-opacity duration-100 ease-[ease] group-hover:opacity-100 hover:bg-act/15 hover:text-act focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      :class="[
        isMenuOpen ? 'op bg-act/15 text-act' : row.isCurrent ? 'text-act' : 'text-sub',
        showsAdd || isMenuOpen ? 'opacity-100' : 'opacity-0',
      ]"
      :data-p="row.path"
      :aria-label="addLabel"
      :title="addLabel"
      @click="$emit('add', $event)"
    >
      <AppIcon path="M7 2.5v9M2.5 7h9" :size="14" :box="14" :stroke="1.6" />
    </button>
  </div>
</template>
