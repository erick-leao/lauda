<script setup lang="ts">
import { computed, nextTick } from 'vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import ChevronDownIcon from '@/components/shared/ChevronDownIcon.vue'
import IconButton from '@/components/shared/IconButton.vue'
import { t } from '@/config/i18n'
import { redoShortcutLabel, shortcutLabel } from '@/config/platform'
import { levelNameOf } from '@/modules/mermaid'
import { useDiagramParts } from '../composables/useDiagramEditor'
import DiagramTrail from './DiagramTrail.vue'
import PrimaryButton from './PrimaryButton.vue'

const props = defineProps<{ name: string; trail: string[] }>()
const emit = defineEmits<{ close: []; back: [level: number] }>()

const { history, viewport, state, changes, focusEditor } = useDiagramParts()
const { canEdit } = history
const { isCodeOpen, menu } = state

/** no C4, o nome do tipo é o do nível que o diagrama mostra */
const kindName = computed(() => {
  const level = levelNameOf(history.source.value)
  // numa janela estreita só cabe o nível
  return history.kind.value.id === 'c4' && viewport.isRoomy.value ? `C4 · ${level}` : level
})

/** de um diagrama aberto por um link, a seta volta para o anterior */
const previous = computed(() => props.trail.at(-1))
function goBack() {
  if (previous.value === undefined) emit('close')
  else emit('back', props.trail.length - 1)
}

interface HeaderButton {
  label: string
  icon: string
  isOff?: boolean
  isOn?: boolean
  run: () => void
}

function toggleKinds() {
  menu.value = menu.value === 'kinds' ? null : 'kinds'
  state.panel.value = null
}

async function toggleCode() {
  isCodeOpen.value = !isCodeOpen.value
  await nextTick()
  viewport.fit()
}

function startEditing() {
  changes.startEditing()
  // o botão sai da tela e levaria o foco com ele
  focusEditor()
}

const historyButtons = computed((): HeaderButton[] => [
  {
    label: t('Desfazer ({0})', shortcutLabel('Z')),
    icon: 'M7.5 4L4 7.5 7.5 11M4 7.5h8a4 4 0 0 1 0 8H8',
    isOff: !history.canUndo.value,
    run: changes.undo,
  },
  {
    label: t('Refazer ({0})', redoShortcutLabel),
    icon: 'M12.5 4L16 7.5 12.5 11M16 7.5H8a4 4 0 0 0 0 8h4',
    isOff: !history.canRedo.value,
    run: changes.redo,
  },
])

const buttons = computed((): HeaderButton[] => [
  ...(canEdit.value ? historyButtons.value : []),
  {
    label: isCodeOpen.value ? t('Ocultar código') : t('Mostrar código'),
    icon: 'M7 6l-4 4 4 4M13 6l4 4-4 4',
    isOn: isCodeOpen.value,
    run: toggleCode,
  },
  // ao editar, quem fecha é o Concluir
  ...(props.trail.length && !canEdit.value
    ? [
        {
          label: t('Voltar ao documento'),
          icon: 'M5 2.5h6.5L15 6v11.5H5zM11 2.500V6.500h4M7.500 10h5M7.500 13h5',
          run: () => emit('close'),
        },
      ]
    : []),
])
</script>

<template>
  <!-- à direita, o lugar dos botões da janela; no Mac eles ficam à esquerda -->
  <header
    class="relative z-6 flex h-13 flex-none items-center gap-1.5 border-0 border-b border-solid border-line pr-33.5 pl-2.5 web:pr-3 mac:pr-3 mac:pl-(--window-buttons)"
  >
    <div class="flex min-w-8 flex-[1_1_0] items-center gap-1">
      <IconButton
        class="flex-none"
        is-narrow
        :label="previous === undefined ? t('Voltar ao documento') : t('Voltar para {0}', previous)"
        @click="goBack"
      >
        <AppIcon path="M11 4L6 9l5 5" :size="18" :box="18" :stroke="1.6" />
      </IconButton>
      <DiagramTrail
        v-if="trail.length"
        class="max-[760px]:hidden"
        :trail="trail"
        :current="name"
        @back="$emit('back', $event)"
      />
      <div v-else-if="viewport.isRoomy.value" class="one-line px-1.5 font-semibold">{{ name }}</div>
    </div>
    <button
      v-if="canEdit"
      class="flex h-9 flex-none items-center gap-2.25 rounded-[10px] bg-fill px-3 font-semibold"
      aria-haspopup="true"
      :aria-expanded="menu === 'kinds'"
      :title="t('Tipo de diagrama')"
      @click="toggleKinds"
    >
      <AppIcon :path="history.kind.value.icon" :size="18" :box="24" :stroke="1.7" class="text-act max-[460px]:hidden" />
      <span>{{ kindName }}</span>
      <ChevronDownIcon :size="10" :stroke="1.6" />
    </button>
    <div v-else class="flex h-9 flex-none items-center gap-2.25 px-3 font-semibold">
      <AppIcon :path="history.kind.value.icon" :size="18" :box="24" :stroke="1.7" class="text-act" />
      <span>{{ kindName }}</span>
    </div>
    <div class="flex flex-[1_1_0] items-center justify-end gap-0.5">
      <IconButton
        v-for="button in buttons"
        :key="button.icon"
        :class="{ on: button.isOn, 'opacity-35': button.isOff }"
        :label="button.label"
        :disabled="button.isOff"
        @click="button.run"
      >
        <AppIcon :path="button.icon" />
      </IconButton>
      <PrimaryButton v-if="canEdit" class="ml-1.5 h-8.5 flex-none px-4" @click="$emit('close')">
        {{ t('Concluir') }}
      </PrimaryButton>
      <PrimaryButton v-else class="ml-1.5 h-8.5 flex-none px-4" @click="startEditing">{{ t('Editar') }}</PrimaryButton>
    </div>
  </header>
</template>
