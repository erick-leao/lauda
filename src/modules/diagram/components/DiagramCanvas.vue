<script setup lang="ts">
import { computed, watch } from 'vue'
import { useDiagramParts } from '../composables/useDiagramEditor'
import CanvasOverlay from './CanvasOverlay.vue'
import DetailsPanel from './DetailsPanel.vue'
import DiagramMinimap from './DiagramMinimap.vue'
import DiagramNotice from './DiagramNotice.vue'
import DiagramTextField from './DiagramTextField.vue'
import FieldsPanel from './FieldsPanel.vue'
import LinkPanel from './LinkPanel.vue'
import ObjectPalette from './ObjectPalette.vue'
import OptionPanel from './OptionPanel.vue'
import PositionsMenu from './PositionsMenu.vue'
import PositionWarning from './PositionWarning.vue'
import SelectionBar from './SelectionBar.vue'
import ShapeGallery from './ShapeGallery.vue'
import ViewControls from './ViewControls.vue'

const { history, drawing, viewport, state, notices, editing, actions, creation, bar, panelContent, pointer } =
  useDiagramParts()
const { canvas, view } = viewport
const { host } = drawing
const { panel, menu, selection, hoveredEdge } = state

const DOT_DISTANCE = 22
const background = computed(() => {
  const { x, y, scale } = view.value
  // de longe os pontos ficariam colados; de perto, soltos demais
  let density = 1
  if (scale < 0.5) density = 4
  else if (scale < 1) density = 2
  else if (scale > 2.4) density = 0.5
  const distance = `${DOT_DISTANCE * scale * density}px`
  return { backgroundSize: `${distance} ${distance}`, backgroundPosition: `${x}px ${y}px` }
})

const cursor = computed(() => {
  if (state.dragging.value === 'canvas') return 'pan'
  if (state.ghost.value && !panel.value) return 'lk'
  return state.hovered.value ? 'ov' : ''
})

// a ligação escolhida e a que está debaixo do mouse mudam de cor no próprio desenho
watch(
  [drawing.map, selection, hoveredEdge],
  () =>
    drawing.map.value?.edges.forEach(({ paths }, index) => {
      const isSelected = selection.value?.type === 'edge' && selection.value.index === index
      for (const path of paths) {
        path.classList.toggle('esel', isSelected)
        path.classList.toggle('ehot', hoveredEdge.value === index)
      }
    }),
  { flush: 'post' },
)

const showsFields = computed(() => {
  const hasFields = creation.kind.value === 'class' || creation.kind.value === 'er'
  return panel.value?.type === 'fields' && hasFields && !!actions.node.value
})
const showsDetails = computed(
  () => panel.value?.type === 'details' && creation.kind.value === 'c4' && selection.value?.type !== 'many',
)
const showsLink = computed(() => panel.value?.type === 'link' && selection.value?.type === 'node')
</script>

<template>
  <div
    :ref="(element) => (canvas = element as HTMLElement | null)"
    class="cv relative min-w-0 flex-1 touch-none overflow-clip select-none"
    :class="[cursor, { view: !history.canEdit.value }]"
    :style="background"
    @pointerdown="pointer.onDown"
    @pointermove="pointer.onMove"
    @pointerup="pointer.onUp"
    @pointercancel="pointer.onCancel"
    @pointerleave="pointer.onLeave"
    @dblclick="pointer.onDoubleClick"
    @wheel="pointer.onWheel"
    @gesturestart="viewport.onGesture"
    @gesturechange="viewport.onGesture"
    @gestureend="viewport.onGesture"
  >
    <div
      class="absolute top-0 left-0 origin-top-left"
      :class="{ 'opacity-0': !drawing.bounds.value }"
      :style="{ transform: `translate(${view.x}px,${view.y}px) scale(${view.scale})` }"
    >
      <!-- o Mermaid mede os textos aqui: a largura não pode apertar o desenho -->
      <!-- um objeto com link é um <a>: quem o abre é o editor, e não o navegador, que sairia do app -->
      <div
        :ref="(element) => (host = element as HTMLElement | null)"
        class="absolute top-0 left-0 w-400"
        @click.prevent
      />
    </div>
    <CanvasOverlay />
    <DiagramTextField v-if="editing.target.value" :key="JSON.stringify(editing.target.value)" />
    <SelectionBar v-if="bar" :label="bar.label" :items="bar.items" :x="bar.x" :top="bar.top" />
    <template v-if="drawing.bounds.value">
      <OptionPanel v-if="panelContent" :content="panelContent" />
      <FieldsPanel v-else-if="showsFields" />
      <DetailsPanel v-else-if="showsDetails" />
      <LinkPanel v-else-if="showsLink" />
    </template>
    <ObjectPalette v-if="history.canEdit.value" />
    <ShapeGallery v-if="menu === 'gallery' && history.kind.value.id === 'flow'" />
    <ViewControls />
    <DiagramMinimap />
    <PositionsMenu v-if="menu === 'positions' && creation.canMove.value" />
    <PositionWarning v-if="notices.warnsAboutPosition.value" />
    <DiagramNotice v-if="notices.shown.value" v-bind="notices.shown.value" />
  </div>
</template>
