<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import { t } from '@/config/i18n'
import type { FileRow } from '../services/file-tree'

const props = defineProps<{
  row: FileRow
  isHighlighted: boolean
  /** o + desta linha está com o menu aberto */
  isAddOpen: boolean
  isMenuOpen: boolean
  /** soltar agora põe aqui dentro o que está sendo arrastado */
  isDropTarget: boolean
  isDragged: boolean
}>()
defineEmits<{ open: []; toggle: []; add: [e: MouseEvent]; menu: [e: MouseEvent]; grab: [e: PointerEvent] }>()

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
const menuLabel = computed(() => t('Renomear, mover ou apagar {0}', props.row.name))
/** os botões aparecem ao passar o mouse, e ficam na linha aberta */
const showsButtons = computed(() => props.row.isCurrent || props.isHighlighted || props.isAddOpen || props.isMenuOpen)
const buttonClass = (isOpen: boolean) => [
  isOpen ? 'op bg-act/15 text-act' : props.row.isCurrent ? 'text-act' : 'text-sub',
  showsButtons.value ? 'opacity-100' : 'opacity-0',
]
</script>

<template>
  <div
    class="rw group relative box-border flex flex-none items-center rounded-lg"
    :class="[
      isFolder ? 'dir min-h-7.5 text-[13px] font-semibold' : 'min-h-8.5',
      { pg: isFolder && row.opens, 'mt-2.5': isFolder && !row.depth },
      row.isCurrent ? 'on bg-soft text-act' : ['hover:bg-fill', { 'text-sub': isFolder && !row.opens }],
      { fr: isHighlighted, 'opacity-45': isDragged, 'bg-soft shadow-[inset_0_0_0_2px_var(--act)]': isDropTarget },
    ]"
    :style="{ paddingLeft: indent }"
    :data-folder="row.path"
    @contextmenu.prevent="$emit('menu', $event)"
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
      class="nm one-line flex-1 self-stretch pr-1 text-left group-hover:pr-15 hover:bg-transparent [@media(hover:none)]:pr-15"
      :class="{ 'font-semibold': row.isCurrent, 'pr-15': showsButtons }"
      :aria-current="row.isCurrent ? 'page' : undefined"
      :title="row.name"
      @pointerdown="$emit('grab', $event)"
      @click="$emit('open')"
    >
      {{ row.name }}
    </button>
    <button
      class="mn pop absolute top-[calc(50%-13px)] right-7.5 grid size-6.5 place-items-center rounded-[7px] transition-opacity duration-100 ease-[ease] group-hover:opacity-100 hover:bg-act/15 hover:text-act focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      :class="buttonClass(isMenuOpen)"
      :aria-label="menuLabel"
      :title="menuLabel"
      aria-haspopup="menu"
      :aria-expanded="isMenuOpen"
      @click="$emit('menu', $event)"
    >
      <AppIcon name="more" :size="18" :stroke="2" />
    </button>
    <button
      class="ad pop absolute top-[calc(50%-13px)] right-1 grid size-6.5 place-items-center rounded-[7px] transition-opacity duration-100 ease-[ease] group-hover:opacity-100 hover:bg-act/15 hover:text-act focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      :class="buttonClass(isAddOpen)"
      :data-p="row.path"
      :aria-label="addLabel"
      :title="addLabel"
      @click="$emit('add', $event)"
    >
      <AppIcon path="M7 2.5v9M2.5 7h9" :size="14" :box="14" :stroke="1.6" />
    </button>
  </div>
</template>
