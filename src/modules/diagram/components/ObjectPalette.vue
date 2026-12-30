<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { useDiagramParts } from '../composables/useDiagramEditor'
import { GROUP_SHAPE } from '../composables/usePaletteGesture'
import { ACTION_ICONS, shapeColor } from '../services/icons'
import { hasGroups, shapesFor } from '../services/node-options'
import ShapeIcon from './ShapeIcon.vue'

const { history, drawing, viewport, state, changes, creation, pointer } = useDiagramParts()
const { isRoomy } = viewport

const shapes = computed(() => (history.isVisual.value ? shapesFor(creation.kind.value, drawing.diagram.value) : []))
const snippets = computed(() => (history.isVisual.value ? [] : (history.kind.value.snippets ?? [])))

function toggleGallery() {
  state.menu.value = state.menu.value === 'gallery' ? null : 'gallery'
  state.panel.value = null
  state.selection.value = null
}

const appendToCode = (text: string) => changes.replace(history.source.value.replace(/\s+$/, '') + '\n' + text)

/** com o mouse, quem cria é o gesto; o clique sem mouse vem do teclado */
function onClick(e: MouseEvent, shape: string) {
  if (!e.detail) pointer.createFromPalette(shape)
}

const itemClass = computed(() => [
  'flex h-9.5 items-center gap-2.75 rounded-[9px] text-left font-medium',
  isRoomy.value ? 'pr-3 pl-2.25' : 'px-2.25',
])
</script>

<template>
  <div
    v-if="shapes.length || snippets.length"
    data-floating
    data-paleta
    class="glass absolute top-4 left-4 z-1 box-border flex max-h-[calc(100%-100px)] flex-col gap-px overflow-y-auto rounded-2xl p-1.5"
    :aria-label="t('Objetos')"
  >
    <div v-if="isRoomy" class="p-1.5 px-2.5 text-[13px] font-semibold text-sub">
      {{ history.isVisual.value ? t('Objetos') : t('Adicionar') }}
    </div>
    <button
      v-for="shape in shapes"
      :key="shape.id"
      class="touch-none"
      :class="itemClass"
      :aria-label="shape.name"
      :title="t('Clique para adicionar ou arraste para o desenho')"
      @pointerdown="pointer.bringFromPalette($event, shape.id)"
      @click="onClick($event, shape.id)"
    >
      <ShapeIcon
        :path="shape.icon"
        :width="24"
        :height="20"
        :stroke="1.5"
        class="flex-none"
        :style="{ color: shapeColor(shape.id) }"
      />
      <span v-if="isRoomy" class="whitespace-nowrap">{{ shape.name }}</span>
    </button>
    <template v-if="shapes.length && hasGroups(creation.kind.value)">
      <button
        class="mt-1.5 touch-none"
        :class="itemClass"
        :aria-label="t('Grupo')"
        :title="t('Clique para agrupar o que está escolhido ou arraste para o desenho')"
        @pointerdown="pointer.bringFromPalette($event, GROUP_SHAPE)"
        @click="onClick($event, GROUP_SHAPE)"
      >
        <ShapeIcon :path="ACTION_ICONS.group" :width="24" :height="20" :stroke="1.5" class="flex-none text-act" />
        <span v-if="isRoomy" class="whitespace-nowrap">{{ t('Grupo') }}</span>
      </button>
      <button
        v-if="creation.kind.value === 'flow'"
        :class="[itemClass, { on: state.menu.value === 'gallery' }]"
        :aria-label="t('Mais formatos')"
        :title="t('Todos os formatos do Mermaid')"
        @click="toggleGallery"
      >
        <ShapeIcon :path="ACTION_ICONS.more" :width="24" :height="20" :stroke="1.5" class="flex-none text-act" />
        <span v-if="isRoomy" class="whitespace-nowrap">{{ t('Mais formatos') }}</span>
      </button>
    </template>
    <button
      v-for="snippet in snippets"
      :key="snippet.name"
      :class="itemClass"
      :aria-label="snippet.name"
      :title="t('Adicionar ao código')"
      @click="appendToCode(snippet.text)"
    >
      <ShapeIcon :path="ACTION_ICONS.plus" :width="24" :height="20" :stroke="1.5" class="flex-none text-act" />
      <span v-if="isRoomy" class="pr-0.5 whitespace-nowrap">{{ snippet.name }}</span>
    </button>
  </div>
</template>
