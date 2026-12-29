<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/config/i18n'
import { FLOW_SHAPES, SHAPE_OPTIONS } from '@/modules/mermaid'
import { useDiagramParts } from '../composables/useDiagramEditor'
import type { Rect } from '../composables/useEditorState'
import { useGhostLink } from '../composables/useGhostLink'
import { useHandles } from '../composables/useHandles'
import { useHighlights } from '../composables/useHighlights'
import { GROUP_SHAPE } from '../composables/usePaletteGesture'
import { ACTION_ICONS } from '../services/icons'
import LinkHandle from './LinkHandle.vue'
import ShapeIcon from './ShapeIcon.vue'

const { drawing, viewport, state, creation, pointer } = useDiagramParts()
const { styles: highlights, target } = useHighlights()
const { nodeHandles, nodeHandleLabel, edgeHandles } = useHandles()
const link = useGhostLink()

/** as linhas que atravessam a área quando um objeto se alinha a outro */
const guides = computed(() => {
  const { x, y } = state.guides.value ?? {}
  const { scale, x: left, y: top } = viewport.view.value
  return (x ? `M${x * scale + left} 0V4000` : '') + (y ? `M0 ${y * scale + top}H4000` : '')
})

/** um retângulo do desenho nas medidas da tela */
function boxStyle({ x, y, width, height }: Rect) {
  const { scale } = viewport.view.value
  const corner = viewport.toScreen({ x: x - width / 2, y: y - height / 2 })
  return {
    left: `${corner.x}px`,
    top: `${corner.y}px`,
    width: `${width * scale}px`,
    height: `${height * scale}px`,
    borderRadius: `${Math.min(12, (height * scale) / 2, (width * scale) / 2)}px`,
  }
}

/** na grade: a célula que vai receber o objeto e o objeto que está sendo levado */
const cell = computed(() => {
  const ghost = state.ghost.value
  const box = ghost?.type === 'cell' && drawing.boxes.value[ghost.id]
  if (!box) return null
  const { box: slot, isBetween, occupant } = ghost.target
  return {
    slot: {
      ...boxStyle(slot),
      background: `color-mix(in srgb, var(--ac) ${isBetween ? 70 : 14}%, transparent)`,
      visibility: occupant ? ('hidden' as const) : undefined,
    },
    carried: boxStyle({ ...ghost.center, width: box.width, height: box.height }),
  }
})

const area = computed(() => {
  const rect = state.area.value
  return rect && { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.width}px`, height: `${rect.height}px` }
})

const dropped = computed(() => {
  const current = state.dropped.value
  if (!current) return null
  const { x, y, shape } = current
  let icon = SHAPE_OPTIONS[creation.kind.value].find(({ id }) => id === shape)?.icon
  if (shape === GROUP_SHAPE) icon = ACTION_ICONS.group
  icon ??= FLOW_SHAPES[shape].icon
  return { icon, style: { left: `${x - 28}px`, top: `${y - 20}px` } }
})
</script>

<template>
  <svg aria-hidden="true" class="pointer-events-none absolute inset-0 size-full overflow-hidden">
    <path v-if="guides" :d="guides" fill="none" stroke="#FF3B6B" stroke-width="1" />
    <template v-if="link">
      <path
        :d="link.line"
        fill="none"
        stroke="var(--act)"
        stroke-width="2"
        stroke-linecap="round"
        :stroke-dasharray="target ? 'none' : '6 6'"
      />
      <path :d="link.tip" fill="var(--act)" />
    </template>
  </svg>
  <div v-for="(style, index) in highlights" :key="index" class="pointer-events-none absolute" :style="style" />
  <LinkHandle
    v-for="handle in nodeHandles"
    :key="handle.rotation"
    :label="nodeHandleLabel"
    :x="handle.x"
    :y="handle.y"
    :size="22"
    :rotation="handle.rotation"
    @pull="pointer.pullFromNode($event, handle.origin)"
  />
  <LinkHandle
    v-for="handle in edgeHandles"
    :key="handle.end"
    :label="t('Arraste para ligar a outro objeto')"
    :x="handle.x"
    :y="handle.y"
    :size="14"
    @pull="pointer.pullEdgeEnd($event, handle.index, handle.end)"
  />
  <template v-if="cell">
    <div class="pointer-events-none absolute box-border shadow-[0_0_0_1.5px_var(--act)]" :style="cell.slot" />
    <div
      class="pointer-events-none absolute box-border bg-[color-mix(in_srgb,var(--bg)_60%,transparent)] shadow-[0_0_0_1.5px_var(--act),0_12px_30px_#00000030]"
      :style="cell.carried"
    />
  </template>
  <div
    v-if="area"
    class="pointer-events-none absolute z-2 rounded-md bg-[color-mix(in_srgb,var(--ac)_10%,transparent)] shadow-[0_0_0_1px_var(--act)]"
    :style="area"
  />
  <div
    v-if="dropped"
    class="glass pointer-events-none absolute z-5 rounded-[11px] px-3.75 py-2.25"
    :style="dropped.style"
  >
    <ShapeIcon :path="dropped.icon" :stroke="1.5" class="text-act" />
  </div>
</template>
